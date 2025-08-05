const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const path = require("path");

const SystemMonitorDB = require("./database-simple");
const createSystemRoutes = require("./routes/systems");

class SystemMonitorServer {
  constructor(options = {}) {
    this.app = express();
    this.port = options.port || process.env.PORT || 3001;
    this.host = options.host || process.env.HOST || "localhost";

    // Initialize database
    this.db = new SystemMonitorDB(options.dbPath);

    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  setupMiddleware() {
    // Security middleware
    this.app.use(
      helmet({
        contentSecurityPolicy: false, // Allow for development
      })
    );

    // Compression middleware
    this.app.use(compression());

    // CORS configuration for dashboard and client
    this.app.use(
      cors({
        origin: [
          "http://localhost:3000",
          "http://localhost:5173", // Vite dev server
          "http://localhost:8080",
          "http://127.0.0.1:3000",
          "http://127.0.0.1:5173",
          "http://127.0.0.1:8080",
        ],
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
      })
    );

    // Body parsing middleware
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    // Request logging middleware
    this.app.use((req, res, next) => {
      const timestamp = new Date().toISOString();
      console.log(`${timestamp} - ${req.method} ${req.path} - ${req.ip}`);
      next();
    });

    // Add request ID for debugging
    this.app.use((req, res, next) => {
      req.id = Math.random().toString(36).substr(2, 9);
      res.setHeader("X-Request-ID", req.id);
      next();
    });
  }

  setupRoutes() {
    // Health check endpoint
    this.app.get("/health", (req, res) => {
      const dbHealthy = this.db.isHealthy();
      const status = dbHealthy ? "healthy" : "unhealthy";
      const statusCode = dbHealthy ? 200 : 503;

      res.status(statusCode).json({
        status,
        timestamp: new Date().toISOString(),
        version: "1.0.0",
        database: dbHealthy ? "connected" : "disconnected",
        uptime: process.uptime(),
      });
    });

    // API info endpoint
    this.app.get("/api", (req, res) => {
      res.json({
        name: "System Monitor API",
        version: "1.0.0",
        description: "REST API for system monitoring data",
        endpoints: {
          systems: "/api/systems",
          health: "/health",
          docs: "/api/docs",
        },
        timestamp: new Date().toISOString(),
      });
    });

    // System routes
    this.app.use("/api/systems", createSystemRoutes(this.db));

    // API documentation endpoint
    this.app.get("/api/docs", (req, res) => {
      res.json({
        openapi: "3.0.0",
        info: {
          title: "System Monitor API",
          version: "1.0.0",
          description: "API for managing system monitoring data",
        },
        paths: {
          "/api/systems": {
            get: {
              summary: "Get all systems",
              parameters: [
                { name: "os_type", in: "query", schema: { type: "string" } },
                {
                  name: "has_issues",
                  in: "query",
                  schema: { type: "boolean" },
                },
                { name: "limit", in: "query", schema: { type: "integer" } },
                { name: "search", in: "query", schema: { type: "string" } },
              ],
            },
            post: {
              summary: "Submit system data",
              requestBody: {
                required: true,
                content: {
                  "application/json": {
                    schema: {
                      type: "object",
                      required: ["machineId"],
                      properties: {
                        machineId: { type: "string" },
                        hostname: { type: "string" },
                        osType: { type: "string" },
                        osVersion: { type: "string" },
                        diskEncrypted: { type: "boolean" },
                        osUpdated: { type: "boolean" },
                        antivirusActive: { type: "boolean" },
                        sleepConfigured: { type: "boolean" },
                      },
                    },
                  },
                },
              },
            },
          },
          "/api/systems/{machineId}": {
            get: {
              summary: "Get specific system",
              parameters: [
                {
                  name: "machineId",
                  in: "path",
                  required: true,
                  schema: { type: "string" },
                },
                {
                  name: "include_history",
                  in: "query",
                  schema: { type: "boolean" },
                },
              ],
            },
          },
          "/health": {
            get: {
              summary: "Health check",
              responses: {
                200: { description: "Service is healthy" },
                503: { description: "Service is unhealthy" },
              },
            },
          },
        },
      });
    });

    // 404 handler for unknown routes
    this.app.use("*", (req, res) => {
      res.status(404).json({
        success: false,
        error: "Route not found",
        path: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString(),
      });
    });
  }

  setupErrorHandling() {
    // Global error handler
    this.app.use((error, req, res, next) => {
      console.error(`Error in request ${req.id}:`, error);

      // Don't leak error details in production
      const isDevelopment = process.env.NODE_ENV !== "production";

      res.status(error.status || 500).json({
        success: false,
        error: error.message || "Internal server error",
        ...(isDevelopment && { stack: error.stack }),
        requestId: req.id,
        timestamp: new Date().toISOString(),
      });
    });

    // Handle uncaught promise rejections
    process.on("unhandledRejection", (reason, promise) => {
      console.error("Unhandled Rejection at:", promise, "reason:", reason);
    });

    // Handle uncaught exceptions
    process.on("uncaughtException", (error) => {
      console.error("Uncaught Exception:", error);
      this.gracefulShutdown(1);
    });

    // Handle SIGTERM and SIGINT for graceful shutdown
    process.on("SIGTERM", () => {
      console.log("SIGTERM received, starting graceful shutdown...");
      this.gracefulShutdown(0);
    });

    process.on("SIGINT", () => {
      console.log("SIGINT received, starting graceful shutdown...");
      this.gracefulShutdown(0);
    });
  }

  async start() {
    try {
      // Start cleanup interval (run every hour)
      this.startCleanupInterval();

      // Start server
      this.server = this.app.listen(this.port, this.host, () => {
        console.log(`🚀 System Monitor API Server started`);
        console.log(`📡 Server: http://${this.host}:${this.port}`);
        console.log(`🏥 Health: http://${this.host}:${this.port}/health`);
        console.log(`📚 API Docs: http://${this.host}:${this.port}/api/docs`);
        console.log(`💾 Database: ${this.db.dbPath}`);
        console.log(`🕐 Started at: ${new Date().toISOString()}`);
      });

      return this.server;
    } catch (error) {
      console.error("Failed to start server:", error);
      throw error;
    }
  }

  startCleanupInterval() {
    // Clean up old history records every hour
    setInterval(async () => {
      try {
        const cleaned = await this.db.cleanup();
        if (cleaned > 0) {
          console.log(`Cleaned up ${cleaned} old history records`);
        }
      } catch (error) {
        console.error("Error during cleanup:", error);
      }
    }, 60 * 60 * 1000); // 1 hour
  }

  async gracefulShutdown(exitCode = 0) {
    console.log("Starting graceful shutdown...");

    // Close server
    if (this.server) {
      this.server.close(() => {
        console.log("HTTP server closed");
      });
    }

    // Close database
    if (this.db) {
      this.db.close();
    }

    // Exit process
    setTimeout(() => {
      console.log("Graceful shutdown completed");
      process.exit(exitCode);
    }, 1000);
  }

  // Utility methods for testing
  getApp() {
    return this.app;
  }

  getDB() {
    return this.db;
  }
}

// Start server if this file is run directly
if (require.main === module) {
  const server = new SystemMonitorServer();
  server.start().catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });
}

module.exports = SystemMonitorServer;
