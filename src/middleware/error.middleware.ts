import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";

type TErrorDetail = {
  field: string;
  message: string;
};

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let statusCode = 500;
  let message = "Internal server error";
  let errors: TErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err?.name === "ZodError" && Array.isArray(err.issues)) {
    statusCode = 400;
    message = "Validation Error";
    errors = err.issues.map(
      (issue: { path: PropertyKey[]; message: string }) => ({
        field: issue.path.map(String).join("."),
        message: issue.message,
      }),
    );
  } else if (err instanceof jwt.TokenExpiredError) {
    statusCode = 401;
    message = "Token has expired";
  } else if (err instanceof jwt.JsonWebTokenError) {
    statusCode = 401;
    message = "Invalid token";
  } else if (err?.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON body";
  } else if (err?.code === "23505") {
    statusCode = 409;
    message = "Email already registered";
  } else if (err?.code === "22P02" || err?.code === "22003") {
    statusCode = 400;
    message = "Invalid id";
  }

  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};

export default globalErrorHandler;
