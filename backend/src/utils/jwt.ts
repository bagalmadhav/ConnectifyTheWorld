
import jwt, { JwtPayload } from "jsonwebtoken";
import { environment } from "../config/environment";

export interface AuthTokenPayload extends JwtPayload {
  id: string;
  tokenVersion: number;
}

// Generate JWT token
const createToken = (
  id: string,
  tokenVersion: number = 0
): string => {
  if (!id || typeof id !== "string") {
    throw new Error("A valid user ID is required to generate JWT");
  }

  if (!Number.isInteger(tokenVersion) || tokenVersion < 0) {
    throw new Error("A valid token version is required");
  }

  return jwt.sign(
    { id, tokenVersion },
    environment.jwtSecret,
    { expiresIn: "24h" }
  );
};

// Verify JWT token
const verifyToken = (token: string): AuthTokenPayload => {
  const decoded = jwt.verify(token, environment.jwtSecret);

  if (
    typeof decoded === "string" ||
    typeof decoded.id !== "string" ||
    !decoded.id.trim() ||
    !Number.isInteger(decoded.tokenVersion) ||
    decoded.tokenVersion < 0
  ) {
    throw new Error("Invalid token payload");
  }

  return decoded as AuthTokenPayload;
};

export { createToken, verifyToken };
