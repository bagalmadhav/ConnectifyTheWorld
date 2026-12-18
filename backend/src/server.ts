
import express, { Request, Response, NextFunction } from "express";
import http from "http";
import cookieParser from "cookie-parser";
import cors from "cors";
import compression from "compression";

import { environment } from "./config/environment";
import { connectDatabase } from "./config/database";
import routes from "./routes/routes";
import { WS_SERVER } from "./websocket/ws";
import { verifyEmailConnection } from "./services/email.service";

const app = express();
const server = http.createServer(app);

app.disable("x-powered-by");

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || environment.allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Origin not allowed by CORS"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(compression());

WS_SERVER(server);

app.use("/api", routes);

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
  });
});

app.use(
  (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
  ): void => {
    console.error("Application error:", err.message);

    res.status(500).json({
      success: false,
      message: "An unexpected error occurred",
    });
  }
);

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    try {
      await verifyEmailConnection();
    } catch (emailError) {
      console.error(
        "SMTP verification failed. Email functionality may be unavailable:",
        emailError instanceof Error ? emailError.message : emailError
      );
    }

    server.listen(environment.port, "0.0.0.0", () => {
      console.log(`Server listening on port ${environment.port}`);
      console.log(`Environment: ${environment.nodeEnv}`);
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error instanceof Error ? error.message : error
    );

    process.exit(1);
  }
}

void startServer();
