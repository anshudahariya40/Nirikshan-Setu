require("dotenv").config();

const argon2 = require("argon2");
const { rateLimit } = require("express-rate-limit");
const express = require("express");
const path = require("node:path");
const { randomBytes } = require("node:crypto");
const userStore = require("./registration-store.cjs");
const { normalizeIndianMobile, validateRegistration } = userStore;

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
const frontendRoot = path.resolve(__dirname, "..", "frontend");
const viewsRoot = path.resolve(__dirname, "views");
const sessionCookieName = "nirikshan_session";
const sessionDurationSeconds = 8 * 60 * 60;
const sessionIssuer = "nirikshan-ai";
const sessionAudience = "nirikshan-web";
let dummyPasswordHashPromise;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

function getSessionSecret() {
  const secret = process.env.AUTH_TOKEN_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("AUTH_TOKEN_SECRET must contain at least 32 bytes.");
  }
  return new TextEncoder().encode(secret);
}

function validatePassword(password, login = false) {
  if (typeof password !== "string") return false;
  const length = Array.from(password).length;
  return login
    ? length > 0 && length <= 128 && Buffer.byteLength(password, "utf8") <= 512
    : length >= 12 && length <= 128 && Buffer.byteLength(password, "utf8") <= 512;
}

function readSessionCookie(request) {
  const cookies = request.headers.cookie || "";
  for (const cookie of cookies.split(";")) {
    const separator = cookie.indexOf("=");
    if (separator < 0 || cookie.slice(0, separator).trim() !== sessionCookieName) continue;
    return cookie.slice(separator + 1).trim();
  }
  return "";
}

function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${sessionCookieName}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionDurationSeconds}${secure}`
  );
}

function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${sessionCookieName}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  );
}

async function createSessionToken(userId) {
  const { SignJWT } = await import("jose");
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(sessionIssuer)
    .setAudience(sessionAudience)
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${sessionDurationSeconds}s`)
    .sign(getSessionSecret());
}

function publicUser(user) {
  return {
    sub: user._id.toString(),
    username: user.mobile,
    name: user.name,
    mobile: user.mobile,
    district: user.district,
    city: user.city
  };
}

