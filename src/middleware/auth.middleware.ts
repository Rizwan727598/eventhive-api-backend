import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env.js";
import AppError from "../utils/AppError.js";
import { USER_ROLE, type Role } from "../types/index.js";

const allRoles: string[] = Object.values(USER_ROLE);

const auth = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // 1. Check if the token exists
    const header = req.headers.authorization;

    if (!header) {
      throw new AppError(401, "Unauthorized access");
    }

    const token = header.startsWith("Bearer ")
      ? header.slice("Bearer ".length).trim()
      : header.trim();

    if (!token) {
      throw new AppError(401, "Unauthorized access");
    }

    // 2. Verify the token
    let decoded: string | JwtPayload;
    try {
      decoded = jwt.verify(token, config.jwt_secret, { algorithms: ["HS256"] });
    } catch {
      throw new AppError(401, "Invalid or expired token");
    }

    // 3. Check the token holds a valid id and role
    if (
      typeof decoded !== "object" ||
      typeof decoded.id !== "number" ||
      !allRoles.includes(decoded.role)
    ) {
      throw new AppError(401, "Invalid or expired token");
    }

    // 4. Attach the user to req
    req.user = { id: decoded.id, role: decoded.role as Role };

    // 5. Check the user's role is in the allowed list
    if (roles.length && !roles.includes(req.user.role)) {
      throw new AppError(403, "Forbidden access");
    }

    next();
  };
};

export default auth;
