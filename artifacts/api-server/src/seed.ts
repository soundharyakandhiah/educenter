import bcrypt from "bcryptjs";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function seed() {
  try {
    // Create users table safely
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'admin',
        phone TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    const passwordHash = await bcrypt.hash("password123", 10);

    await pool.query(
      `
      INSERT INTO users (name, email, password_hash, role, phone)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO NOTHING;
      `,
      [
        "Admin User",
        "admin@tuition.com",
        passwordHash,
        "admin",
        "9999999999",
      ]
    );

    console.log("Database seeded successfully");
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err);
    process.exit(1);
  }
}

seed();