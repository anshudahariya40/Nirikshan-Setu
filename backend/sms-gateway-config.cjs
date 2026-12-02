// Keep the defaults here so local and Docker runs need no dotenv file.
module.exports = Object.freeze({
  username: "OOELL4",
  password: "Anuj@7317549567",
  get authTokenSecret() {
    return process.env.AUTH_TOKEN_SECRET || "1b9410b2c937cc71136c5f49e7ed427ed67f3f0a6a5882bb16534f5036396238";
  },
  get adminMobile() {
    return process.env.ADMIN_MOBILE || "7317549567";
  },
  get apiUrl() {
    return process.env.SMSGATE_API_URL || "https://api.sms-gate.app/3rdparty/v1";
  }
});