function passwordError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function createApp({ store = userStore } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.set("view engine", "ejs");
  app.set("views", viewsRoot);
  app.use(express.json({ limit: "1mb" }));

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many login attempts. Try again later." }
  });
  const registrationLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many registration attempts. Try again later." }
  });

  async function requireAuth(request, response, next) {
    const token = readSessionCookie(request);
    if (!token) return response.status(401).json({ error: "Authentication required" });

    try {
      const { jwtVerify } = await import("jose");
      const { payload } = await jwtVerify(token, getSessionSecret(), {
        issuer: sessionIssuer,
        audience: sessionAudience
      });
      if (typeof payload.sub !== "string") {
        clearSessionCookie(response);
        return response.status(401).json({ error: "Authentication required" });
      }
      request.auth = payload;
      return next();
    } catch (error) {
      if (!process.env.AUTH_TOKEN_SECRET || Buffer.byteLength(process.env.AUTH_TOKEN_SECRET, "utf8") < 32) {
        console.error("Session signing is not configured.", error);
        return response.status(503).json({ error: "Authentication service unavailable" });
      }
      clearSessionCookie(response);
      return response.status(401).json({ error: "Authentication required" });
    }
  }

  async function getDummyPasswordHash() {
    dummyPasswordHashPromise ||= argon2.hash(randomBytes(32).toString("base64"), {
      type: argon2.argon2id
    });
    return dummyPasswordHashPromise;
  }

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.get("/api/health/ready", async (_request, response) => {
    try {
      await store.checkDatabase();
      return response.json({ status: "ready" });
    } catch (error) {
      console.error("The account database is not ready.", error);
      return response.status(503).json({ error: "Account service unavailable" });
    }
  });

  app.post("/api/auth/register", registrationLimiter, async (request, response) => {
    let registration;
    const password = request.body?.password;
    try {
      registration = validateRegistration(request.body);
      if (!validatePassword(password)) {
        throw passwordError(400, "Use a password between 12 and 128 characters.");
      }
    } catch (error) {
      return response.status(error.statusCode || 400).json({ error: error.message });
    }

    let passwordHash;
    try {
      passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    } catch (error) {
      console.error("Could not hash a new account password.", error);
      return response.status(500).json({ error: "Account creation failed" });
    }

    try {
      const user = await store.createUser(registration, passwordHash);
      const token = await createSessionToken(user._id.toString());
      setSessionCookie(response, token);
      response.set("Cache-Control", "no-store");
      return response.status(201).json({ user: publicUser(user) });
    } catch (error) {
      if (error.code === 11000) {
        return response.status(409).json({ error: "An account already uses this mobile number." });
      }
      console.error("Could not create an account in MongoDB.", error);
      return response.status(503).json({ error: "Account service unavailable" });
    }
  });

  app.post("/api/auth/login", loginLimiter, async (request, response) => {
    const mobile = normalizeIndianMobile(request.body?.mobile);
    const password = request.body?.password;
    if (!validatePassword(password, true)) {
      return response.status(400).json({ error: "Enter a valid mobile number and password." });
    }

    try {
      const user = mobile ? await store.findUserByMobile(mobile) : null;
      const passwordHash = user?.passwordHash || await getDummyPasswordHash();
      const passwordMatches = await argon2.verify(passwordHash, password);
      if (!user || !mobile || !passwordMatches) {
        return response.status(401).json({ error: "Invalid mobile number or password." });
      }

      const token = await createSessionToken(user._id.toString());
      setSessionCookie(response, token);
      response.set("Cache-Control", "no-store");
      return response.json({ user: publicUser(user) });
    } catch (error) {
      console.error("Could not authenticate an account.", error);
      return response.status(503).json({ error: "Authentication service unavailable" });
    }
  });

  app.post("/api/auth/logout", (_request, response) => {
    clearSessionCookie(response);
    response.status(204).end();
  });

  app.get("/how-it-works", (request, response) => {
    const language = request.query.lang === "hi" ? "hi" : "en";
    response.render("how-it-works", { language });
  });

  app.get("/services", (request, response) => {
    const language = request.query.lang === "hi" ? "hi" : "en";
    response.render("services", { language });
  });

  app.get("/who-can-use-it", (request, response) => {
    const language = request.query.lang === "hi" ? "hi" : "en";
    response.render("who-can-use-it", { language });
  });

  app.get("/api/auth/me", requireAuth, async (request, response) => {
    try {
      const user = await store.findUserById(request.auth.sub);
      if (!user) {
        clearSessionCookie(response);
        return response.status(401).json({ error: "Authentication required" });
      }
      response.set("Cache-Control", "no-store");
      return response.json(publicUser(user));
    } catch (error) {
      console.error("Could not load the authenticated account.", error);
      return response.status(503).json({ error: "Account service unavailable" });
    }
  });

  app.use("/api", (_request, response) => {
    response.status(404).json({ error: "Not found" });
  });

  app.use(express.static(frontendRoot));

  app.use((_request, response) => {
    response.status(404).type("text").send("Not found");
  });

  app.use((error, _request, response, _next) => {
    const status = error.status === 400 ? 400 : 500;
    if (status === 500) console.error(error);
    response.status(status).json({
      error: status === 400 ? "Invalid JSON payload" : "Internal server error"
    });
  });

  return app;
}

const app = createApp();

function startServer() {
  getSessionSecret();
  const server = app.listen(port, host, () => {
    console.log(`Nirikshan AI available at http://localhost:${port}`);
  });
  server.on("error", error => {
    console.error(`Nirikshan AI could not start: ${error.message}`);
    process.exitCode = 1;
  });
  return server;
}

if (require.main === module) startServer();

module.exports = { app, createApp, startServer };
