const assert = require("node:assert/strict");
const { after, test } = require("node:test");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");

const databaseDirectory = mkdtempSync(path.join(tmpdir(), "nirikshan-sqlite-test-"));
process.env.SQLITE_DATABASE_PATH = path.join(databaseDirectory, "test.sqlite");
const store = require("./registration-store.cjs");
const { normalizeIndianMobile, validateRegistration } = store;

after(() => {
  store.closeDatabase();
  rmSync(databaseDirectory, { recursive: true, force: true });
});

test("registration validation normalizes the mobile and keeps only profile fields", () => {
  const registration = validateRegistration({
    name: "  Anshu  ",
    mobile: "+91 98765 43210",
    district: " Pune ",
    city: " Pune ",
    password: "must-not-be-part-of-the-profile"
  });

  assert.deepEqual(registration, {
    name: "Anshu",
    mobile: "9876543210",
    district: "Pune",
    city: "Pune"
  });
  assert.equal(Object.hasOwn(registration, "password"), false);
});

test("registration validation rejects malformed fields and accepts localized mobile digits", () => {
  assert.equal(normalizeIndianMobile("९८७६५४३२१०"), "9876543210");
  assert.throws(
    () => validateRegistration({
      name: "",
      mobile: "9876543210",
      district: "Pune",
      city: "Pune"
    }),
    error => error.statusCode === 400
  );
});

test("SQLite stores customer registrations, password hashes, and complaints", async () => {
  const registration = validateRegistration({
    name: "Customer",
    mobile: "9876543210",
    district: "Pune",
    city: "Pune"
  });
  const user = await store.createUser(registration, "$argon2id$test-hash");

  assert.equal((await store.findUserByMobile(registration.mobile))._id, user._id);
  assert.equal((await store.findUserById(user._id)).passwordHash, "$argon2id$test-hash");
  await assert.rejects(
    () => store.createUser(registration, "$argon2id$another-hash"),
    error => error.code === 11000
  );

  const complaint = await store.createComplaint(user._id, {
    id: "NIR-20261130-TEST0002",
    type: "complaint",
    category: "Roads",
    issue: "Pothole",
    description: "A pothole needs repair.",
    location: "Main Street",
    status: "Resolved"
  });
  assert.equal(complaint.status, "Reported");
  assert.equal(complaint.id, "NIR-20261130-TEST0002");
  assert.equal((await store.createComplaint(user._id, {
    id: complaint.id,
    type: "complaint",
    category: "Roads",
    issue: "Pothole",
    description: "A pothole needs repair.",
    location: "Main Street",
    status: "Resolved"
  })).status, "Reported");
});

test("staff role requests remain citizens until an admin approves them", async () => {
  const applicantRegistration = validateRegistration({
    name: "Inspector Applicant",
    mobile: "9876543212",
    district: "Pune",
    city: "Pune"
  });
  const adminRegistration = validateRegistration({
    name: "Site Admin",
    mobile: "9876543213",
    district: "Pune",
    city: "Pune"
  });
  const admin = await store.createUser(adminRegistration, "$argon2id$admin-hash");
  const { user, roleRequest } = await store.createUserWithRoleRequest(
    applicantRegistration,
    "$argon2id$applicant-hash",
    "inspectionInspector",
    {
      organizationType: "government",
      organization: "Pune Municipal Corporation",
      department: "Roads",
      specialization: "Bridge inspection"
    }
  );

  assert.equal(user.role, "citizen");
  assert.equal(roleRequest.requestedRole, "inspector");
  assert.equal(roleRequest.applicant.name, "Inspector Applicant");
  assert.equal((await store.listRoleRequests()).length, 1);
  await assert.rejects(
    () => store.createRoleRequest(user._id, "worker", {
      organizationType: "government",
      organization: "Pune Municipal Corporation",
      workerId: "",
      workCategory: "Road repair"
    }),
    error => error.statusCode === 409
  );

  const reviewed = await store.reviewRoleRequest(roleRequest.id, "approved", admin._id);
  assert.equal(reviewed.status, "approved");
  assert.equal((await store.findUserById(user._id)).role, "inspector");
  assert.equal((await store.listRoleRequests()).length, 0);
  await assert.rejects(
    () => store.reviewRoleRequest(roleRequest.id, "rejected", admin._id),
    error => error.statusCode === 409
  );
});

test("SQLite stores salted OTP hashes and consumes a valid OTP only once", async () => {
  const otp = {
    mobile: "9876543210",
    salt: "test-salt",
    codeHash: "hashed-one-time-code",
    codeCiphertext: "encrypted-one-time-code",
    expiresAt: Date.now() + 60_000,
    sentAt: Date.now()
  };
  await store.storeLoginOtp(otp);

  const saved = await store.getLoginOtp(otp.mobile);
  assert.equal(saved.code_hash, otp.codeHash);
  assert.equal(saved.code_ciphertext, otp.codeCiphertext);
  assert.equal(Object.hasOwn(saved, "code"), false);
  assert.equal(await store.consumeLoginOtp({
    mobile: otp.mobile, salt: otp.salt, codeHash: otp.codeHash, now: Date.now()
  }), true);
  assert.equal(await store.getLoginOtp(otp.mobile), null);
  assert.equal(await store.consumeLoginOtp({
    mobile: otp.mobile, salt: otp.salt, codeHash: otp.codeHash, now: Date.now()
  }), false);
});

test("SQLite reserves only the latest OTP after the resend interval", async () => {
  const sentAt = Date.now();
  const firstOtp = {
    mobile: "9876543210",
    name: "First Citizen",
    salt: "first-salt",
    codeHash: "first-hash",
    codeCiphertext: "encrypted-first-code",
    expiresAt: sentAt + 5 * 60_000,
    sentAt
  };
  assert.equal(await store.reserveLoginOtp(firstOtp), true);
  assert.equal(await store.reserveLoginOtp({
    ...firstOtp,
    name: "Second Citizen",
    salt: "second-salt",
    codeHash: "second-hash",
    codeCiphertext: "encrypted-second-code",
    sentAt: sentAt + 1_000
  }), false);
  const saved = await store.getLoginOtp(firstOtp.mobile);
  assert.equal(saved.salt, firstOtp.salt);
  assert.equal(saved.code_hash, firstOtp.codeHash);
  assert.equal(saved.code_ciphertext, firstOtp.codeCiphertext);
  assert.equal(saved.name, firstOtp.name);
});

test("resending extends expiry without replacing the active OTP", async () => {
  const sentAt = Date.now();
  const otp = {
    mobile: "9876543211",
    name: "Resend Citizen",
    salt: "resend-salt",
    codeHash: "resend-hash",
    codeCiphertext: "encrypted-resend-code",
    expiresAt: sentAt + 5 * 60_000,
    sentAt
  };
  assert.equal(await store.reserveLoginOtp(otp), true);

  const resentAt = sentAt + 60_001;
  const resent = await store.resendLoginOtp({
    mobile: otp.mobile,
    sentAt: resentAt,
    expiresAt: resentAt + 5 * 60_000
  });
  assert.equal(resent.status, "sent");
  assert.equal(resent.otp.salt, otp.salt);
  assert.equal(resent.otp.code_hash, otp.codeHash);
  assert.equal(resent.otp.code_ciphertext, otp.codeCiphertext);
  assert.equal(resent.otp.expires_at, resentAt + 5 * 60_000);

  assert.equal((await store.resendLoginOtp({
    mobile: otp.mobile,
    sentAt: resentAt + 1_000,
    expiresAt: resentAt + 6 * 60_000
  })).status, "too_soon");
});

