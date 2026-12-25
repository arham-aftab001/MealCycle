const router = require("express").Router();
const bcrypt = require("bcryptjs");
const db = require("./db");

const HOUR = 3600000;
const fail = (res, code, error) => res.status(code).json({ error });
const text = (v) => String(v || "").trim();

// Login + role check (database se, taake admin ka change foran lagu ho)
const auth = (...roles) => (req, res, next) => {
  const user = db.prepare("SELECT id,name,role,verified FROM users WHERE id=?").get(req.session.userId || 0);
  if (!user) return fail(res, 401, "Pehle login karein");
  if (roles.length && !roles.includes(user.role)) return fail(res, 403, "Access denied");
  if (roles.length && !user.verified) return fail(res, 403, "Admin verification pending hai");
  req.user = user;
  next();
};

router.post("/register", (req, res) => {
  const { role, password } = req.body;
  const name = text(req.body.name), email = text(req.body.email).toLowerCase();
  if (!name || !email.includes("@") || String(password || "").length < 8)
    return fail(res, 400, "Name, sahi email aur 8+ character password dein");
  if (!["donor", "volunteer"].includes(role)) return fail(res, 400, "Role ghalat hai");
  if (db.prepare("SELECT 1 FROM users WHERE email=?").get(email)) return fail(res, 409, "Email pehle se registered hai");
  // Volunteers start verified so the dashboard opens at once; admin can revoke
  const { lastInsertRowid } = db.prepare("INSERT INTO users(name,email,password,role,verified) VALUES(?,?,?,?,1)")
    .run(name, email, bcrypt.hashSync(password, 10), role);
  req.session.regenerate(() => {
    req.session.userId = Number(lastInsertRowid);
    res.status(201).json({ role });
  });
});

router.post("/login", (req, res, next) => {
  const user = db.prepare("SELECT * FROM users WHERE email=?").get(text(req.body.email).toLowerCase());
  if (!user || !bcrypt.compareSync(String(req.body.password || ""), user.password))
    return fail(res, 401, "Email ya password ghalat hai");
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = user.id;
    if (req.body.remember) req.session.cookie.maxAge = 30 * 24 * HOUR;
    res.json({ role: user.role });
  });
});
router.post("/logout", (req, res) => req.session.destroy(() => res.json({ ok: true })));
router.get("/me", auth(), (req, res) => res.json(req.user));

router.get("/available", (req, res) => res.json(db.prepare(
  "SELECT food,quantity,location,deadline FROM donations WHERE status='Available' AND deadline>? ORDER BY deadline LIMIT 6").all(Date.now())));

router.get("/stats", (req, res) => res.json(db.prepare(`SELECT COUNT(*) total,
  COALESCE(SUM(CASE WHEN status='Delivered' THEN quantity END),0) meals,
  COUNT(CASE WHEN status IN ('Collected','Delivered') THEN 1 END) pickups,
  (SELECT COUNT(*) FROM users WHERE role<>'admin') users FROM donations`).get()));

const SELECT = `SELECT d.*, u.name donor, v.name volunteer, r.name receiver FROM donations d
  JOIN users u ON u.id=d.donor_id LEFT JOIN users v ON v.id=d.volunteer_id
  LEFT JOIN users r ON r.id=d.receiver_id`;

router.get("/donations", auth("donor", "volunteer", "admin"), (req, res) => {
  const { id, role } = req.user;
  const where = {
    donor: ["d.donor_id=?", id],
    volunteer: ["(d.volunteer_id=? OR (d.status='Available' AND d.deadline>?))", id, Date.now()],
    
    admin: ["1=1"]
  }[role];
  const [sql, ...params] = where;
  const rows = db.prepare(`${SELECT} WHERE ${sql} ORDER BY d.id DESC`).all(...params);
  // Contact number sirf donor, assigned volunteer aur admin ko
  rows.forEach((d) => {
    if ((role === "volunteer" && d.volunteer_id !== id)) delete d.contact;
  });
  res.json(rows);
});

