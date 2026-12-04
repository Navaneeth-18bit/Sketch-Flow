const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const { getAllUsers, updateUserRole, getApiStatus, setCustomRole } = require("../controllers/adminController");
const { authMiddleware } = require("../middleware/auth");
const checkRole = require("../middleware/checkRole");

const adminLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many admin requests, please try again later." },
});

router.use(adminLimiter);

// Public health/status endpoint (no auth required)
router.get("/status", getApiStatus);

// Initial role assignment requires a verified Firebase token.
// The controller enforces uid === req.auth.uid and disallows self-admin assignment.
router.post("/set-initial-role", authMiddleware, setCustomRole);

// All remaining admin routes are protected by authMiddleware and checkRole(['admin'])
router.use(authMiddleware);
router.use(checkRole(["admin"]));

router.get("/users", getAllUsers);
router.post("/update-role", updateUserRole);

module.exports = router;