const tide = document.querySelector("#tide");
tide.addEventListener("input", () => {
  const h = Number(tide.value);
  document.querySelector("#hand").setAttribute("transform", `rotate(${(h / 12.4167) * 360})`);
  document.querySelector("#tide-says").textContent = h === 0 ? "High water" : h < 6 ? "Falling" : h === 6 ? "Low water, near enough" : "Rising";
});
