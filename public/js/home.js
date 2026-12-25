showStats();
if ($("available")) api("/available").then((list) => {
  $("available").innerHTML = list.map((d) => `<div class="card"><h3>${esc(d.food)}</h3>${d.quantity} servings<br>${esc(d.location)}<br>Pickup by ${new Date(d.deadline).toLocaleTimeString()}</div>`).join("")
    || "<p>No food is waiting right now.</p>";
});
