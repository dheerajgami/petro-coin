import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import fs from "node:fs";
import os from "node:os";
// NOTE: runMigrations() is intentionally NOT called here.
// It drops all tables. Run it manually ONCE via: node trigger_migration.js
// import { runMigrations } from "./src/migrations/migrate.js";

import authRoutes from "./src/routes/authRoutes.js";
import customerRoutes from "./src/routes/customerRoutes.js";
import adminRoutes from "./src/routes/adminRoutes.js";
import merchantRoutes from "./src/routes/merchantRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";
import fuelRoutes from "./src/routes/fuelRoutes.js";
import transportRoutes from "./src/routes/transportRoutes.js";

import { errorHandler } from "./src/middleware/errorMiddleware.js";
import { createServer } from "node:http";
import { initSocket } from "./src/socket.js";

dotenv.config();

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0"; // listen on all interfaces
const NETWORK = process.env.HOST || (() => {
  try {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]) {
        if (iface.family === "IPv4" && !iface.internal) {
          return iface.address;
        }
      }
    }
  } catch {
    // Ignore and fallback
  }
  return "127.0.0.1";
})(); // for display only

// Ensure upload directory exists
if (!fs.existsSync("uploads/profiles")) {
  fs.mkdirSync("uploads/profiles", { recursive: true });
}

// Middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",")
  : ["http://localhost:3000", "http://localhost:5173"]; // default development fallbacks

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or postman)
      if (!origin) return callback(null, true);
      
      if (process.env.NODE_ENV !== "production" || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);
app.use(express.json());

// API Request Logger Middleware
app.use((req, res, next) => {
  const start = Date.now();
  
  // Intercept response to log the status
  const originalSend = res.send;
  res.send = function (body) {
    const duration = Date.now() - start;
    
    // Log the API hit and its outcome
    if (res.statusCode >= 400) {
      console.log(`❌ [${req.method}] ${req.url} - ${res.statusCode} ERROR (${duration}ms)`);
    } else {
      console.log(`✅ [${req.method}] ${req.url} - ${res.statusCode} OK (${duration}ms)`);
    }
    
    return originalSend.call(this, body);
  };
  next();
});

// Serve uploaded files statically
app.use("/uploads", express.static("uploads"));

// ⚠️  runMigrations() is DISABLED here — it drops all tables!
// To reset the schema, run manually: node trigger_migration.js
// runMigrations();


// Routes
app.use("/api/auth", authRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/merchant", merchantRoutes);
app.use("/api/user", userRoutes);
app.use("/api/transport", transportRoutes);
app.use("/api", fuelRoutes);


app.get("/health", (req, res) => {
  res.status(200).json({ message: "health is done" });
});

// Error Handler (Must be after routes)
app.use(errorHandler);

// Health Check
app.get("/", (req, res) => {
  res.send("Petro-Coin API is running...");
});

// Socket.io Initialize karna
initSocket(server);

server.listen(PORT, HOST, () => {
  console.log(`\n🚀 Petro-Coin API Server Started`);
  console.log(`📡 Local:   http://localhost:${PORT}`);
  console.log(`🌐 Network: http://${NETWORK}:${PORT}\n`);
});
 
