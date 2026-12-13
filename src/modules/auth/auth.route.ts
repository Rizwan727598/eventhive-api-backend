import { Router } from "express";
import { authController } from "./auth.controller.js";
import validateRequest from "../../middleware/validateRequest.js";
import { loginSchema, signupSchema } from "./auth.validation.js";

const router = Router();
router.post("/signup", validateRequest(signupSchema), authController.signupUser);
router.post("/login", validateRequest(loginSchema), authController.loginUser);
export const authRoute = router;
