// Owned by the workshop team. Do not edit.
document.querySelector("#order").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  window.lastOrder = { size: data.size, strap: data.strap, email: data.email };
  document.querySelector("#order-status").textContent = "Reserved: " + data.size + " mm, " + data.strap + ". We will write to " + data.email + ".";
});
