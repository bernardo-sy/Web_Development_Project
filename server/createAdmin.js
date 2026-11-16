import readline from "readline/promises";
import bcrypt from "bcrypt";
import pool from "./db.js";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const email = (await rl.question("Admin email: ")).trim().toLowerCase();
const password = await rl.question("Password (8+ characters): ");
const pin = await rl.question("6-digit PIN: ");
rl.close();

if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || !/^\d{6}$/.test(pin)) {
  console.error("Invalid input. Check the email, password length, and 6-digit PIN.");
  process.exit(1);
}

try {
  await pool.query(
    "INSERT INTO admins (email, password_hash, pin_hash) VALUES (?, ?, ?)",
    [email, await bcrypt.hash(password, 12), await bcrypt.hash(pin, 12)]
  );
  console.log(`Admin created: ${email}`);
} catch (err) {
  console.error(err.code === "ER_DUP_ENTRY" ? "That admin email already exists." : err);
}
await pool.end();