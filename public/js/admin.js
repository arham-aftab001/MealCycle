async function load() {
  const [users, list] = await Promise.all([api("/users"), api("/donations"), showStats()]);
  $("users").innerHTML = users.map((u) => `<div class="card"><b>${esc(u.name)}</b><br>${esc(u.email)}<br>${u.role}<br>
    ${button("verify", u.id, u.verified ? "Verification hatayein" : "Verify karein")}</div>`).join("") || empty;
  $("list").innerHTML = list.map((d) => card(d)).join("") || empty;
}
$("users").onclick = async (e) => {
  if (!e.target.dataset.id) return;
  await api(`/users/${e.target.dataset.id}/verify`, {});
  load();
};
guard("admin").then((me) => me && load());
guard("admin").then(async (me) => {
  if (!me) return;
  const rows = await api("/messages");
  $("messages").innerHTML = rows.map((m) =>
    `<div class="card"><b>${esc(m.name)}</b><br>${esc(m.email)}<p>${esc(m.message)}</p></div>`).join("") || empty;
});
