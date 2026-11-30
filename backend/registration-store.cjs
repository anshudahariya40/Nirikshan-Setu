const { randomUUID } = require("node:crypto");
const { mkdirSync } = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const infrastructureCategories = [
  "Roads", "Streetlights", "Water supply", "Drainage", "Waste management",
  "Public sanitation", "Public buildings", "Other"
];
let database;

function normalizeIndianMobile(value) {
  const localized = String(value ?? "").replace(/[०-९]/g, digit => String("०१२३४५६७८९".indexOf(digit)));
  if (!/^\s*\+?[\d\s().-]+\s*$/.test(localized)) return "";
  const digits = localized.replace(/\D/g, "");
  const national = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9][0-9]{9}$/.test(national) ? national : "";
}

function invalidRegistration() {
  return Object.assign(new Error("Enter valid registration details."), { statusCode: 400 });
}

function requiredText(value, maxLength, errorFactory = invalidRegistration) {
  if (typeof value !== "string") throw errorFactory();
  const text = value.trim();
  if (!text || text.length > maxLength || /[\u0000-\u001f\u007f]/.test(text)) {
    throw errorFactory();
  }
  return text;
}

function validateRegistration(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw invalidRegistration();
  }

  const mobile = normalizeIndianMobile(payload.mobile);
  if (!mobile) throw invalidRegistration();
  return {
    name: requiredText(payload.name, 120),
    mobile,
    district: requiredText(payload.district, 100),
    city: requiredText(payload.city, 100)
  };
}

function invalidComplaint() {
  return Object.assign(new Error("Enter valid customer complaint details."), { statusCode: 400 });
}

function optionalText(value, maxLength) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string" || value.length > maxLength || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) {
    throw invalidComplaint();
  }
  return value.trim();
}

function validateComplaint(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || payload.type !== "complaint") {
    throw invalidComplaint();
  }
  if (typeof payload.id !== "string" || !/^[A-Za-z0-9-]{1,80}$/.test(payload.id)) {
    throw invalidComplaint();
  }
  const category = requiredText(payload.category, 100, invalidComplaint);
  if (!infrastructureCategories.includes(category)) throw invalidComplaint();

  const evidence = payload.evidence ?? [];
  if (!Array.isArray(evidence) || evidence.length > 5) throw invalidComplaint();
  let evidenceBytes = 0;
  const sanitizedEvidence = evidence.map(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw invalidComplaint();
    const name = requiredText(item.name, 180, invalidComplaint);
    const dataUrl = requiredText(item.dataUrl, 700_000, invalidComplaint);
    if (!/^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(dataUrl)) throw invalidComplaint();
    evidenceBytes += dataUrl.length;
    return { name, dataUrl };
  });
  if (evidenceBytes > 2_500_000) throw invalidComplaint();

  const severity = payload.severity || "Medium";
  if (!["Low", "Medium", "High", "Critical"].includes(severity)) throw invalidComplaint();
  const report = {
    id: payload.id,
    type: "complaint",
    category,
    issue: requiredText(payload.issue, 200, invalidComplaint),
    description: requiredText(payload.description, 5_000, invalidComplaint),
    location: requiredText(payload.location, 500, invalidComplaint),
    landmark: optionalText(payload.landmark, 500),
    severity,
    safetyObservation: optionalText(payload.safetyObservation, 2_000),
    recommendedAction: optionalText(payload.recommendedAction, 2_000),
    inspectionDate: optionalText(payload.inspectionDate, 60),
    evidence: sanitizedEvidence,
    status: "Reported",
    severityVerified: false,
    verificationStatus: "Not verified"
  };

  if (payload.coordinates && typeof payload.coordinates === "object" && !Array.isArray(payload.coordinates)) {
    report.coordinates = {
      latitude: optionalText(payload.coordinates.latitude, 32),
      longitude: optionalText(payload.coordinates.longitude, 32),
      label: optionalText(payload.coordinates.label, 100)
    };
  }
  return report;
}

