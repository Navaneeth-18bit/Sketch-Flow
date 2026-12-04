const { auth: firebaseAuth } = require("../utils/firebaseAdmin");
const { supabase } = require("../utils/supabase");

const VALID_ROLES = ["student", "teacher", "admin"];
const SELF_ASSIGNABLE_ROLES = ["student", "teacher"];

const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

const setCustomRole = async (req, res, next) => {
  try {
    const authUid = req.auth?.uid || req.user?.uid;
    const { uid, role } = req.body || {};

    if (!authUid) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    if (!isNonEmptyString(uid) || !isNonEmptyString(role)) {
      return res.status(400).json({ error: "uid and role are required" });
    }
    if (uid !== authUid) {
      return res.status(403).json({ error: "Cannot assign a role to another user" });
    }
    if (!SELF_ASSIGNABLE_ROLES.includes(role)) {
      return res.status(403).json({ error: "Self-assignment is limited to student or teacher" });
    }

    let user;
    try {
      user = await firebaseAuth.getUser(uid);
    } catch (err) {
      if (err?.code === "auth/user-not-found") {
        return res.status(404).json({ error: "User not found" });
      }
      throw err;
    }

    const existingRole = user.customClaims?.role;
    if (existingRole) {
      if (existingRole !== role) {
        return res.status(409).json({ error: "User already has a role assigned", role: existingRole });
      }
    } else {
      await firebaseAuth.setCustomUserClaims(uid, { ...(user.customClaims || {}), role });
    }

    // Create teacher profile server-side (client no longer needs direct Supabase write access).
    if (role === "teacher") {
      const email = user.email || null;
      const name = user.displayName || (email ? email.split("@")[0] : "Teacher");
      const { error: profileError } = await supabase.from("teachers").upsert(
        [{ teacher_id: uid, email, name }],
        { onConflict: "teacher_id" }
      );
      if (profileError) {
        console.error("Supabase teacher profile upsert error:", profileError);
        return res.status(500).json({ error: "Failed to create teacher profile" });
      }
    }

    return res.json({ message: `Custom role ${role} set for user ${uid}`, role });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const allUsers = [];
    let nextPageToken;
    do {
      const result = await firebaseAuth.listUsers(1000, nextPageToken);
      allUsers.push(...result.users.map((u) => ({
        uid: u.uid,
        email: u.email || null,
        displayName: u.displayName || null,
        role: u.customClaims?.role || null,
        disabled: u.disabled,
        metadata: u.metadata,
      })));
      nextPageToken = result.pageToken;
    } while (nextPageToken);
    res.json(allUsers);
  } catch (error) {
    next(error);
  }
};

const updateUserRole = async (req, res, next) => {
  try {
    const { userId, role } = req.body || {};
    if (!isNonEmptyString(userId) || !isNonEmptyString(role)) {
      return res.status(400).json({ error: "userId and role are required" });
    }
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    let user;
    try {
      user = await firebaseAuth.getUser(userId);
    } catch (err) {
      if (err?.code === "auth/user-not-found") {
        return res.status(404).json({ error: "User not found" });
      }
      throw err;
    }

    await firebaseAuth.setCustomUserClaims(userId, { ...(user.customClaims || {}), role });

    if (role === "teacher" || role === "admin") {
      const email = user.email || null;
      const name = user.displayName || (email ? email.split("@")[0] : "User");
      const { error: profileError } = await supabase.from("teachers").upsert(
        [{ teacher_id: userId, email, name }],
        { onConflict: "teacher_id" }
      );
      if (profileError) {
        console.error("Supabase teacher profile upsert error:", profileError);
      }
    }

    res.json({ message: `User ${userId} updated to role ${role}` });
  } catch (error) {
    next(error);
  }
};

const getApiStatus = async (req, res) => {
  res.json({
    status: "online",
    timestamp: new Date().toISOString(),
    api_version: "1.0.0",
    service: "AI-Powered Diagram Analysis API",
  });
};

module.exports = {
  getAllUsers,
  updateUserRole,
  getApiStatus,
  setCustomRole,
};
