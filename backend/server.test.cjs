const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
process.env.AUTH_TOKEN_SECRET = "unit-test-auth-token-secret-at-least-32-bytes";
const { createApp } = require("./server.cjs");

function createTestStore() {
  const users = new Map();
  const complaints = [];
  let loginOtp = null;
  return {
    async checkDatabase() {},
    async createUser(registration, passwordHash) {
      if (users.has(registration.mobile)) {
        throw Object.assign(new Error("Duplicate mobile number."), { code: 11000 });
      }
      const user = { _id: `test-user-${users.size + 1}`, ...registration, passwordHash };
      users.set(user.mobile, user);
      return user;
    },
    async createCitizenUser(name, mobile) {
      if (users.has(mobile)) return users.get(mobile);
      const user = {
        _id: `test-user-${users.size + 1}`,
        name,
        mobile,
        district: "",
        city: "",
        passwordHash: ""
      };
      users.set(mobile, user);
      return user;
    },
    async findUserByMobile(mobile) {
      return users.get(mobile) || null;
    },
    async storeLoginOtp(otp) {
      loginOtp = {
        mobile: otp.mobile,
        name: otp.name || "",
        salt: otp.salt,
        code_hash: otp.codeHash,
        code_ciphertext: otp.codeCiphertext || "",
        expires_at: otp.expiresAt,
        last_sent_at: otp.sentAt,
        attempts: 0
      };
    },
    async reserveLoginOtp(otp) {
      if (loginOtp?.mobile === otp.mobile && otp.sentAt - loginOtp.last_sent_at < 60_000) return false;
      await this.storeLoginOtp(otp);
      return true;
    },
    async resendLoginOtp({ mobile, sentAt, expiresAt }) {
      if (!loginOtp || loginOtp.mobile !== mobile) return { status: "missing" };
      if (sentAt - loginOtp.last_sent_at < 60_000) return { status: "too_soon" };
      if (loginOtp.attempts >= 5) return { status: "attempts_exceeded" };
      if (!loginOtp.code_ciphertext) return { status: "not_resendable" };
      loginOtp.expires_at = expiresAt;
      loginOtp.last_sent_at = sentAt;
      return { status: "sent", otp: { ...loginOtp } };
    },
    async getLoginOtp(mobile) {
      return loginOtp?.mobile === mobile ? { ...loginOtp } : null;
    },
    async incrementLoginOtpAttempts(mobile) {
      if (loginOtp?.mobile === mobile) loginOtp.attempts += 1;
    },
    async deleteLoginOtp(mobile, salt) {
      if (loginOtp?.mobile === mobile && (!salt || loginOtp.salt === salt)) loginOtp = null;
    },
    async consumeLoginOtp({ mobile, salt, codeHash, now }) {
      if (loginOtp?.mobile !== mobile || loginOtp.salt !== salt || loginOtp.code_hash !== codeHash
        || loginOtp.expires_at < now || loginOtp.attempts >= 5) return false;
      loginOtp = null;
      return true;
    },
    async findUserById(id) {
      return [...users.values()].find(user => user._id.toString() === id) || null;
    },
    async createComplaint(userId, report) {
      const complaint = { ...report, status: "Reported", createdAt: new Date().toISOString() };
      complaints.push({ userId, complaint });
      return complaint;
    },
    getComplaints() {
      return complaints;
    },
    getUser(mobile) {
      return users.get(mobile);
    },
    setOtpLastSentAt(value) {
      if (loginOtp) loginOtp.last_sent_at = value;
    }
  };
}

const store = createTestStore();
const smsRequests = [];
let rejectSmsGateAuth = false;
const app = createApp({
  store,
  smsFetch: async (url, options) => {
    smsRequests.push({ url, options });
    if (rejectSmsGateAuth) {
      return {
        ok: false,
        status: 401,
        json: async () => ({ message: "Unauthorized" })
      };
    }
    return {
      ok: true,
      status: 202,
      json: async () => ({ id: "test-message-id", state: "Pending" })
    };
  }
});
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

test("public information pages use the same platform navigation", async () => {
  const expectedLinks = [
    "/#/welcome",
    "/how-it-works?lang=en",
    "/services?lang=en",
    "/who-can-use-it?lang=en",
    "/how-it-works?lang=en#workflow-steps"
  ];

  for (const page of ["how-it-works", "services", "who-can-use-it"]) {
    const response = await fetch(`${baseUrl}/${page}`);
    const html = await response.text();
    const navigation = html.match(/<nav class="landing-nav platform-navigation"[^>]*>([\s\S]*?)<\/nav>/);
    assert.ok(navigation, `${page} should render the shared navigation`);
    const links = [...navigation[1].matchAll(/<a class="landing-demo-link" href="([^"]+)"/g)]
      .map(([, href]) => href);
    assert.deepEqual(links, expectedLinks, `${page} should keep the shared link order`);
    for (const href of links) {
      const destination = new URL(href, baseUrl);
      const destinationResponse = await fetch(`${destination.origin}${destination.pathname}${destination.search}`);
      assert.equal(destinationResponse.status, 200, `${page} navigation destination ${href} should load`);
    }
  }
});

