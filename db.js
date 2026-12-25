const { DatabaseSync } = require("node:sqlite");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const dir = path.join(__dirname, "database");
fs.mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(path.join(dir, "meadcycle.db"));

db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL, role TEXT NOT NULL, verified INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS donations(
  id INTEGER PRIMARY KEY, donor_id INTEGER NOT NULL REFERENCES users(id),
  food TEXT, quantity INTEGER, location TEXT, contact TEXT,
  prepared INTEGER, deadline INTEGER, status TEXT DEFAULT 'Available',
  volunteer_id INTEGER REFERENCES users(id), receiver_id INTEGER REFERENCES users(id));
`);

if (!db.prepare("SELECT 1 FROM users WHERE role='admin'").get()) {
  const password = crypto.randomBytes(6).toString("hex");
  db.prepare("INSERT INTO users(name,email,password,role,verified) VALUES(?,?,?,?,1)")
    .run("Admin", "admin@meadcycle.local", bcrypt.hashSync(password, 10), "admin");
  console.log(`\nADMIN LOGIN (note kar lein, dobara nahi dikhega)\nadmin@meadcycle.local / ${password}\n`);
}
module.exports = db;
