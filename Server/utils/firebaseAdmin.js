const fs = require("fs");
const path = require("path");
const { cert, getApps, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

const loadServiceAccount = () => {
  const jsonEnv = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const b64Env = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;

  if (jsonEnv) {
    try {
      return JSON.parse(jsonEnv);
    } catch {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON");
    }
  }

  if (b64Env) {
    try {
      const decoded = Buffer.from(b64Env, "base64").toString("utf8");
      return JSON.parse(decoded);
    } catch {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 is not valid base64 JSON");
    }
  }

  const filePath =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    path.resolve(__dirname, "../firebase_service_account.json");

  if (fs.existsSync(filePath)) {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  }

  throw new Error(
    "Firebase service account not found. Provide firebase_service_account.json or FIREBASE_SERVICE_ACCOUNT_JSON/BASE64/PATH."
  );
};

const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(loadServiceAccount()) });
const auth = getAuth(app);

module.exports = { auth, app };
