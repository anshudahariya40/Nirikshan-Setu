const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env.example") });

const argon2 = require("argon2");
const { ipKeyGenerator, rateLimit } = require("express-rate-limit");
const express = require("express");
const {
  randomBytes, randomInt, createHmac, createHash, createCipheriv, createDecipheriv, timingSafeEqual
} = require("node:crypto");
const userStore = require("./registration-store.cjs");
const smsGatewayConfig = require("./sms-gateway-config.cjs");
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

function encryptOtpCode(code) {
  const key = createHash("sha256").update(getSessionSecret()).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(code, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString("hex")).join(".");
}

function decryptOtpCode(ciphertext) {
  const [ivHex, tagHex, encryptedHex] = String(ciphertext).split(".");
  if (!ivHex || !tagHex || !encryptedHex) throw new Error("Stored OTP ciphertext is invalid.");
  const key = createHash("sha256").update(getSessionSecret()).digest();
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const code = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, "hex")),
    decipher.final()
  ]).toString("utf8");
  if (!/^\d{6}$/.test(code)) throw new Error("Stored OTP ciphertext is invalid.");
  return code;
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

async function createSessionToken(userId, authMethod = "password") {
  const { SignJWT } = await import("jose");
  return new SignJWT({ authMethod })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(sessionIssuer)
    .setAudience(sessionAudience)
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${sessionDurationSeconds}s`)
    .sign(getSessionSecret());
}

function publicUser(user) {
  const adminMobile = normalizeIndianMobile(process.env.ADMIN_MOBILE);
  return {
    sub: user._id.toString(),
    username: user.mobile,
    name: user.name,
    role: user.role || "citizen",
    isAdmin: Boolean(adminMobile && normalizeIndianMobile(user.mobile) === adminMobile),
    mobile: user.mobile,
    district: user.district,
    city: user.city
  };
}

function passwordError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function createApp({ store = userStore, smsFetch = fetch, smsGateway = smsGatewayConfig } = {}) {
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
  const complaintLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many complaint submissions. Try again later." }
  });
  const otpSendLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    keyGenerator: request => {
      const mobile = normalizeIndianMobile(request.body?.mobile);
      return mobile ? `otp-mobile:${mobile}` : `otp-ip:${ipKeyGenerator(request.ip)}`;
    },
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "OTP requests are temporarily limited. Try again later." }
  });
  const otpVerifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "OTP verification is temporarily limited. Try again later." }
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

  async function requireAdmin(request, response, next) {
    const adminMobile = normalizeIndianMobile(process.env.ADMIN_MOBILE);
    if (!adminMobile) {
      return response.status(503).json({
        code: "ADMIN_NOT_CONFIGURED",
        error: "Role approvals are unavailable because ADMIN_MOBILE is not configured."
      });
    }
    try {
      const user = await store.findUserById(request.auth.sub);
      if (!user) return response.status(401).json({ error: "Authentication required" });
      if (normalizeIndianMobile(user.mobile) !== adminMobile) {
        return response.status(403).json({ error: "Administrator access required." });
      }
      if (request.auth.authMethod !== "otp") {
        return response.status(403).json({
          code: "ADMIN_OTP_REQUIRED",
          error: "The administrator must sign in with SMS OTP."
        });
      }
      request.adminUser = user;
      return next();
    } catch (error) {
      console.error("Could not verify the administrator account.", error);
      return response.status(503).json({ error: "Account service unavailable" });
    }
  }

  function getRequestedRole(request, response) {
    if (request.body?.role === undefined || request.body.role === "") return "";
    const role = userStore.normalizeWorkspaceRole(request.body.role);
    if (!role) {
      response.status(400).json({ error: "Choose a valid login role." });
      return null;
    }
    return role;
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

  app.post("/api/auth/otp/send", otpSendLimiter, async (request, response) => {
    const mobile = normalizeIndianMobile(request.body?.mobile);
    const name = typeof request.body?.name === "string" ? request.body.name.trim() : "";
    const language = request.body?.language === "hi" ? "hi" : "en";
    if (!mobile) return response.status(400).json({ error: "Enter a valid Indian mobile number." });
    if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name)) {
      return response.status(400).json({ code: "NAME_REQUIRED", error: "Enter your name." });
    }
    if (!process.env.AUTH_TOKEN_SECRET || Buffer.byteLength(process.env.AUTH_TOKEN_SECRET, "utf8") < 32) {
      return response.status(503).json({
        code: "AUTH_SECRET_NOT_CONFIGURED",
        error: "OTP verification is unavailable because the server signing secret is not configured."
      });
    }

    const username = smsGateway.username;
    const password = smsGateway.password;
    const apiUrl = (smsGateway.apiUrl || "").trim().replace(/\/+$/, "");
    let validApiUrl = false;
    try {
      const parsedApiUrl = new URL(apiUrl);
      validApiUrl = ["http:", "https:"].includes(parsedApiUrl.protocol)
        && !parsedApiUrl.username && !parsedApiUrl.password;
    } catch {
      validApiUrl = false;
    }
    if (!username || !password || !validApiUrl) {
      return response.status(503).json({
        code: "OTP_DELIVERY_NOT_CONFIGURED",
        error: "SMS Gate credentials or API address are missing from backend/sms-gateway-config.cjs."
      });
    }

    const sentAt = Date.now();
    const expiresAt = sentAt + 5 * 60_000;
    const resend = request.body?.resend === true;
    let cleanupSalt = "";
    try {
      let code;
      if (resend) {
        const result = await store.resendLoginOtp({ mobile, sentAt, expiresAt });
        if (result.status === "too_soon") {
          return response.status(429).json({ code: "OTP_RESEND_WAIT", error: "Please wait before requesting another OTP." });
        }
        if (result.status === "attempts_exceeded") {
          return response.status(429).json({ code: "OTP_ATTEMPTS_EXCEEDED", error: "Start a new login to request a new OTP." });
        }
        if (result.status !== "sent") {
          return response.status(409).json({ code: "OTP_SESSION_MISSING", error: "Start a new login to request an OTP." });
        }
        code = decryptOtpCode(result.otp.code_ciphertext);
      } else {
        code = String(randomInt(0, 1_000_000)).padStart(6, "0");
        const salt = randomBytes(16).toString("hex");
        const codeHash = createHmac("sha256", getSessionSecret()).update(`${salt}${code}`).digest("hex");
        const codeCiphertext = encryptOtpCode(code);
        const reserved = await store.reserveLoginOtp({
          mobile, name, salt, codeHash, codeCiphertext, expiresAt, sentAt
        });
        if (!reserved) {
          return response.status(429).json({ code: "OTP_RESEND_WAIT", error: "Please wait before requesting another OTP." });
        }
        cleanupSalt = salt;
      }

      const message = language === "hi"
        ? `आपका Nirikshan लॉगिन कोड ${code} है। यह 5 मिनट में समाप्त होगा। इसे किसी से साझा न करें।`
        : `Your Nirikshan sign-in code is ${code}. It expires in 5 minutes. Do not share it.`;
      const credentials = Buffer.from(`${username}:${password}`).toString("base64");
      const sms = await smsFetch(`${apiUrl}/messages`, {
        method: "POST",
        headers: { Authorization: `Basic ${credentials}`, Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumbers: [`+91${mobile}`], textMessage: { text: message } }),
        signal: AbortSignal.timeout(12_000)
      });
      if (sms.status !== 202) {
        let smsResult = null;
        try {
          smsResult = await sms.json();
        } catch {
          // Use the HTTP status when the gateway does not return a JSON body.
        }
        const gatewayMessage = typeof smsResult?.message === "string" ? smsResult.message.slice(0, 240) : "";
        const error = new Error(`SMS Gate Cloud API rejected the send request (${sms.status})${gatewayMessage ? `: ${gatewayMessage}` : "."}`);
        error.code = sms.status === 401 ? "SMSGATE_AUTH_FAILED"
          : sms.status === 403 ? "SMSGATE_ACCESS_DENIED" : "";
        throw error;
      }
      return response.json({
        sent: true,
        resent: resend,
        queued: true,
        message: resend
          ? "The same sign-in OTP has been queued for delivery."
          : "The sign-in OTP has been queued for delivery."
      });
    } catch (error) {
      if (cleanupSalt) await store.deleteLoginOtp(mobile, cleanupSalt);
      console.error("Could not deliver a customer login OTP.", error);
      if (error.code === "SMSGATE_AUTH_FAILED") {
        return response.status(503).json({
          code: error.code,
          error: "SMS Gate Cloud Server rejected the configured credentials. Check the cloud username and password."
        });
      }
      if (error.code === "SMSGATE_ACCESS_DENIED") {
        return response.status(503).json({
          code: error.code,
          error: "The SMS Gate Cloud account does not have permission to send messages."
        });
      }
      return response.status(503).json({ error: "Could not send OTP. Try again later." });
    }
  });

  app.post("/api/auth/otp/verify", otpVerifyLimiter, async (request, response) => {
    const requestedRole = getRequestedRole(request, response);
    if (requestedRole === null) return;
    const mobile = normalizeIndianMobile(request.body?.mobile);
    const digitZeroes = [0x30, 0x660, 0x6f0, 0x966, 0xff10];
    const code = typeof request.body?.code === "string"
      ? Array.from(request.body.code, character => {
        const point = character.codePointAt(0);
        const zero = digitZeroes.find(start => point >= start && point <= start + 9);
        return zero === undefined ? character : String(point - zero);
      }).join("").replace(/\s/g, "")
      : "";
    const suppliedName = typeof request.body?.name === "string" ? request.body.name.trim() : "";
    if (!mobile || !/^\d{6}$/.test(code)) {
      return response.status(400).json({ error: "Enter a valid mobile number and six-digit OTP." });
    }

    try {
      const otp = await store.getLoginOtp(mobile);
      if (!otp || Date.now() >= otp.expires_at || otp.attempts >= 5) {
        await store.deleteLoginOtp(mobile);
        return response.status(401).json({
          code: "OTP_INVALID_OR_EXPIRED",
          error: "OTP is invalid or expired. Request a new OTP."
        });
      }
      const submittedHash = createHmac("sha256", getSessionSecret()).update(`${otp.salt}${code}`).digest();
      const expectedHash = Buffer.from(otp.code_hash, "hex");
      if (submittedHash.length !== expectedHash.length || !timingSafeEqual(submittedHash, expectedHash)) {
        await store.incrementLoginOtpAttempts(mobile);
        return response.status(401).json({ code: "OTP_INCORRECT", error: "Incorrect OTP." });
      }
      const consumed = await store.consumeLoginOtp({
        mobile, salt: otp.salt, codeHash: otp.code_hash, now: Date.now()
      });
      if (!consumed) {
        return response.status(401).json({
          code: "OTP_INVALID_OR_EXPIRED",
          error: "OTP is invalid or expired. Request a new OTP."
        });
      }

      let user = await store.findUserByMobile(mobile);
      if (!user) {
        const name = suppliedName || otp.name;
        if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name)) {
          return response.status(400).json({ code: "NAME_REQUIRED", error: "Enter your name." });
        }
        user = await store.createCitizenUser(name, mobile);
      }
      if (requestedRole && requestedRole !== (user.role || "citizen")) {
        return response.status(403).json({
          code: "AUTH_ROLE_MISMATCH",
          error: "This account is not assigned to the selected role."
        });
      }
      const token = await createSessionToken(user._id.toString(), "otp");
      setSessionCookie(response, token);
      response.set("Cache-Control", "no-store");
      return response.json({ user: publicUser(user) });
    } catch (error) {
      console.error("Could not verify a customer login OTP.", error);
      return response.status(503).json({ error: "Authentication service unavailable" });
    }
  });

  app.post("/api/auth/register", registrationLimiter, async (request, response) => {
    let registration;
    let roleRequest = null;
    const password = request.body?.password;
    try {
      registration = validateRegistration(request.body);
      if (!validatePassword(password)) {
        throw passwordError(400, "Use a password between 12 and 128 characters.");
      }
      if (request.body?.requestedRole) {
        if (!normalizeIndianMobile(process.env.ADMIN_MOBILE)) {
          return response.status(503).json({
            code: "ADMIN_NOT_CONFIGURED",
            error: "Staff role applications are unavailable because ADMIN_MOBILE is not configured."
          });
        }
        roleRequest = userStore.validateRoleRequest(request.body.requestedRole, request.body.roleDetails);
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
      const user = roleRequest
        ? (await store.createUserWithRoleRequest(registration, passwordHash, roleRequest.role, roleRequest.details)).user
        : await store.createUser(registration, passwordHash);
      const token = await createSessionToken(user._id.toString());
      setSessionCookie(response, token);
      response.set("Cache-Control", "no-store");
      return response.status(201).json({ user: publicUser(user) });
    } catch (error) {
      if (error.code === 11000) {
        return response.status(409).json({ error: "An account already uses this mobile number." });
      }
      if (error.statusCode === 400 || error.statusCode === 409) {
        return response.status(error.statusCode).json({ error: error.message, code: error.code });
      }
      console.error("Could not create an account in SQLite.", error);
      return response.status(503).json({ error: "Account service unavailable" });
    }
  });

  app.post("/api/complaints", requireAuth, complaintLimiter, async (request, response) => {
    try {
      const complaint = await store.createComplaint(request.auth.sub, request.body);
      response.set("Cache-Control", "no-store");
      return response.status(201).json({ complaint });
    } catch (error) {
      if (error.statusCode === 400 || error.statusCode === 409) {
        return response.status(error.statusCode).json({ error: error.message });
      }
      console.error("Could not save a customer complaint in SQLite.", error);
      return response.status(503).json({ error: "Complaint service unavailable" });
    }
  });

  app.post("/api/auth/login", loginLimiter, async (request, response) => {
    const requestedRole = getRequestedRole(request, response);
    if (requestedRole === null) return;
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
      if (requestedRole && requestedRole !== (user.role || "citizen")) {
        return response.status(403).json({
          code: "AUTH_ROLE_MISMATCH",
          error: "This account is not assigned to the selected role."
        });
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

  app.post("/api/auth/role-requests", requireAuth, async (request, response) => {
    if (!normalizeIndianMobile(process.env.ADMIN_MOBILE)) {
      return response.status(503).json({
        code: "ADMIN_NOT_CONFIGURED",
        error: "Staff role applications are unavailable because ADMIN_MOBILE is not configured."
      });
    }
    let roleRequest;
    try {
      roleRequest = await store.createRoleRequest(
        request.auth.sub,
        request.body?.requestedRole,
        request.body?.details
      );
      response.set("Cache-Control", "no-store");
      return response.status(202).json({ roleRequest });
    } catch (error) {
      if (error.statusCode === 400 || error.statusCode === 409) {
        return response.status(error.statusCode).json({ error: error.message, code: error.code });
      }
      console.error("Could not submit a role application.", error);
      return response.status(503).json({ error: "Role application service unavailable" });
    }
  });

  app.get("/api/admin/role-requests", requireAuth, requireAdmin, async (_request, response) => {
    try {
      const roleRequests = await store.listRoleRequests();
      response.set("Cache-Control", "no-store");
      return response.json({ roleRequests });
    } catch (error) {
      console.error("Could not load role applications.", error);
      return response.status(503).json({ error: "Role application service unavailable" });
    }
  });

  app.post("/api/admin/role-requests/:requestId/review", requireAuth, requireAdmin, async (request, response) => {
    try {
      const roleRequest = await store.reviewRoleRequest(
        request.params.requestId,
        request.body?.decision,
        request.adminUser._id
      );
      response.set("Cache-Control", "no-store");
      return response.json({ roleRequest });
    } catch (error) {
      if (error.statusCode === 400 || error.statusCode === 404 || error.statusCode === 409) {
        return response.status(error.statusCode).json({ error: error.message });
      }
      console.error("Could not review a role application.", error);
      return response.status(503).json({ error: "Role application service unavailable" });
    }
  });

  app.get("/how-it-works", (request, response) => {
    const language = request.query.lang === "hi" ? "hi" : "en";
    response.render("how-it-works", { language, hasSessionCookie: Boolean(readSessionCookie(request)) });
  });

  app.get("/services", (request, response) => {
    const language = request.query.lang === "hi" ? "hi" : "en";
    response.render("services", { language, hasSessionCookie: Boolean(readSessionCookie(request)) });
  });

  app.get("/who-can-use-it", (request, response) => {
    const language = request.query.lang === "hi" ? "hi" : "en";
    response.render("who-can-use-it", { language, hasSessionCookie: Boolean(readSessionCookie(request)) });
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
