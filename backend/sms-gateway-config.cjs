module.exports = Object.freeze({
  username: process.env.SMSGATE_USERNAME || "",
  password: process.env.SMSGATE_PASSWORD || "",
  apiUrl: process.env.SMSGATE_API_URL || "https://api.sms-gate.app/3rdparty/v1"
});
