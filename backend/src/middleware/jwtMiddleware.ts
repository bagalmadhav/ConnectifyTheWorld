
import { Request, Response, NextFunction, RequestHandler } from "express";
import { verifyToken } from "../utils/jwt";
import User from "../config/database";

const jwtMiddleware: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  void (async () => {
    const token = req.cookies?.token;

    if (!token) {
      res.status(401).json({
        message: "Authentication token missing",
      });
      return;
    }

    const decoded = verifyToken(token);

    if (!decoded.id) {
      res.status(401).json({
        message: "Invalid authentication token",
      });
      return;
    }

    // Fetch the current token version from MongoDB.
    const user = await User.findById(decoded.id)
      .select("tokenVersion")
      .lean();

    if (!user) {
      res.status(401).json({
        message: "User account not found",
      });
      return;
    }

    const currentTokenVersion = user.tokenVersion ?? 0;

    // Reject tokens issued before a password/session invalidation.
    if (decoded.tokenVersion !== currentTokenVersion) {
      res.status(401).json({
        message: "Session expired. Please log in again.",
      });
      return;
    }

    req.user = {
      id: decoded.id,
    };

    next();
  })().catch((error: unknown) => {
    console.error(
      "Authentication middleware error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    if (!res.headersSent) {
      res.status(401).json({
        message: "Unauthorized: Invalid or expired token",
      });
    }
  });
};

export default jwtMiddleware;
