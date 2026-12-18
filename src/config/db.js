const { Pool } = require("pg");
const env = require("./env");
const log = require("../utils/log");

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: { rejectUnauthorized: false },
});
pool.on("error", (e) => log("Database error:", e.message)); // lost connections are logged, not fatal

module.exports = pool;
