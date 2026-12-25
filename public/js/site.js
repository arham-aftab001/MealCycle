$("menu").onclick = () => $("bar").classList.toggle("open");
fetch("/api/me").then((r) => (r.ok ? r.json() : null)).then((me) => {
  if (me) $("account").innerHTML = `<a class="btn light" href="/${me.role}.html">My dashboard</a>`;
});
