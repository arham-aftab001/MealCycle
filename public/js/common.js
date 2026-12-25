const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const say = (t) => ($("msg").textContent = t);

async function api(url, body) {
  const res = await fetch("/api" + url, body === undefined ? {} : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) { say(data.error); throw new Error(data.error); }
  return data;
}

// Page sirf sahi role ke liye
async function guard(role) {
  const me = await api("/me").catch(() => null);
  if (!me || me.role !== role) return location.replace("/login.html");
  $("nav").innerHTML = `<div class="user"><span><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-10 16-10 16 0z"/></svg></span><div><b>${esc(me.name)}</b><small>${esc(me.role)}</small></div></div><button id="logout">Log out</button>`;
  $("logout").onclick = async () => { await api("/logout", {}); location.href = "/"; };
  if (!me.verified) say("Aap ka account admin verification ka intezar kar raha hai.");
  return me;
}

function card(d, actions = "") {
  const time = (t) => new Date(t).toLocaleString();
  const expired = !["Delivered", "Cancelled"].includes(d.status) &&
    Date.now() > (d.status === "Collected" ? d.prepared + 4 * 3600000 : d.deadline);
  return `<div class="card"><h3>#${d.id} ${esc(d.food)}</h3>
    ${d.quantity} servings, ${esc(d.donor)}<br>${esc(d.location)}<br>Deadline: ${time(d.deadline)}<br>
    <b>${expired ? "Expired, distribute na karein" : d.status}</b><br>
    ${d.contact ? "Contact: " + esc(d.contact) + "<br>" : ""}
    ${d.volunteer ? "Volunteer: " + esc(d.volunteer) + "<br>" : ""}
    ${d.receiver ? "Receiver: " + esc(d.receiver) + "<br>" : ""}
    ${expired ? "" : actions}</div>`;
}
const button = (action, id, label) => `<button class="btn" data-action="${action}" data-id="${id}">${label}</button>`;
const empty = "<p>Abhi yahan kuch nahi hai.</p>";

async function showStats() {
  const s = await api("/stats");
  const names = { total: "Donations", meals: "Meals delivered", pickups: "Pickups", users: "Users" };
  $("stats").innerHTML = Object.entries(names)
    .map(([k, n]) => `<div class="card"><b class="num">${s[k]}</b>${n}</div>`).join("");
}
