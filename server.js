const express = require("express");
const session = require("express-session");
const crypto = require("node:crypto");
const path = require("node:path");

const app = express();
app.use(express.json());
app.use(session({
  secret: crypto.randomBytes(32).toString("hex"),
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "strict" }
}));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", require("./routes"));
app.use((req, res) => res.status(404).sendFile(path.join(__dirname, "public", "404.html")));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: "Server error" });
});
app.listen(3000, "127.0.0.1", () => console.log("MeadCycle: http://localhost:3000"));
