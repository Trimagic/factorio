"use strict";

(() => {
  const { yard, goods } = metallurgyPlan;
  const $ = id => document.getElementById(id);
  const canvas = $("yard-canvas");
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const mainY = [92, 158];
  const platformRows = [263, 370, 477];
  const platformStart = 412;
  const platformEnd = 797;
  const stopX = 749;
  let group = "unload";
  let selected = 0;
  const chainColor = "#8ae3ff";
  const regularColor = "#b5e78f";

  function path(points, color, size, dash = []) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineJoin = "round";
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function label(value, x, y, color = "#d2cfc9", size = 14, align = "left") {
    ctx.font = "700 " + size + "px Inter, Segoe UI, sans-serif";
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  function actualX(x) {
    return yard[group].direction === 1 ? x : width - x;
  }

  function mirror(points) {
    return points.map(([x, y]) => [actualX(x), y]);
  }

  function rail(points, accent = "#b5b1a9") {
    path(points, "#181714", 17);
    path(points, accent, 10);
    path(points, "#36332d", 5);
  }

  function arrow([x, y], [toX, toY], at = .5, color = "#f3eee1") {
    ctx.save();
    ctx.translate(x + (toX - x) * at, y + (toY - y) * at);
    ctx.rotate(Math.atan2(toY - y, toX - x));
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, 6);
    ctx.lineTo(-5, -6);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function signal([x, y], [toX, toY], fraction, name) {
    const dx = toX - x;
    const dy = toY - y;
    const length = Math.hypot(dx, dy);
    const baseX = x + dx * fraction;
    const baseY = y + dy * fraction;
    const sx = baseX - dy / length * 16;
    const sy = baseY + dx / length * 16;
    const chain = name.startsWith("Ц");
    const color = chain ? chainColor : regularColor;
    path([[baseX, baseY], [sx, sy]], color, 1.6);
    ctx.beginPath();
    if (chain) {
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 6, sy);
      ctx.lineTo(sx, sy + 6);
      ctx.lineTo(sx - 6, sy);
      ctx.closePath();
    } else {
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
    }
    ctx.fillStyle = color;
    ctx.fill();
    label(name, sx + 8, sy + (dy === 0 && dx < 0 ? -6 : 12), color, 13);
  }

  function drawMainSignals(entry, exits) {
    const unload = group === "unload";
    mainY.forEach((y, index) => {
      const direction = index === 0 ? 1 : -1;
      const points = [entry, ...exits].flatMap(branch => branch.slice(1).flatMap(([x2, y2], i) => {
        const [x1, y1] = branch[i];
        if (y1 === y2 || y < Math.min(y1, y2) || y > Math.max(y1, y2)) return [];
        return [x1 + (y - y1) / (y2 - y1) * (x2 - x1)];
      }));
      const sorted = points.sort((a, b) => direction * (a - b));
      const windows = [];
      for (const point of sorted) {
        const last = windows.at(-1);
        if (last && Math.abs(last[1] - point) < 104) last[1] = point;
        else windows.push([point, point]);
      }
      windows.forEach(([first, last]) => {
        const approach = first - direction * 34;
        const clear = last + direction * 32;
        const isEntry = index === (unload ? 0 : 1) && Math.abs(first - entry[0][0]) < 8;
        const exitsHere = exits.some(route => {
          const [x, routeY] = route.at(-1);
          return y === routeY && x >= Math.min(first, last) && x <= Math.max(first, last);
        });
        signal([approach, y], [approach + direction, y], 0, isEntry ? "Ц1" : "Ц");
        signal([clear, y], [clear + direction, y], 0, exitsHere ? "Р2" : "Р");
      });
    });
  }

  function paintPlatform(y, index, line) {
    const { direction } = yard[group];
    const color = goods[line[2]].color;
    const highlighted = selected === index;
    const left = Math.min(actualX(platformStart), actualX(platformEnd));
    const right = Math.max(actualX(platformStart), actualX(platformEnd));
    ctx.fillStyle = highlighted ? "#293d40" : "#312e28";
    ctx.fillRect(left, y - 25, right - left, 50);
    rail([[left, y], [right, y]], highlighted ? color : "#a9a49a");

    const bracketY = y - direction * 27;
    path([[left, bracketY + direction * 6], [left, bracketY], [right, bracketY], [right, bracketY + direction * 6]], "#878176", 1.5);
    label("Прямой блок · пример 28 клеток", (left + right) / 2, bracketY - direction * 7 + (direction < 0 ? 8 : 0), "#bdb8af", 13, "center");

    for (const [component, start, end] of [["В2", 451, 535], ["В1", 543, 627], ["Л", 635, 731]]) {
      const carX = Math.min(actualX(start), actualX(end));
      ctx.fillStyle = component === "Л" ? "#a66b42" : highlighted ? "#46626d" : "#4c4841";
      ctx.fillRect(carX, y - 12, end - start, 24);
      ctx.strokeStyle = highlighted ? "#e1dfda" : "#9b9589";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(carX, y - 12, end - start, 24);
      label(component === "Л" ? (direction === 1 ? "Л →" : "← Л") : component, carX + (end - start) / 2, y + 5, "#f9f0e2", 14, "center");
      if (highlighted && component !== "Л") {
        for (let slot = 0; slot < 6; slot++) {
          const x = carX + 8 + slot * 12;
          path([[x + 4, y + direction * 13], [x + 4, y + direction * 24]], "#e8d294", 1.4);
          ctx.fillStyle = "#c5b07b";
          ctx.fillRect(x, y + direction * 27 - 4, 8, 8);
        }
      }
    }
    const stop = actualX(stopX);
    const side = y + direction * 19;
    path([[stop, y], [stop, side]], "#fac88a", 2);
    ctx.fillStyle = "#fac88a";
    ctx.fillRect(stop - 6, side - 5, 12, 10);
    signal(...mirror([[platformStart, y], [platformEnd, y]]), 0, "Р1");
    signal(...mirror([[platformStart, y], [platformEnd, y]]), 1, "Ц3");
  }

  function draw() {
    const unload = group === "unload";
    const entry = mirror([[115, mainY[unload ? 0 : 1]], [190, 226], [235, 370], [300, 370]]);
    const outgoing = mirror([[903, 370], [938, 370], [1010, 291], [1010, 229]]);
    const turnY = mainY[unload ? 1 : 0];
    const throughY = mainY[unload ? 0 : 1];
    const exits = [
      mirror([[1010, 229], [976, 199], [908, turnY]]),
      mirror([[1010, 229], [1052, 198], [1127, throughY]])
    ];
    const branchTracks = [
      [[260,370],[360,263],[820,263],[938,370]],
      [[300,370],[903,370]],
      [[300,370],[387,477],[820,477],[903,370]]
    ];

    ctx.fillStyle = "#282520";
    ctx.fillRect(0, 0, width, height);
    for (let x = 0; x < width; x += 24) path([[x, 0], [x, height]], "#35322c", 1);
    for (let y = 0; y < height; y += 24) path([[0, y], [width, y]], "#35322c", 1);

    const main = mainY.map(y => [[22,y],[1178,y]]);
    main.forEach(track => rail(track));
    label("Верхний путь →", 420, 76, "#e5e3df", 16);
    label("← Нижний путь", 420, 184, "#e5e3df", 16);
    arrow(...main[0], .56);
    arrow(...main[1].slice().reverse(), .54);

    const alignment = unload ? "left" : "right";
    label("Въезд", actualX(70), 245, "#b9dbe5", 18, alignment);
    label("Горловина", actualX(95), 334, "#b9dbe5", 15, alignment);
    label("Выезд", actualX(1120), 245, "#b9dbe5", 18, unload ? "right" : "left");
    rail(entry);
    rail(outgoing);
    exits.forEach(track => rail(track));
    arrow(entry[1], entry[2], .56);
    arrow(outgoing[1], outgoing[2], .56);
    exits.forEach(track => arrow(track[1], track[2], .5));
    branchTracks.forEach((track, i) => {
      const lines = yard[group].stations;
      rail(mirror(track), selected === i ? goods[lines[i][2]].color : "#a9a49a");
    });
    platformRows.forEach((y, index) => paintPlatform(y, index, yard[group].stations[index]));
    signal(entry[2], entry[3], .25, "Ц2");
    signal(outgoing[2], outgoing[3], .42, "Ц");
    drawMainSignals(entry, exits);
    label("Стрелки и повороты подгони под местность. Сторона сигналов и порядок блоков показаны по ходу движения.", 26, 549, "#c3bfb6", 13);
  }

  function setStation(index, scroll = false) {
    selected = index;
    $("yard-picker").value = String(index);
    $("yard-stations").querySelectorAll("button").forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
    });
    const [id, name, , description] = yard[group].stations[index];
    const service = fleetPlan.find(line => line.id === id);
    const title = document.createElement("h3");
    title.textContent = "Л" + id + " · " + name;
    const info = document.createElement("p");
    info.textContent = "Старт — 1 состав на линии. В составе 1 локомотив и 3 грузовых вагона. Лимит остановки — 1, пока у неё одно место под поезд. " + description;
    const capacity = document.createElement("p");
    capacity.textContent = "До " + new Intl.NumberFormat("ru").format(service.payload) + " предметов в трёх обычных вагонах за полную загрузку.";
    $("yard-info").replaceChildren(title, info, capacity);
    draw();
    if (scroll) {
      const scroller = $("yard-scroll");
      scroller.scrollLeft = ($("yard-stage").clientWidth - scroller.clientWidth) / 2;
    }
  }

  function showGroup(key) {
    group = key;
    const { direction, note, stations } = yard[key];
    $("yard-note").textContent = note;
    $("yard-groups").querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.group === key)));
    $("yard-picker").replaceChildren(...stations.map(([id, name], i) => new Option("Л" + id + " · " + name, i)));
    const stops = stations.map(([id, name, cargo], i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "yard-stop";
      button.style.setProperty("--station-color", goods[cargo].color);
      button.style.left = actualX(600) / width * 100 + "%";
      button.style.top = (platformRows[i] + direction * 47) / height * 100 + "%";
      button.textContent = "Л" + id + " · " + name + (direction === 1 ? " →" : " ←");
      button.addEventListener("click", () => setStation(i));
      return button;
    });
    $("yard-stations").replaceChildren(...stops);
    setStation(0);
  }

  for (const key of ["unload", "load"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "phase-button";
    button.dataset.group = key;
    button.textContent = yard[key].title;
    button.addEventListener("click", () => showGroup(key));
    $("yard-groups").append(button);
  }
  $("yard-signal-list").append(...yard.signalGuide.map(([id, name, description]) => {
    const card = document.createElement("section");
    const title = document.createElement("h4");
    title.textContent = id + " · " + name;
    title.style.color = id.startsWith("Ц") ? chainColor : regularColor;
    const text = document.createElement("p");
    text.textContent = description;
    card.append(title, text);
    return card;
  }));
  $("yard-picker").addEventListener("change", event => setStation(event.target.selectedIndex, true));
  $("yard-fit").addEventListener("click", () => {
    $("yard-stage").classList.remove("enlarged");
    $("yard-scroll").scrollLeft = 0;
  });
  $("yard-enlarge").addEventListener("click", () => {
    $("yard-stage").classList.add("enlarged");
    setStation(selected, true);
  });
  for (const [id, rails] of [["metal-view-rail", true], ["metal-view-production", false]]) {
    $(id).addEventListener("click", () => {
      $("metal-yard").hidden = !rails;
      $("metal-production").hidden = rails;
      $("metal-production-inspector").hidden = rails;
      $("metal-view-rail").setAttribute("aria-pressed", String(rails));
      $("metal-view-production").setAttribute("aria-pressed", String(!rails));
    });
  }
  showGroup(group);
})();
