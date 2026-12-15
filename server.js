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
}
         
