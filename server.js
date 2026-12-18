const env = require("./src/config/env");
const db = require("./src/config/db");
const app = require("./src/app");
const log = require("./src/utils/log");

(async () => {
  try {
    const { rows } = await db.query("select current_database() as name");
    log(`Database connected (${rows[0].name})`);
  } catch (e) {
    console.error("Database connection failed:", e.message);
    process.exit(1);
  }
  app.listen(env.port, () => log(`Server running on port ${env.port}`));
})();
