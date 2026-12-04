const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const { morganLogger, logger } = require("./utils/logger");
const errorHandler = require("./middleware/errorHandler");
const chatRoute = require("./routes/chat");
const diagramRoute = require("./routes/diagram");
const adminRoute = require("./routes/admin");
const sessionRoute = require("./routes/session");

const swaggerUi = require("swagger-ui-express");
const YAML = require("yamljs");
let swaggerDocument = null;
try {
  swaggerDocument = YAML.load(path.resolve(__dirname, "swagger.yaml"));
} catch (err) {
  logger.error("Failed to load swagger.yaml", { message: err.message });
}

const http = require("http");
const { Server } = require("socket.io");
const { auth } = require("./utils/firebaseAdmin");
const { supabase } = require("./utils/supabase");

const app = express();
const server = http.createServer(app);

const configuredOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const isAllowedOrigin = (origin) => {
  if (!origin) return true; // non-browser / same-origin tools
  const normalized = origin.replace(/\/+$/, "");
  return configuredOrigins.includes(normalized);
};

const corsOptions = {
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) return callback(null, true);
    return callback(new Error("CORS origin not allowed"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

const io = new Server(server, { cors: corsOptions });

app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "script-src": ["'self'", "'unsafe-inline'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "img-src": ["'self'", "data:", "https:"],
    },
  },
}));
app.use(cors(corsOptions));
app.use(express.json({ limit: "2mb" }));
app.use(morganLogger);

if (swaggerDocument) {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}
app.use("/api/chat", chatRoute);
app.use("/api/admin", adminRoute);
app.use("/api/sessions", sessionRoute);
app.use("/api", diagramRoute);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);

io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      (typeof socket.handshake.headers?.authorization === "string"
        ? socket.handshake.headers.authorization.replace(/^Bearer\s+/i, "")
        : null);
    if (!token) return next(new Error("Unauthorized"));
    const decoded = await auth.verifyIdToken(token);
    socket.data.user = { uid: decoded.uid, role: decoded.role || "student" };
    return next();
  } catch {
    return next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  logger.info(`User connected: ${socket.id}`);

  socket.on("join_diagram_chat", async (diagramId) => {
    try {
      if (typeof diagramId !== "string" || diagramId.length < 8 || diagramId.length > 128) {
        return socket.emit("chat_error", { error: "Invalid room id" });
      }
      // Optional: verify session ownership when diagramId is a UUID-like session id.
      const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (UUID_RE.test(diagramId)) {
        const { data: session, error } = await supabase
          .from("sessions")
          .select("session_id")
          .eq("session_id", diagramId)
          .eq("teacher_id", socket.data.user.uid)
          .maybeSingle();
        if (error) throw error;
        if (!session) return socket.emit("chat_error", { error: "Not allowed to join this room" });
      }
      socket.join(diagramId);
      logger.info(`User ${socket.id} joined chat: ${diagramId}`);
    } catch (err) {
      logger.error("join_diagram_chat failed", { message: err.message });
      socket.emit("chat_error", { error: "Failed to join chat room" });
    }
  });

  socket.on("send_message", (data) => {
    try {
      if (!data || typeof data !== "object") return;
      const { diagramId, message } = data;
      if (typeof diagramId !== "string" || typeof message !== "string" || !message.trim()) {
        return socket.emit("chat_error", { error: "Invalid message payload" });
      }
      const safeMessage = message.trim().slice(0, 2000);
      io.to(diagramId).emit("receive_message", {
        sender: "user",
        text: safeMessage,
        timestamp: new Date().toISOString(),
      });
      setTimeout(() => {
        io.to(diagramId).emit("receive_message", {
          sender: "ai",
          text: "AI responses are not enabled on this socket endpoint yet.",
          timestamp: new Date().toISOString(),
        });
      }, 500);
    } catch (err) {
      logger.error("send_message failed", { message: err.message });
    }
  });

  socket.on("disconnect", () => {
    logger.info(`User disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT}`);
});


