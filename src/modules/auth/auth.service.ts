import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import config from "../../config/env.js";
import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import type { Role } from "../../types/index.js";
import type { TLoginPayload, TSignupPayload } from "./auth.validation.js";

type TPublicUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  created_at: Date;
  updated_at: Date;
};

// row we read for login (needs the hash to compare)
type TUserWithPassword = {
  id: number;
  name: string;
  email: string;
  role: Role;
  password: string;
};

const signupUser = async (payload: TSignupPayload): Promise<TPublicUser> => {
  const { name, email, password, role } = payload;

  // 1. Check whether the email is already taken
  const existing = await pool.query(`SELECT id FROM users WHERE email = $1`, [
    email,
  ]);

  if (existing.rowCount) {
    throw new AppError(409, "Email already registered");
  }

  // 2. Hash the password
  const hashPassword = await bcrypt.hash(password, 10);

  // 3. Save the user (RETURNING lists the columns by name, so the hash never leaves the db)
  const result = await pool.query<TPublicUser>(
    `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashPassword, role],
  );

  return result.rows[0] as TPublicUser;
};

const loginUser = async (payload: TLoginPayload) => {
  const { email, password } = payload;

  // 1. Check whether the user exists
  const result = await pool.query<TUserWithPassword>(
    `SELECT id, name, email, role, password FROM users WHERE email = $1`,
    [email],
  );

  const user = result.rows[0];

  // same 401 + same message for unknown email and wrong password,
  // so nobody can find out which emails are registered
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  // 2. Check the password
  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  // 3. Sign the JWT (token holds only id and role)
  const token = jwt.sign({ id: user.id, role: user.role }, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as NonNullable<SignOptions["expiresIn"]>,
  });

  // 4. Send the user back too, without the password hash
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = { signupUser, loginUser };
