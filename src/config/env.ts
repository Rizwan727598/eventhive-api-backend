import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const requiredKeys = ["DATABASE_URL", "JWT_SECRET", "JWT_EXPIRES_IN", "PORT"];

const missing = requiredKeys.filter((key) => !process.env[key]?.trim());

if (missing.length > 0) {
  throw new Error(`Missing environment variables: ${missing.join(", ")}`);
}

const config = {
  database_url: process.env.DATABASE_URL as string,
  jwt_secret: process.env.JWT_SECRET as string,
  jwt_expires_in: process.env.JWT_EXPIRES_IN as string,
  port: Number(process.env.PORT),
};

export default config;
