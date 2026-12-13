// Load .env into process.env (built into Node, no dotenv needed).
// On Render/Railway there is no .env file: variables come from the dashboard.
try {
  process.loadEnvFile();
} catch {
  // no .env file, rely on real environment variables
}

const requiredKeys = ["DATABASE_URL", "JWT_SECRET", "JWT_EXPIRES_IN", "PORT"] as const;

const missing = requiredKeys.filter((key) => !process.env[key]?.trim());

if (missing.length > 0) {
  console.error(`Missing environment variables: ${missing.join(", ")}`);
  console.error("Add them to your .env file (see .env.example) and start again.");
  process.exit(1);
}

export const env = {
  DATABASE_URL: process.env.DATABASE_URL as string,
  JWT_SECRET: process.env.JWT_SECRET as string,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN as string,
  PORT: Number(process.env.PORT),
};
