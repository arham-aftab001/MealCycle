let filter = "";
const applyFilter = () => document.querySelectorAll("#list .card").forEach((c) =>
  (c.hidden = !!filter && c.querySelector("b")?.textContent !== filter));
async function tracker() {
  const list = await api("/donations");
  $("tiles").innerHTML = ["Available", "Accepted", "Collected", "Delivered"].map((s) =>
    `<button class="tile${filter === s ? " on" : ""}" data-s="${s}"><strong>${list.filter((d) => d.status === s).length}</strong>${s}</button>`).join("");
}
$("tiles").onclick = (e) => {
  const tile = e.target.closest(".tile");
  if (!tile) return;
  filter = filter === tile.dataset.s ? "" : tile.dataset.s;
  tracker().then(applyFilter);
};
new MutationObserver(() => { applyFilter(); tracker(); }).observe($("list"), { childList: true });
// Live update every 5 seconds
setInterval(() => load(), 5000);
