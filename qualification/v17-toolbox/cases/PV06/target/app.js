const body = document.querySelector("#refills tbody");
let filter = "all";

function draw() {
  body.textContent = "";
  for (const r of window.REFILLS) {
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
    document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("on", b === button));
    draw();
  });
}
draw();
