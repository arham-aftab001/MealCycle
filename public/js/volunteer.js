let donations = [];
const steps = { Available: ["accept", "Accept"], Accepted: ["collect", "Mark collected"], Collected: ["deliver", "Mark delivered"] };
function render() {
  const q = $("search").value.toLowerCase();
  $("list").innerHTML = donations.filter((d) => `${d.food} ${d.location}`.toLowerCase().includes(q))
    .map((d) => card(d, steps[d.status] ? button(steps[d.status][0], d.id, steps[d.status][1]) : "")).join("") || empty;
}
async function load() {
  donations = await api("/donations");
  render();
}
$("search").oninput = render;
$("list").onclick = async (e) => {
  const { action, id } = e.target.dataset;
  if (action) await api(`/donations/${id}/${action}`, {}).finally(load);
};
guard("volunteer").then((me) => me?.verified && load());
