import type { Request, Response } from "express";
import { authService } from "./auth.service.js";
import sendResponse from "../../utils/sendResponse.js";

// no try/catch: Express 5 sends async errors to the global error handler
const signupUser = async (req: Request, res: Response) => {
  const result = await authService.signupUser(req.body);

  sendResponse(res, {
    statusCode: 201,
    message: "User registered successfully",
    data: result,
  });
};

const loginUser = async (req: Request, res: Response) => {
  const result = await authService.loginUser(req.body);

  sendResponse(res, {
    statusCode: 200,
    message: "Login successful",
    data: result,
  });
};

export const authController = { signupUser, loginUser };