test("public information pages defer login links when a session cookie is present", async () => {
  for (const page of ["how-it-works", "services", "who-can-use-it"]) {
    const authenticated = await fetch(`${baseUrl}/${page}`, {
      headers: { Cookie: "nirikshan_session=present" }
    });
    const authenticatedHtml = await authenticated.text();
    const authenticatedLinks = authenticatedHtml.match(/<a\b[^>]*href="\/#\/login"[^>]*>/g) || [];
    assert.ok(authenticatedLinks.length > 0, `${page} should have account action links`);
    assert.ok(authenticatedLinks.every(link => /\shidden(?:\s|>)/.test(link)), `${page} should hide login links while checking a session`);
    assert.match(authenticatedHtml, /\/js\/public-auth-navigation\.js/);

    const anonymous = await fetch(`${baseUrl}/${page}`);
    const anonymousHtml = await anonymous.text();
    assert.ok((anonymousHtml.match(/<a\b[^>]*href="\/#\/login"[^>]*>/g) || [])
      .every(link => !/\shidden(?:\s|>)/.test(link)), `${page} should show login links without a session cookie`);
  }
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

test("SMS OTP login queues through SMS Gate and consumes the code for a registered account", async () => {
  const previousUrl = process.env.SMSGATE_API_URL;
  const previousUsername = process.env.SMSGATE_USERNAME;
  const previousPassword = process.env.SMSGATE_PASSWORD;
  process.env.SMSGATE_API_URL = "https://api.sms-gate.app/3rdparty/v1";
  process.env.SMSGATE_USERNAME = "test-smsgate-user";
  process.env.SMSGATE_PASSWORD = "test-smsgate-password";
  try {
    rejectSmsGateAuth = true;
    const rejectedCredentials = await fetch(`${baseUrl}/api/auth/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: "9876543212", name: "Citizen", language: "en" })
    });
    assert.equal(rejectedCredentials.status, 503);
    assert.deepEqual(await rejectedCredentials.json(), {
      code: "SMSGATE_AUTH_FAILED",
      error: "SMS Gate Cloud Server rejected the configured credentials. Check the cloud username and password."
    });
    rejectSmsGateAuth = false;

    const sent = await fetch(`${baseUrl}/api/auth/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: "9876543210", name: "Existing Citizen", language: "en" })
    });
    assert.equal(sent.status, 200);
    assert.deepEqual(await sent.json(), {
      sent: true,
      resent: false,
      queued: true,
      message: "The sign-in OTP has been queued for delivery."
    });
    assert.equal(smsRequests.length, 2);
    assert.equal(smsRequests[1].url, "https://api.sms-gate.app/3rdparty/v1/messages");
    assert.equal(
      smsRequests[1].options.headers.Authorization,
      `Basic ${Buffer.from("test-smsgate-user:test-smsgate-password").toString("base64")}`
    );
    const smsBody = JSON.parse(smsRequests[1].options.body);
    assert.deepEqual(smsBody.phoneNumbers, ["+919876543210"]);
    assert.equal(typeof smsBody.textMessage.text, "string");
    const code = smsBody.textMessage.text.match(/\b\d{6}\b/)[0];

    const tooSoon = await fetch(`${baseUrl}/api/auth/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: "9876543210", name: "Existing Citizen", language: "en", resend: true })
    });
    assert.equal(tooSoon.status, 429);

    await store.setOtpLastSentAt(Date.now() - 60_000);
    const resent = await fetch(`${baseUrl}/api/auth/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: "9876543210", name: "Existing Citizen", language: "en", resend: true })
    });
    assert.equal(resent.status, 200);
    assert.deepEqual(await resent.json(), {
      sent: true,
      resent: true,
      queued: true,
      message: "The same sign-in OTP has been queued for delivery."
    });
    const resentCode = smsRequests[smsRequests.length - 1].options.body
      && JSON.parse(smsRequests[smsRequests.length - 1].options.body).textMessage.text.match(/\b\d{6}\b/)[0];
    assert.equal(resentCode, code);

    const incorrect = await fetch(`${baseUrl}/api/auth/otp/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: "9876543210", code: code === "000000" ? "000001" : "000000" })
    });
    assert.equal(incorrect.status, 401);

    const verified = await fetch(`${baseUrl}/api/auth/otp/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mobile: "9876543210",
        code: code.replace(/\d/g, digit => "०१२३४५६७८९"[Number(digit)])
      })
    });
    assert.equal(verified.status, 200);
    assert.match(verified.headers.get("set-cookie"), /HttpOnly/);
    assert.equal((await verified.json()).user.mobile, "9876543210");

    const replay = await fetch(`${baseUrl}/api/auth/otp/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: "9876543210", code })
    });
    assert.equal(replay.status, 401);

    const sendsBeforeUnknownAccount = smsRequests.length;
    const unknownAccountSend = await fetch(`${baseUrl}/api/auth/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: "9876543211", name: "New Citizen", language: "en" })
    });
    assert.equal(unknownAccountSend.status, 200);
    assert.equal(smsRequests.length, sendsBeforeUnknownAccount + 1);
    assert.equal(smsRequests[smsRequests.length - 1].url, "https://api.sms-gate.app/3rdparty/v1/messages");
    const unknownAccountCode = JSON.parse(smsRequests[smsRequests.length - 1].options.body)
      .textMessage.text.match(/\b\d{6}\b/)[0];
    const unknownAccountVerify = await fetch(`${baseUrl}/api/auth/otp/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: "9876543211", name: "New Citizen", code: unknownAccountCode })
    });
    assert.equal(unknownAccountVerify.status, 200);
    assert.equal((await unknownAccountVerify.json()).user.name, "New Citizen");
  } finally {
    rejectSmsGateAuth = false;
    if (previousUrl === undefined) delete process.env.SMSGATE_API_URL;
    else process.env.SMSGATE_API_URL = previousUrl;
    if (previousUsername === undefined) delete process.env.SMSGATE_USERNAME;
    else process.env.SMSGATE_USERNAME = previousUsername;
    if (previousPassword === undefined) delete process.env.SMSGATE_PASSWORD;
    else process.env.SMSGATE_PASSWORD = previousPassword;
  }
});

test("OTP send limits are tracked per phone number instead of sharing an IP quota", async () => {
  const previousUrl = process.env.SMSGATE_API_URL;
  const previousUsername = process.env.SMSGATE_USERNAME;
  const previousPassword = process.env.SMSGATE_PASSWORD;
  process.env.SMSGATE_API_URL = "https://api.sms-gate.app/3rdparty/v1";
  process.env.SMSGATE_USERNAME = "test-smsgate-user";
  process.env.SMSGATE_PASSWORD = "test-smsgate-password";
  rejectSmsGateAuth = false;
  try {
    for (let index = 0; index < 6; index += 1) {
      const response = await fetch(`${baseUrl}/api/auth/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: `98765432${String(index).padStart(2, "0")}`, name: "Citizen" })
      });
      assert.equal(response.status, 200);
    }

    const mobile = "9876543299";
    for (let index = 0; index < 5; index += 1) {
      await fetch(`${baseUrl}/api/auth/otp/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, name: "Citizen" })
      });
    }
    const limited = await fetch(`${baseUrl}/api/auth/otp/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile, name: "Citizen" })
    });
    assert.equal(limited.status, 429);
    assert.deepEqual(await limited.json(), {
      error: "OTP requests are temporarily limited. Try again later."
    });
  } finally {
    if (previousUrl === undefined) delete process.env.SMSGATE_API_URL;
    else process.env.SMSGATE_API_URL = previousUrl;
    if (previousUsername === undefined) delete process.env.SMSGATE_USERNAME;
    else process.env.SMSGATE_USERNAME = previousUsername;
    if (previousPassword === undefined) delete process.env.SMSGATE_PASSWORD;
    else process.env.SMSGATE_PASSWORD = previousPassword;
  }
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

test("customer complaints require authentication and are stored against the signed-in customer", async () => {
  const unauthenticated = await fetch(`${baseUrl}/api/complaints`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "complaint" })
  });
  assert.equal(unauthenticated.status, 401);

  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile: "9876543210", password: "an example secure passphrase" })
  });
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const response = await fetch(`${baseUrl}/api/complaints`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      id: "NIR-20261130-TEST0001",
      type: "complaint",
      category: "Roads",
      issue: "Pothole",
      description: "A deep pothole needs repair.",
      location: "Main Street",
      status: "Resolved"
    })
  });

  assert.equal(response.status, 201);
  const { complaint } = await response.json();
  assert.equal(complaint.id, "NIR-20261130-TEST0001");
  assert.equal(complaint.status, "Reported");
  assert.equal(store.getComplaints().length, 1);
  assert.equal(store.getComplaints()[0].userId, "test-user-1");
});

test("logout clears the HttpOnly session cookie", async () => {
  const response = await fetch(`${baseUrl}/api/auth/logout`, { method: "POST" });
  assert.equal(response.status, 204);
  assert.match(response.headers.get("set-cookie"), /Max-Age=0/);
});
