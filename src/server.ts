import app from "./app.js";
import config from "./config/env.js";
import { initDB, pool } from "./config/db.js";

const main = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("db connected");
    await initDB();
    console.log("tables ready");
  } catch (error) {
    console.error("db setup failed:", error);
    process.exit(1);
  }

  app.listen(config.port, () => {
    console.log(`Server running on http://localhost:${config.port}`);
  });
};

main();