function getDatabase() {
  if (!database) {
    const databasePath = path.resolve(
      process.env.SQLITE_DATABASE_PATH || path.join(__dirname, "..", "data", "nirikshan.sqlite")
    );
    mkdirSync(path.dirname(databasePath), { recursive: true });
    database = new DatabaseSync(databasePath);
    database.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        mobile TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL DEFAULT 'citizen',
        district TEXT NOT NULL,
        city TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS complaints (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        profile_id TEXT,
        report_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS complaints_user_created
        ON complaints(user_id, created_at DESC);
      CREATE TABLE IF NOT EXISTS login_otps (
        mobile TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        salt TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        code_ciphertext TEXT NOT NULL DEFAULT '',
        expires_at INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        last_sent_at INTEGER NOT NULL
      );
    `);
    const userColumns = database.prepare("PRAGMA table_info(users)").all();
    if (!userColumns.some(column => column.name === "role")) {
      database.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'citizen'");
    }
    const otpColumns = database.prepare("PRAGMA table_info(login_otps)").all();
    if (!otpColumns.some(column => column.name === "code_ciphertext")) {
      database.exec("ALTER TABLE login_otps ADD COLUMN code_ciphertext TEXT NOT NULL DEFAULT ''");
    }
  }
  return database;
}

function userFromRow(row) {
  if (!row) return null;
  return {
    _id: row.id,
    name: row.name,
    mobile: row.mobile,
    role: row.role || "citizen",
    district: row.district,
    city: row.city,
    passwordHash: row.password_hash,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at)
  };
}

async function createUser(registration, passwordHash) {
  const db = getDatabase();
  const now = new Date().toISOString();
  const id = randomUUID();
  try {
    db.prepare(`
      INSERT INTO users (id, name, mobile, role, district, city, password_hash, created_at, updated_at)
      VALUES (?, ?, ?, 'citizen', ?, ?, ?, ?, ?)
    `).run(id, registration.name, registration.mobile, registration.district, registration.city, passwordHash, now, now);
  } catch (error) {
    if (error.errcode === 2067) {
      throw Object.assign(new Error("An account already uses this mobile number."), { code: 11000 });
    }
    throw error;
  }
  return userFromRow(db.prepare("SELECT * FROM users WHERE id = ?").get(id));
}

async function createCitizenUser(name, mobile) {
  const db = getDatabase();
  const now = new Date().toISOString();
  const id = randomUUID();
  db.prepare(`
    INSERT INTO users (id, name, mobile, role, district, city, password_hash, created_at, updated_at)
    VALUES (?, ?, ?, 'citizen', '', '', '', ?, ?)
  `).run(id, name, mobile, now, now);
  return userFromRow(db.prepare("SELECT * FROM users WHERE id = ?").get(id));
}

async function checkDatabase() {
  getDatabase().prepare("SELECT 1").get();
}

async function findUserByMobile(mobile) {
  return userFromRow(getDatabase().prepare("SELECT * FROM users WHERE mobile = ?").get(mobile));
}

async function findUserById(id) {
  if (typeof id !== "string") return null;
  return userFromRow(getDatabase().prepare("SELECT * FROM users WHERE id = ?").get(id));
}

async function setUserRole(mobile, role) {
  const normalizedMobile = normalizeIndianMobile(mobile);
  const allowedRoles = new Set(["citizen", "inspector", "contractor", "worker", "supervisor", "municipal_officer"]);
  if (!normalizedMobile || !allowedRoles.has(role)) throw new Error("Provide a valid mobile number and role.");
  const result = getDatabase().prepare("UPDATE users SET role = ?, updated_at = ? WHERE mobile = ?")
    .run(role, new Date().toISOString(), normalizedMobile);
  return result.changes > 0;
}

async function storeLoginOtp({ mobile, name = "", salt, codeHash, codeCiphertext = "", expiresAt, sentAt }) {
  const db = getDatabase();
  db.prepare("DELETE FROM login_otps WHERE expires_at <= ?").run(sentAt);
  db.prepare(`
    INSERT INTO login_otps (mobile, name, salt, code_hash, code_ciphertext, expires_at, attempts, last_sent_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    ON CONFLICT(mobile) DO UPDATE SET name=excluded.name, salt=excluded.salt,
      code_ciphertext=excluded.code_ciphertext,
      code_hash=excluded.code_hash, expires_at=excluded.expires_at, attempts=0,
      last_sent_at=excluded.last_sent_at
  `).run(mobile, String(name).trim(), salt, codeHash, codeCiphertext, expiresAt, sentAt);
}

async function reserveLoginOtp({ mobile, name, salt, codeHash, codeCiphertext = "", expiresAt, sentAt }) {
  const result = getDatabase().prepare(`
    INSERT INTO login_otps (mobile, name, salt, code_hash, code_ciphertext, expires_at, attempts, last_sent_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    ON CONFLICT(mobile) DO UPDATE SET name=excluded.name, salt=excluded.salt,
      code_hash=excluded.code_hash, code_ciphertext=excluded.code_ciphertext,
      expires_at=excluded.expires_at, attempts=0,
      last_sent_at=excluded.last_sent_at
    WHERE excluded.last_sent_at - login_otps.last_sent_at >= 60000
  `).run(mobile, String(name).trim(), salt, codeHash, codeCiphertext, expiresAt, sentAt);
  return Number(result.changes) === 1;
}

async function resendLoginOtp({ mobile, sentAt, expiresAt }) {
  const db = getDatabase();
  const existing = db.prepare("SELECT * FROM login_otps WHERE mobile = ?").get(mobile);
  if (!existing) return { status: "missing" };
  if (sentAt - existing.last_sent_at < 60_000) return { status: "too_soon" };
  if (existing.attempts >= 5) return { status: "attempts_exceeded" };
  if (!existing.code_ciphertext) return { status: "not_resendable" };

  const result = db.prepare(`
    UPDATE login_otps SET expires_at = ?, last_sent_at = ?
    WHERE mobile = ? AND last_sent_at <= ? AND attempts < 5 AND code_ciphertext <> ''
  `).run(expiresAt, sentAt, mobile, sentAt - 60_000);
  if (Number(result.changes) !== 1) return { status: "too_soon" };
  return {
    status: "sent",
    otp: db.prepare("SELECT * FROM login_otps WHERE mobile = ?").get(mobile)
  };
}

async function getLoginOtp(mobile) {
  return getDatabase().prepare("SELECT * FROM login_otps WHERE mobile = ?").get(mobile) || null;
}

async function incrementLoginOtpAttempts(mobile) {
  getDatabase().prepare("UPDATE login_otps SET attempts = attempts + 1 WHERE mobile = ? AND attempts < 5").run(mobile);
}

async function deleteLoginOtp(mobile, salt) {
  if (salt) {
    getDatabase().prepare("DELETE FROM login_otps WHERE mobile = ? AND salt = ?").run(mobile, salt);
    return;
  }
  getDatabase().prepare("DELETE FROM login_otps WHERE mobile = ?").run(mobile);
}

async function consumeLoginOtp({ mobile, salt, codeHash, now }) {
  const result = getDatabase().prepare(`
    DELETE FROM login_otps
    WHERE mobile = ? AND salt = ? AND code_hash = ? AND expires_at >= ? AND attempts < 5
  `).run(mobile, salt, codeHash, now);
  return Number(result.changes) === 1;
}

async function createComplaint(userId, payload) {
  const db = getDatabase();
  const report = validateComplaint(payload);
  const createdAt = new Date().toISOString();
  const serializedReport = JSON.stringify(report);
  const result = db.prepare(`
    INSERT INTO complaints (id, user_id, profile_id, report_json, created_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `).run(report.id, userId, null, serializedReport, createdAt);

  const saved = db.prepare("SELECT user_id, report_json, created_at FROM complaints WHERE id = ?").get(report.id);
  if (!saved || saved.user_id !== userId) {
    throw Object.assign(new Error("This complaint identifier is already in use."), { statusCode: 409 });
  }
  if (Number(result.changes) === 0) {
    return { ...JSON.parse(saved.report_json), createdAt: saved.created_at };
  }
  return { ...report, createdAt };
}

function closeDatabase() {
  if (database) {
    database.close();
    database = undefined;
  }
}

module.exports = {
  checkDatabase,
  closeDatabase,
  createComplaint,
  createUser,
  createCitizenUser,
  findUserById,
  setUserRole,
  findUserByMobile,
  storeLoginOtp,
  reserveLoginOtp,
  resendLoginOtp,
  getLoginOtp,
  incrementLoginOtpAttempts,
  deleteLoginOtp,
  consumeLoginOtp,
  normalizeIndianMobile,
  validateComplaint,
  validateRegistration
};
