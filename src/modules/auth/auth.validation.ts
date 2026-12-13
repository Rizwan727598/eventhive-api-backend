import { z } from "zod";
import { USER_ROLE } from "../../types/index.js";

export const signupSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(1, "Name is required"),
  email: z.email("Invalid email"),
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required"),
  role: z.enum(USER_ROLE).default(USER_ROLE.attendee),
});

export const loginSchema = z.object({
  email: z.email("Invalid email"),
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required"),
});

export type TSignupPayload = z.infer<typeof signupSchema>;
export type TLoginPayload = z.infer<typeof loginSchema>;
