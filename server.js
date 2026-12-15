
const express = require("express");
const { Pool } = require("pg");

const app = express();

app.use(express.json());
app.use(express.static("public"));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL
    ? { rejectUnauthorized: false }
    : false
});

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
}

app.get("/", (req, res) => {
  const fs = require("fs");
  const filePath = path.join(__dirname, "index.html");

  console.log("Looking for homepage:", filePath);
  console.log("Homepage exists:", fs.existsSync(filePath));

  if (!fs.existsSync(filePath)) {
    return res.status(404).send("index.html is missing from server directory");
  }

  res.sendFile(filePath);
});

app.post("/api/register", async (req, res) => {
  try {
    const username = String(req.body.username || "").trim();

    if (!username || username.length > 50) {
      return res.status(400).json({
        error: "Enter a valid username."
      });
    }

    await pool.query(
      "INSERT INTO users (username) VALUES ($1)",
      [username]
    );

    res.json({ message: "Registration complete!" });
  } catch (error) {
    res.status(500).json({ error: "Server error." });
  }
});

app.get("/api/admin/users", async (req, res) => {
  const key = req.headers["x-admin-key"];

  if (!process.env.ADMIN_KEY ||
      key !== process.env.ADMIN_KEY) {
    return res.status(401).json({
      error: "Access denied."
    });
  }

  try {
    const result = await pool.query(
      "SELECT id, username, created_at FROM users ORDER BY id DESC"
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: "Database error." });
  }
});

const PORT = process.env.PORT || 3000;

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log("TomAdmin server is running on " + PORT);
    });
  })
  .catch(error => {
    console.error("Database initialization failed:", error);
    process.exit(1);
  });
