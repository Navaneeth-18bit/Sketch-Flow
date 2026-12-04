const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");

const { handleChat, getChatHistory } = require("../controllers/chatController");
const { authMiddleware } = require("../middleware/auth");

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many chat requests, please try again later." },
});

router.use(authMiddleware);
router.use(chatLimiter);
router.post("/", handleChat);
router.get("/:sessionId", getChatHistory);

module.exports = router;