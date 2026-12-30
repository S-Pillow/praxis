const ORDER = { overdue: 0, ready: 1, waiting: 2 };
const LIST = [...window.REFILLS].sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.due.localeCompare(b.due));
const body = document.querySelector("#refills tbody");
let filter = "all";

function draw() {
  body.textContent = "";
  for (const r of LIST) {
    if (filter !== "all" && r.status !== filter) continue;
    const row = document.createElement("tr");
    row.dataset.id = r.id;
    for (const value of [r.id, r.patient, r.medicine, r.due]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    const state = document.createElement("td");
    state.className = "dot " + r.status;
    state.textContent = r.status[0].toUpperCase() + r.status.slice(1);
    row.className = r.status;
    row.append(state);
    const note = document.createElement("td");
    note.textContent = r.note;
    row.append(note);
    body.append(row);
  }
}

for (const button of document.querySelectorAll("[data-filter]")) {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", b === button));
    draw();
  });
}
draw();
