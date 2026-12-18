
import { config } from "dotenv";

config();

const database = process.env.DATABASE;
const jwtSecret = process.env.SECRET_KEY;
const nodeEnv = process.env.NODE_ENV || "development";

if (!database) {
  throw new Error("DATABASE environment variable is missing.");
}

if (!jwtSecret) {
  throw new Error("SECRET_KEY environment variable is missing.");
}

if (jwtSecret.length < 32) {
  throw new Error("SECRET_KEY must contain at least 32 characters.");
}

const allowedOrigins = (
  process.env.ALLOWED_ORIGINS ||
  "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (nodeEnv === "production" && !process.env.ALLOWED_ORIGINS) {
  throw new Error(
    "ALLOWED_ORIGINS must be configured in production."
  );
}

const port = Number(process.env.PORT) || 3000;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid port number.");
}

export const environment = {
  database,
  jwtSecret,
  port,
  nodeEnv,
  isProduction: nodeEnv === "production",
  allowedOrigins,
};
