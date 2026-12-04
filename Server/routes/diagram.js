const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const {
  analyzeDiagramHandler,
  improveDiagramHandler,
  explainDiagramHandler,
  chatWithDiagramHandler,
  getRecentAnalyzedDiagrams,
} = require("../controllers/diagramController");
const upload = require("../middleware/upload");
const { authMiddleware } = require("../middleware/auth");
const checkRole = require("../middleware/checkRole");

// Rate limit: 10 requests per minute per user
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please try again after a minute" },
});

// Operations restricted to Teacher and Admin
router.post("/analyze-diagram", apiLimiter, authMiddleware, checkRole(['teacher', 'admin']), upload.single("image"), analyzeDiagramHandler);
router.post("/improve-diagram", apiLimiter, authMiddleware, checkRole(['teacher', 'admin']), upload.single("image"), improveDiagramHandler);
router.post("/explain-diagram", apiLimiter, authMiddleware, checkRole(['teacher', 'admin']), upload.single("image"), explainDiagramHandler);
router.get("/recent", apiLimiter, authMiddleware, checkRole(['teacher', 'admin']), getRecentAnalyzedDiagrams);

// Chat restricted to authenticated users (Student, Teacher, Admin)
router.post("/chat-diagram", apiLimiter, authMiddleware, checkRole(['student', 'teacher', 'admin']), chatWithDiagramHandler);

module.exports = router;
