$("contact").onsubmit = async (e) => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  await api("/contact", { ...d, name: `${d.first} ${d.last}`.trim() });
  e.target.reset();
  say("Message sent.");
};
