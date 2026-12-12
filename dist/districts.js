"use strict";

{
  const order = ["ore", "iron2", "copper", "bulk", "oilfield", "uranium", "steam", "metal", "oil", "circuits", "mechanics",
    "robots", "build", "science", "fuel", "military", "arsenal", "fuelcells", "power", "launch", "robocargo"];
  const phaseNames = ["Действует", "Этап 1", "Этап 2", "Этап 3"];
  const number = new Intl.NumberFormat("ru");
  const esc = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ids = [...order.filter(id => factoryPlan[id]), ...Object.keys(factoryPlan).filter(id => !order.includes(id))];
  const famColor = id => factoryResources[factoryPlan[id].family]?.color ?? "#ffbf66";
  const title = id => factoryPlan[id]?.title ?? id;
  const link = id => '<a href="#d-' + esc(id) + '">' + esc(title(id)) + "</a>";
  const trains = service => fleetCount(service);

  const flowsIn = id => factoryFlows.filter(f => f[1] === id);
  const flowsOut = id => factoryFlows.filter(f => f[0] === id);
  const linesIn = id => fleetPlan.filter(s => s.to === id);
  const linesOut = id => fleetPlan.filter(s => s.from === id);

  function chips(flows, side) {
    if (!flows.length) return '<span class="dist-none">только электричество</span>';
    flows = flows.filter((f, i) => flows.findIndex(g => g[3] === f[3]) === i);
    return '<div class="dist-chips">' + flows.map(f => '<span class="dist-chip ' + side + '">' + esc(f[3]) + "</span>").join("") + "</div>";
  }

  function trainRow(s, otherId, arrow) {
    const n = trains(s);
    const count = s.onDemand ? "по запросу" : n + " " + (n === 1 ? "поезд" : n < 5 ? "поезда" : "поездов");
    return '<div class="dist-train"><b>Л' + esc(s.id) + "</b><span>" + esc(s.cargo) + " " + arrow + " " + link(otherId) +
      '</span><span class="num">' + number.format(s.rate) + "/мин · " + count + "</span></div>";
  }

  const summary = document.getElementById("dist-summary");
  summary.innerHTML = ids.map(id => {
    const d = factoryPlan[id];
    const lines = [...linesIn(id), ...linesOut(id)].map(s => "Л" + s.id);
    return '<tr data-phase="' + d.phase + '" style="--fam:' + famColor(id) + '"><td>' + link(id) + "<small>" + esc(d.kind) + "</small></td>" +
      '<td class="num">' + esc(phaseNames[d.phase] ?? d.phase) + "</td><td>" + chips(flowsIn(id), "in") + "</td><td>" + chips(flowsOut(id), "out") +
      '</td><td class="num">' + esc([...new Set(lines)].join(", ") || "—") + "</td></tr>";
  }).join("");

  const cards = document.getElementById("dist-cards");
  cards.innerHTML = ids.map(id => {
    const d = factoryPlan[id];
    const inLines = linesIn(id), outLines = linesOut(id);
    const list = items => "<ul>" + items.map(t => "<li>" + esc(t) + "</li>").join("") + "</ul>";
    const fromList = flowsIn(id).map(f => "<li>" + link(f[0]) + " → " + esc(f[3]) + "</li>").join("");
    const toList = flowsOut(id).map(f => "<li>" + esc(f[3]) + " → " + link(f[1]) + "</li>").join("");
    return '<article class="dist-card" id="d-' + esc(id) + '" data-phase="' + d.phase + '" style="--fam:' + famColor(id) + '">' +
      '<div class="dist-card-head"><div><p class="kind">' + esc(d.kind) + "</p><h2>" + esc(d.title) + '</h2><p class="short">' + esc(d.short) +
      '</p></div><span class="dist-phase">' + esc(phaseNames[d.phase] ?? d.phase) + "</span></div>" +
      '<div class="dist-io"><div><h3 class="in">ПРИНИМАЕТ</h3>' + list(d.incoming) + (fromList ? '<ul class="dist-links">' + fromList + "</ul>" : "") + "</div>" +
      '<div><h3 class="out">ОТДАЁТ</h3>' + list(d.outgoing) + (toList ? '<ul class="dist-links">' + toList + "</ul>" : "") + "</div></div>" +
      (inLines.length || outLines.length ? '<div class="dist-trains"><h3>ПОЕЗДА</h3>' +
        inLines.map(s => trainRow(s, s.from, "← из")).join("") + outLines.map(s => trainRow(s, s.to, "→ в")).join("") + "</div>" : "") +
      '<details class="dist-more"><summary>Что строить и как проверить</summary>' + list(d.equipment) + "<p>" + esc(d.checkpoint) + "</p></details>" +
      (id === "metal" ? '<p><a class="district-detail-link" href="metallurgy.html">Открыть карту металлургии →</a></p>' : "") +
      "</article>";
  }).join("");

  const phaseBox = document.getElementById("dist-phases");
  const filters = [["Все", null], ...phaseNames.map((n, i) => [n, i])].filter(([, p]) => p === null || ids.some(id => factoryPlan[id].phase === p));
  phaseBox.innerHTML = filters.map(([n, p], i) => '<button type="button" class="phase-button" data-p="' + (p ?? "") + '" aria-pressed="' + (i === 0) + '">' + esc(n) + "</button>").join("");
  phaseBox.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    for (const b of phaseBox.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === button));
    const p = button.dataset.p;
    for (const el of document.querySelectorAll("[data-phase]")) el.classList.toggle("hidden", p !== "" && el.dataset.phase !== p);
  });
}