router.post("/donations", auth("donor"), (req, res) => {
  const b = req.body;
  const food = text(b.food), location = text(b.location), contact = text(b.contact);
  const quantity = Number(b.quantity), prepared = Number(b.prepared), deadline = Number(b.deadline);
  if (!food || !location || !/^(\+92|0)\d{10}$/.test(contact) || !Number.isInteger(quantity) || quantity < 1)
    return fail(res, 400, "Tamam fields sahi bharein (phone: 03001234567)");
  if (!b.safe) return fail(res, 400, "Food safety confirm karein");
  // Demo rule: khana banne ke 2 ghante ke andar pickup
  if (!(prepared <= Date.now() && deadline > Date.now() && deadline <= prepared + 2 * HOUR))
    return fail(res, 400, "Time check karein: deadline future mein aur banne ke 2 ghante ke andar ho");
  db.prepare("INSERT INTO donations(donor_id,food,quantity,location,contact,prepared,deadline) VALUES(?,?,?,?,?,?,?)")
    .run(req.user.id, food, quantity, location, contact, prepared, deadline);
  res.status(201).json({ ok: true });
});

// Har action ek conditional UPDATE hai, is liye double accept nahi ho sakta
function change(res, sql, ...params) {
  if (!db.prepare(sql).run(...params).changes)
    return fail(res, 409, "Ye action ab possible nahi (expired ya status badal chuka)");
  res.json({ ok: true });
}
router.post("/donations/:id/accept", auth("volunteer"), (req, res) => change(res,
  "UPDATE donations SET status='Accepted', volunteer_id=? WHERE id=? AND status='Available' AND deadline>?",
  req.user.id, req.params.id, Date.now()));

router.post("/donations/:id/collect", auth("volunteer"), (req, res) => change(res,
  "UPDATE donations SET status='Collected' WHERE id=? AND volunteer_id=? AND status='Accepted' AND deadline>?",
  req.params.id, req.user.id, Date.now()));

router.post("/donations/:id/deliver", auth("volunteer"), (req, res) => change(res,
  "UPDATE donations SET status='Delivered' WHERE id=? AND volunteer_id=? AND status='Collected' AND prepared+?>?",
  req.params.id, req.user.id, 4 * HOUR, Date.now()));

router.post("/donations/:id/cancel", auth("donor"), (req, res) => change(res,
  "UPDATE donations SET status='Cancelled' WHERE id=? AND donor_id=? AND status='Available'",
  req.params.id, req.user.id));

router.get("/users", auth("admin"), (req, res) =>
  res.json(db.prepare("SELECT id,name,email,role,verified FROM users WHERE role<>'admin'").all()));
router.post("/users/:id/verify", auth("admin"), (req, res) => change(res,
  "UPDATE users SET verified=1-verified WHERE id=? AND role<>'admin'", req.params.id));

router.get("/report.csv", auth("admin"), (req, res) => {
  const cols = ["id", "donor", "food", "quantity", "location", "status", "volunteer"];
  // Excel formula injection se bachao
  const cell = (v) => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = db.prepare(SELECT).all().map((d) => cols.map((c) => cell(d[c])).join(","));
  res.attachment("report.csv").send([cols.join(","), ...rows].join("\n"));
});
module.exports = router;

db.exec("CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, name TEXT, email TEXT, message TEXT, created INTEGER)");
router.post("/contact", (req, res) => {
  const name = text(req.body.name), email = text(req.body.email), message = text(req.body.message);
  if (!name || !email.includes("@") || !message || message.length > 2000 || name.length > 100 || email.length > 200)
    return fail(res, 400, "Please fill in all fields correctly");
  db.prepare("INSERT INTO messages(name,email,message,created) VALUES(?,?,?,?)").run(name, email, message, Date.now());
  res.status(201).json({ ok: true });
});
router.get("/messages", auth("admin"), (req, res) => res.json(db.prepare("SELECT * FROM messages ORDER BY id DESC").all()));
