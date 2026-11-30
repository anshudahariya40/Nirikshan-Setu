const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { ObjectId } = require("mongodb");

process.env.AUTH_TOKEN_SECRET = "unit-test-auth-token-secret-at-least-32-bytes";
const { createApp } = require("./server.cjs");

function createTestStore() {
  const users = new Map();
  return {
    async checkDatabase() {},
    async createUser(registration, passwordHash) {
      if (users.has(registration.mobile)) {
        throw Object.assign(new Error("Duplicate mobile number."), { code: 11000 });
      }
      const user = { _id: new ObjectId(), ...registration, passwordHash };
      users.set(user.mobile, user);
      return user;
    },
    async findUserByMobile(mobile) {
      return users.get(mobile) || null;
    },
    async findUserById(id) {
      return [...users.values()].find(user => user._id.toString() === id) || null;
    },
    getUser(mobile) {
      return users.get(mobile);
    }
  };
}

const store = createTestStore();
const app = createApp({ store });
let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

test("health endpoint returns an OK status", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("readiness endpoint confirms the account database is available", async () => {
  const response = await fetch(`${baseUrl}/api/health/ready`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ready" });
});

test("frontend is served from the same server as the API", async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  assert.match(await response.text(), /Nirikshan AI/);
});

test("How it works page renders in English and Hindi", async () => {
  const english = await fetch(`${baseUrl}/how-it-works`);
  assert.equal(english.status, 200);
  assert.match(english.headers.get("content-type"), /text\/html/);
  assert.match(await english.text(), /Report an issue in five simple steps/);

  const hindi = await fetch(`${baseUrl}/how-it-works?lang=hi`);
  assert.equal(hindi.status, 200);
  const html = await hindi.text();
  assert.match(html, /<html lang="hi">/);
  assert.match(html, /पाँच आसान चरणों में समस्या दर्ज करें/);
});

test("Services page renders all service areas in English and Hindi", async () => {
  const english = await fetch(`${baseUrl}/services`);
  assert.equal(english.status, 200);
  assert.match(english.headers.get("content-type"), /text\/html/);
  const englishHtml = await english.text();
  assert.match(englishHtml, /A thoughtful way to surface what needs attention/);
  assert.equal((englishHtml.match(/class="service-card"/g) || []).length, 7);
  assert.match(englishHtml, /Infrastructure inspection/);

  const hindi = await fetch(`${baseUrl}/services?lang=hi`);
  assert.equal(hindi.status, 200);
  const hindiHtml = await hindi.text();
  assert.match(hindiHtml, /<html lang="hi">/);
  assert.equal((hindiHtml.match(/class="service-card"/g) || []).length, 7);
  assert.match(hindiHtml, /बुनियादी ढाँचे का निरीक्षण/);
});

test("Who can use it page renders all roles in English and Hindi", async () => {
  const english = await fetch(`${baseUrl}/who-can-use-it`);
  assert.equal(english.status, 200);
  assert.match(english.headers.get("content-type"), /text\/html/);
  const englishHtml = await english.text();
  assert.match(englishHtml, /A clear role for every kind of work/);
  assert.equal((englishHtml.match(/class="who-role-card(?:\s|")/g) || []).length, 4);
  assert.match(englishHtml, /Field Inspector/);
  assert.match(englishHtml, /not verified authorization/);

  const hindi = await fetch(`${baseUrl}/who-can-use-it?lang=hi`);
  assert.equal(hindi.status, 200);
  const hindiHtml = await hindi.text();
  assert.match(hindiHtml, /<html lang="hi">/);
  assert.equal((hindiHtml.match(/class="who-role-card(?:\s|")/g) || []).length, 4);
  assert.match(hindiHtml, /नागरिक/);
  assert.match(hindiHtml, /पर्यवेक्षक/);
});

test("unknown API paths return a JSON 404", async () => {
  const response = await fetch(`${baseUrl}/api/missing`);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Not found" });
});

test("registration hashes the password and creates an HttpOnly session", async () => {
  const password = "an example secure passphrase";
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test User",
      mobile: "+91 98765 43210",
      district: "Pune",
      city: "Pune",
      password
    })
  });

  assert.equal(response.status, 201);
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  const { user } = await response.json();
  assert.equal(user.mobile, "9876543210");
  assert.equal(Object.hasOwn(user, "passwordHash"), false);

  const savedUser = store.getUser("9876543210");
  assert.match(savedUser.passwordHash, /^\$argon2id\$/);
  assert.notEqual(savedUser.passwordHash, password);
  assert.equal(Object.hasOwn(savedUser, "password"), false);

  const currentUser = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie.split(";")[0] }
  });
  assert.equal(currentUser.status, 200);
  assert.deepEqual(await currentUser.json(), user);
});

test("login rejects a wrong password and accepts the matching password", async () => {
  const wrongPassword = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile: "9876543210", password: "incorrect password" })
  });
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(await wrongPassword.json(), { error: "Invalid mobile number or password." });

  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile: "9876543210", password: "an example secure passphrase" })
  });
  assert.equal(login.status, 200);
  assert.match(login.headers.get("set-cookie"), /HttpOnly/);
});

test("registration rejects short passwords and duplicate mobile numbers", async () => {
  const weakPassword = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Another User",
      mobile: "9876543211",
      district: "Pune",
      city: "Pune",
      password: "short"
    })
  });
  assert.equal(weakPassword.status, 400);

  const duplicate = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Duplicate User",
      mobile: "9876543210",
      district: "Pune",
      city: "Pune",
      password: "another secure passphrase"
    })
  });
  assert.equal(duplicate.status, 409);
});

test("current-user endpoint rejects requests without a session cookie", async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Authentication required" });
});

test("logout clears the HttpOnly session cookie", async () => {
  const response = await fetch(`${baseUrl}/api/auth/logout`, { method: "POST" });
  assert.equal(response.status, 204);
  assert.match(response.headers.get("set-cookie"), /Max-Age=0/);
});
