const data = (form) => Object.fromEntries(new FormData(form));
if ($("login")) $("login").onsubmit = async (e) => {
  e.preventDefault();
  const { role } = await api("/login", data(e.target));
  location.href = `/${role}.html`;
};
if ($("register")) $("register").onsubmit = async (e) => {
  e.preventDefault();
  const { role } = await api("/register", data(e.target));
  location.href = `/${role}.html`;
};
