async function load() {
  const list = await api("/donations");
  $("list").innerHTML = list.map((d) =>
    card(d, d.status === "Available" ? button("cancel", d.id, "Cancel") : "")).join("") || "<p>No donations yet. Press Donate food to add your first one.</p>";
}
const openForm = (e) => { e?.preventDefault(); $("err").textContent = ""; $("modal").showModal(); };
document.querySelectorAll(".open-form").forEach((b) => (b.onclick = openForm));
$("close").onclick = () => $("modal").close();
$("create").onsubmit = async (e) => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  d.prepared = new Date(d.prepared).getTime();
  d.deadline = new Date(d.deadline).getTime();
  try { await api("/donations", d); } catch (err) { $("err").textContent = err.message; return; }
  e.target.reset();
  $("modal").close();
  say("Donation added.");
  load();
};
$("list").onclick = async (e) => {
  const { action, id } = e.target.dataset;
  if (action) await api(`/donations/${id}/${action}`, {}).finally(load);
};
guard("donor").then(async (me) => {
  if (!me) return;
  await load();
  if (location.search === "?new") openForm();
});
