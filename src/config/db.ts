import { Pool } from "pg";
import { env } from "./env.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
});

// Run one tiny query to prove the database is reachable.
export const connectDB = async (): Promise<void> => {
  await pool.query("SELECT 1");
};
