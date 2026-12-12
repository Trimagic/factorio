"use strict";

(() => {
  const { phases, goods, nodes, rails, belts, powerLines, signals, stations, furnace, outputs } = metallurgyPlan;
  const $ = id => document.getElementById(id);
  const canvas = $("metal-canvas");
  const ctx = canvas.getContext("2d");
  const width = 1180;
  const height = 700;
  const format = new Intl.NumberFormat("ru", { maximumFractionDigits: 2 });
  let phase = 1;
  let activeGood = "";
  let selected = "ironIn";

  function drawLine(points, color, size, dash = []) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineJoin = "round";
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function arrow(x, y, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-5, 5);
    ctx.lineTo(-5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function lineArrow(points, segment, color, fraction = .5) {
    const [x, y] = points[segment];
    const [toX, toY] = points[segment + 1];
    arrow(x + (toX - x) * fraction, y + (toY - y) * fraction, Math.atan2(toY - y, toX - x), color);
  }

  function drawTerrain() {
    ctx.fillStyle = "#2a2722";
    ctx.fillRect(0, 0, width, height);
    for (let x = 0; x < width; x += 24) drawLine([[x, 0], [x, height]], "#37342d", 1);
    for (let y = 0; y < height; y += 24) drawLine([[0, y], [width, y]], "#37342d", 1);
    const water = [[0, 170], [78, 198], [103, 289], [82, 401], [94, 478], [142, 569], [115, 700], [0, 700]];
    ctx.beginPath();
    water.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = "#223e42";
    ctx.fill();
    drawLine(water.slice(0, -1), "#57534a", 5);
    ctx.font = "700 12px monospace";
    ctx.fillStyle = "#b2aca0";
    ctx.fillText("ОЗЕРО", 18, 464);
    ctx.fillText("К УЗЛУ 1", 15, 98);
    ctx.fillText("МАГИСТРАЛЬ", 673, 36);
    ctx.fillText("К СЕТИ →", 1075, 76);
    ctx.fillText("СЕВЕР ↑", 1058, 663);
    ctx.fillText("ПЛАН ПЛОЩАДКИ", 28, 664);
  }

  function drawFoundations() {
    for (const [step, x, y, length, label, side] of stations) {
      ctx.globalAlpha = phase >= step ? 1 : .25;
      ctx.fillStyle = "#8c693f";
      ctx.fillRect(x, y + (side > 0 ? 6 : -14), length, 8);
      ctx.fillStyle = "#f4d5a5";
      ctx.font = "700 10px monospace";
      ctx.fillText(label, x + length + 4, y + (side > 0 ? 15 : -7));
    }

    for (const [id, node] of Object.entries(nodes)) {
      if (!["iron", "copper", "steel", "bricks", "reserve"].includes(id)) continue;
      ctx.globalAlpha = phase >= node.phase && matches(node) ? .85 : .2;
      const { x, y } = node;
      ctx.fillStyle = "#454139";
      ctx.fillRect(x - 100, y - 45, 196, 89);
      ctx.strokeStyle = "#80796a";
      ctx.setLineDash(id === "reserve" ? [5, 5] : []);
      ctx.strokeRect(x - 100, y - 45, 196, 89);
      ctx.setLineDash([]);
      ctx.fillStyle = "#83836b";
      for (let left = x - 88; left < x + 80; left += 23) {
        ctx.fillRect(left, y - 41, 15, 11);
        ctx.fillRect(left, y + 29, 15, 11);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawMap() {
    drawTerrain();
    drawFoundations();
    for (const rail of rails) {
      const highlight = activeGood && rail.cargo === activeGood;
      ctx.globalAlpha = (phase < rail.phase ? .24 : 1) * (activeGood && !highlight ? .5 : 1);
      drawLine(rail.points, "#1a1815", 11);
      drawLine(rail.points, highlight ? goods[rail.cargo].color : "#a2a19a", 7);
      drawLine(rail.points, "#353432", 3);
    }
    ctx.globalAlpha = activeGood ? .6 : 1;
    lineArrow(rails[0].points, 2, "#e0e0cb", .32);
    arrow(616, 71, Math.PI, "#e0e0cb");
    rails.slice(2).forEach(rail => {
      ctx.globalAlpha = (phase < rail.phase ? .25 : 1) * (activeGood && activeGood !== rail.cargo ? .5 : 1);
      lineArrow(rail.points, rail.arrow, "#e0e0cb");
    });
    for (const [step, x, y, type, label] of signals) {
      ctx.globalAlpha = phase >= step ? 1 : .25;
      ctx.fillStyle = type === "chain" ? "#8be5ff" : "#aedb8b";
      ctx.beginPath();
      if (type === "chain") {
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x + 5, y);
        ctx.lineTo(x, y + 5);
        ctx.lineTo(x - 5, y);
        ctx.closePath();
      } else {
        ctx.arc(x, y, 4.5, 0, 2 * Math.PI);
      }
      ctx.fill();
      if (label) {
        ctx.font = "700 12px monospace";
        ctx.fillText(label, x + 7, y + 14);
      }
    }
    for (const [step, points] of powerLines) {
      ctx.globalAlpha = phase < step ? .16 : activeGood ? .35 : .8;
      drawLine(points, "#e5cb72", 2, [3, 5]);
    }
    for (const [step, cargo, positions] of belts) {
      ctx.globalAlpha = (phase < step ? .21 : .95) * (activeGood && activeGood !== cargo ? .23 : 1);
      const color = goods[cargo].color;
      drawLine(positions, "#211f1c", 8);
      drawLine(positions, color, activeGood === cargo ? 5 : 3.5);
      lineArrow(positions, positions.length - 2, color, .78);
    }
    ctx.globalAlpha = 1;
  }

  function icon(id) {
    const picture = document.createElement("img");
    picture.className = "metal-icon";
    picture.src = "https://wiki.factorio.com/images/" + goods[id].icon;
    picture.alt = "";
    picture.referrerPolicy = "no-referrer";
    picture.addEventListener("error", () => { picture.hidden = true; });
    return picture;
  }

  function matches(node) {
    return !activeGood || node.receives?.includes(activeGood) || node.ships?.includes(activeGood);
  }

  function goodButton(id, title) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "metal-good";
    if (id) {
      button.style.setProperty("--goods-color", goods[id].color);
      button.append(icon(id));
    }
    button.append(title);
    button.addEventListener("click", () => {
      activeGood = activeGood === id ? "" : id;
      render();
    });
    return button;
  }

  const goodsButtons = new Map([
    ["", goodButton("", "Все потоки")],
    ...Object.entries(goods).map(([id, value]) => [id, goodButton(id, value.title)])
  ]);
  $("metal-goods").append(...goodsButtons.values());

  const phaseButtons = phases.map(({ title }, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "phase-button";
    button.textContent = title;
    button.addEventListener("click", () => {
      phase = index + 1;
      if (nodes[selected].phase > phase) selected = "ironIn";
      render();
    });
    return button;
  });
  $("metal-phases").append(...phaseButtons);

  const nodeButtons = Object.fromEntries(Object.entries(nodes).map(([id, node]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "metal-node";
    button.style.left = node.x / width * 100 + "%";
    button.style.top = node.y / height * 100 + "%";
    const good = goods[node.ships?.[0] || node.receives?.[0]];
    button.style.setProperty("--node-color", good?.color || "#c1bdb4");
    const tag = document.createElement("small");
    tag.textContent = node.tag;
    const title = document.createElement("strong");
    title.textContent = node.title;
    button.append(tag, title);
    button.setAttribute("aria-controls", "metal-node-title");
    button.addEventListener("click", () => {
      selected = id;
      render();
    });
    return [id, button];
  }));
  $("metal-nodes").append(...Object.values(nodeButtons));

  function render() {
    drawMap();
    phaseButtons.forEach((button, index) => button.setAttribute("aria-pressed", String(phase === index + 1)));
    $("metal-phase-note").textContent = phases[phase - 1].note;
    for (const [id, button] of goodsButtons) button.setAttribute("aria-pressed", String(activeGood === id));
    for (const [id, button] of Object.entries(nodeButtons)) {
      button.setAttribute("aria-pressed", String(selected === id));
      button.classList.toggle("future", phase < nodes[id].phase);
      button.classList.toggle("dim", !matches(nodes[id]));
    }
    const node = nodes[selected];
    $("metal-node-title").textContent = node.title;
    $("metal-node-tag").textContent = node.tag + (node.phase > phase ? " · БУДУЩИЙ ЭТАП" : "");
    $("metal-node-details").replaceChildren(...node.details.map(text => {
      const line = document.createElement("li");
      line.textContent = text;
      return line;
    }));
    $("metal-node-flows").replaceChildren();
    for (const [title, list] of [["Приходит", node.receives], ["Уходит", node.ships]]) {
      if (!list?.length) continue;
      const line = document.createElement("p");
      line.className = "metal-node-line";
      line.append(title, ...list.map(id => {
        const button = goodButton(id, goods[id].title);
        button.setAttribute("aria-pressed", String(activeGood === id));
        return button;
      }));
      $("metal-node-flows").append(line);
    }
  }

  const rows = new Map(outputs.map(output => {
    const row = $("metal-calc-rows").insertRow();
    const heading = document.createElement("th");
    heading.scope = "row";
    const name = document.createElement("span");
    name.append(icon(output.id), goods[output.id].title);
    heading.append(name);
    row.append(heading);
    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.step = "any";
    input.value = output.target;
    input.setAttribute("aria-label", goods[output.id].title + " в минуту");
    row.insertCell().append(input);
    return [output.id, { input, machines: row.insertCell(), material: row.insertCell(), lanes: row.insertCell() }];
  }));

  function calculate() {
    const demand = Object.fromEntries([...rows].map(([id, row]) => [id, Math.max(0, row.input.valueAsNumber || 0)]));
    const ironForSteel = demand["steel-plate"] * outputs.find(output => output.id === "steel-plate").ratio;
    let total = 0;
    const raw = {};
    for (const { id, seconds, input, ratio } of outputs) {
      const target = demand[id] + (id === "iron-plate" ? ironForSteel : 0);
      const machines = Math.ceil(target * seconds / (60 * furnace.speed));
      const material = target * ratio;
      raw[input] = material;
      total += machines;
      const row = rows.get(id);
      row.machines.textContent = format.format(machines);
      row.material.textContent = format.format(material) + " · " + goods[input].title.toLowerCase();
      row.lanes.textContent = format.format(Math.ceil(material / 900)) + " → " + format.format(Math.ceil(target / 900));
    }
    $("metal-capacity").textContent = "Всего " + format.format(total) + " электропечей. На сталь уходит " + format.format(ironForSteel) +
      " железных плит/мин. Мощность печей под нагрузкой до " + format.format(total * furnace.kw / 1000) + " МВт.";
    const estimates = [["01", "iron-ore"], ["02", "copper-ore"], ["04", "stone"]].map(([id, good]) => {
      const service = fleetPlan.find(line => line.id === id);
      const capacity = service.payload / service.minutes;
      const trains = Math.ceil(raw[good] / capacity);
      const entry = document.createElement("p");
      const title = document.createElement("strong");
      title.textContent = "Л" + id + " · " + goods[good].title;
      entry.classList.toggle("metal-warning", trains > 1);
      entry.append(title, "Составов по расчёту — " + format.format(trains) + ". Один поезд — до " + format.format(capacity) + " шт./мин при обороте " + service.minutes + " мин.");
      return entry;
    });
    $("metal-trains").replaceChildren(...estimates);
  }

  $("metal-calc-rows").addEventListener("input", calculate);
  $("metal-calc-first").addEventListener("click", () => {
    for (const [id, row] of rows) row.input.value = metallurgyPlan.firstRouteTarget[id] ?? 0;
    calculate();
  });
  $("metal-calc-all").addEventListener("click", () => {
    for (const { id, target } of outputs) rows.get(id).input.value = target;
    calculate();
  });

  const { installation } = metallurgyPlan;
  for (const [id, entries] of [
    ["metal-signal-details", installation.signals],
    ["metal-station-details", installation.station],
    ["metal-furnace-details", installation.furnace],
    ["metal-extension-details", installation.expansion]
  ]) {
    const cards = entries.map(([title, description]) => {
      const card = document.createElement("section");
      const heading = document.createElement("h4");
      const paragraph = document.createElement("p");
      heading.textContent = title;
      paragraph.textContent = description;
      card.append(heading, paragraph);
      return card;
    });
    $(id).append(...cards);
  }
  for (const [label, kind] of installation.furnaceRows) {
    const row = document.createElement("div");
    row.className = "metal-furnace-row " + kind;
    row.textContent = label;
    $("metal-furnace-section").append(row);
  }
  for (const [id, ...labels] of installation.stops) {
    const row = $("metal-stops").insertRow();
    const line = document.createElement("th");
    line.scope = "row";
    line.textContent = id;
    row.append(line);
    for (const label of labels) row.insertCell().textContent = label;
  }

  render();
  calculate();
})();
