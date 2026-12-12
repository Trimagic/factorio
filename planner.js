"use strict";

(() => {
  const mapWidth = 1720;
  const mapHeight = 1190;
  const cardWidth = 186;
  const cardHeight = 91;
  const phases = [
    ["Вся сеть", "Сетка колец уже стоит", ["Двухпутка и кольцевые развязки покрывают базу: запад — ТЭС, нефть и плавка, север — НПЗ, восток — уголь, камень и железо.", "Новые районы ставь в пустые квадраты между кольцами, каждому — свой станционный карман у ближайшего кольца.", "Третий этап уходит на восток и юг: уран, АЭС и космопорт."]],
    ["1 · Энергия и плиты", "Что уже работает", ["ТЭС у станции «Электростанция» и уголь к ней: без электричества не работают буры и печи. Проверь мощность — на полный план ~105 МВт.", "Руда железа, меди и камня приходит на обработку у плавки. Пластины копи в буфере, пока не готовы цехи.", "Заправка углём уже есть на восточной линии: держи лимит поездов, чтобы очередь не вставала на магистраль."]],
    ["2 · Цехи и роботы", "Достраиваем по порядку", ["Микросхемы — сразу к югу от плавки, плиты лентой. Затем научный центр между верхним и средним рядом колец.", "Механика над плавкой, стройсклад у медной станции, дроны и каркасы у правой колонны колец.", "Оборона под микросхемами, ближе к южному кольцу."]],
    ["3 · Наука и энергия", "Подключи дальние районы", ["Добавь в научный центр линии фиолетовых и жёлтых пакетов.", "Уран и центрифуги — на юго-восток за кольцом, АЭС — у воды на востоке.", "Космопорт и робохаб — на юг, под нижним рядом колец."]]
  ];

  const junctions = {
    nw: [457,181],
    north: [900,343],
    upperEast: [1384,343],
    west: [457,484],
    core: [900,484],
    mid: [1256,484],
    east: [1384,484],
    sw: [457,618],
    bend: [900,736],
    south: [900,1008],
    se: [1256,1008],
    t405: [900,544],
    t490: [900,658],
    t662: [900,890],
    swEnd: [242,941],
    steam: [336,159],
    oil: [1158,343],
    oilfield: [786,484],
    copper: [994,544],
    metal: [645,736],
    iron: [1035,779],
    fuel: [1256,809],
    bulk: [1256,916],
    science: [1075,484],
    mechanics: [632,484],
    build: [1075,658],
    robots: [1256,632],
    circuits: [699,890],
    military: [538,890],
    arsenal: [443,890],
    iron2: [255,484],
    power: [1518,484],
    uranium: [1505,1008],
    fuelcells: [1256,1129],
    launch: [900,1135],
    robocargo: [726,1008]
  };
  const rings = ["nw","north","upperEast","west","core","mid","east","sw","bend","south","se"];
  // Edges end at a station or a ring junction. Straight lines follow the in-game grid of sectors.
  const corridors = [
    ["nw","west",1,[]],
    ["west","sw",1,[]],
    ["west","mechanics",1,[]],
    ["mechanics","oilfield",1,[]],
    ["oilfield","core",1,[]],
    ["core","science",1,[]],
    ["science","mid",1,[]],
    ["mid","east",1,[]],
    ["north","core",1,[]],
    ["core","t405",1,[]],
    ["t405","t490",1,[]],
    ["t490","bend",1,[]],
    ["bend","t662",1,[]],
    ["t662","south",1,[]],
    ["north","oil",1,[]],
    ["oil","upperEast",1,[]],
    ["upperEast","east",1,[]],
    ["mid","robots",1,[]],
    ["robots","fuel",1,[]],
    ["fuel","bulk",1,[]],
    ["bulk","se",1,[]],
    ["south","se",1,[]],
    ["sw","metal",1,[[457,736]]],
    ["metal","bend",1,[]],
    ["nw","steam",1,[[457,159]]],
    ["t405","copper",1,[]],
    ["bend","iron",1,[[1035,736]]],
    ["t490","build",2,[]],
    ["t662","circuits",1,[]],
    ["circuits","military",1,[]],
    ["military","arsenal",1,[]],
    ["arsenal","swEnd",1,[]],
    ["west","iron2",3,[]],
    ["east","power",3,[]],
    ["se","uranium",3,[]],
    ["se","fuelcells",3,[]],
    ["south","launch",3,[]],
    ["south","robocargo",3,[]]
  ].map(([from, to, phase, bends]) => ({ from, to, phase, points: [junctions[from], ...bends, junctions[to]] }));
  const stationLayout = {
    steam: { side: [0,-1], label: [336,134], align: "center" },
    oil: { side: [0,-1], label: [1158,285], align: "center" },
    oilfield: { side: [0,1], label: [786,528], align: "center" },
    metal: { side: [0,-1], label: [645,701], align: "center" },
    copper: { side: null, label: [1028,581], align: "center" },
    ore: { side: null, label: [1015,830], align: "right" },
    fuel: { side: [1,0], label: [1286,801], align: "left" },
    bulk: { side: [1,0], label: [1286,908], align: "left" }
  };
  const stationNames = {
    steam: "Электростанция",
    oil: "НПЗ Металл · Нефть · Уголь",
    oilfield: "Добыча Нефти 1",
    copper: "Медь Руда 1",
    metal: "Обработка железа · меди · камня",
    ore: "Железная руда 1",
    fuel: "Заправка топлива уголь",
    bulk: "Добыча уголь 1 · камень 1–2"
  };
  const landmarks = [
    [[1263,0],[1720,0],[1720,255],[1559,235],[1398,275],[1290,202]],
    [[1633,578],[1720,558],[1720,927],[1646,873],[1613,726]],
    [[0,1102],[148,1068],[336,1122],[403,1191],[0,1191]],
    [[1532,1115],[1720,1082],[1720,1191],[1492,1191]]
  ];
  const labels = [
    [1465,94,"ВОДА",22,"#7fb6e6"],
    [1646,753,"ВОДА",16,"#7fb6e6"],
    [54,1169,"ВОДА",16,"#7fb6e6"],
    [242,81,"СЕВЕРО-ЗАПАД · ЭНЕРГИЯ И НЕФТЬ",15],
    [1290,403,"ВОСТОК",15],
    [497,1156,"ЮГ · РЕЗЕРВ ПОД ЦЕХИ",15]
  ];
  const terrainLabels = ["Карта повторяет твою базу: сетка кольцевых развязок и двухпутные линии между ними. Сплошные рамки районов — уже построено, полупрозрачные — ещё нет.",
    "Новые районы стоят в пустых квадратах между кольцами. Каждой станции нужен свой карман рядом с ближайшим кольцом, а не остановка прямо на магистрали.",
    "Если места не хватает, двигай карточки района мышью: положение сохраняется в браузере. Кнопка «Сбросить карту» возвращает исходную раскладку."];
  const $ = id => document.getElementById(id);
  const canvas = $("map");
  const context = canvas.getContext("2d");
  const cards = new Map();
  const directions = { incoming: "#8be5ff", outgoing: "#ffc27d" };
  const railColors = { fleet: "#c6e89f", reserve: "#d0b1ee", return: "#a6a093" };
  const itemColor = "#e7c2ff";
  const fleetById = new Map(fleetPlan.map(service => [service.id, service]));
  const number = new Intl.NumberFormat("ru", { maximumFractionDigits: 2 });
  const plural = new Intl.PluralRules("ru");
  const positions = {};
  const view = { x: 0, y: 0, scale: 1 };
  const storageKey = "factorio-rail-plan-terrain-v6";
  const districts = Object.entries(factoryPlan);
  let phase = 0;
  let selected = "science";
  let mapMode = "fleet";
  let activeItem = "iron-plate";
  let selectedService = "";
  let drag;
  let suppressClick = false;
  let resizeFrame;
  let drawerOpener;

  function bounded({ x, y }) {
    return { x: Math.max(12, Math.min(mapWidth - cardWidth - 12, x)), y: Math.max(12, Math.min(mapHeight - cardHeight - 12, y)) };
  }

  function resetPositions() {
    for (const [id, { x, y }] of districts) positions[id] = { x, y };
  }

  function restore() {
    resetPositions();
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      const preferences = saved || JSON.parse(localStorage.getItem("factorio-rail-plan-v1"));
      if (!preferences) return;
      for (const [id] of districts) {
        const point = saved?.positions?.[id];
        if (Number.isFinite(point?.x) && Number.isFinite(point?.y)) positions[id] = bounded(point);
      }
      if (Number.isInteger(preferences.phase) && phases[preferences.phase]) phase = preferences.phase;
      if (Object.hasOwn(factoryPlan, preferences.selected)) selected = preferences.selected;
      if (saved?.fleet && typeof saved.flows === "boolean") $("flows").checked = saved.flows;
      if (itemCatalog.items.has(saved?.item)) activeItem = saved.item;
      for (const service of fleetPlan) {
        const values = saved?.fleet?.[service.id];
        if (values && Number.isFinite(values.rate) && values.rate >= 0 &&
          Number.isFinite(values.minutes) && values.minutes >= .1 && Number.isInteger(values.batch) &&
          values.batch >= 1 && (!service.payload || values.batch <= service.payload)) fleetInputs.set(service.id, values);
      }
    } catch {
      $("save-status").textContent = "Локальный план";
    }
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        positions, phase, selected, item: activeItem, flows: $("flows").checked, fleet: Object.fromEntries(fleetInputs)
      }));
      $("save-status").textContent = "Сохранено в браузере";
    } catch {
      $("save-status").textContent = "Сохранение недоступно";
    }
  }

  function isActive(level) {
    return phase === 0 || level <= phase;
  }

  function smooth(points) {
    const path = new Path2D();
    path.moveTo(...points[0]);
    for (const point of points.slice(1)) path.lineTo(...point);
    return path;
  }

  function stroke(path, color, size, dash = []) {
    context.strokeStyle = color;
    context.lineWidth = size;
    context.setLineDash(dash);
    context.stroke(path);
    context.setLineDash([]);
  }

  function shape(surface, points, fill, border) {
    surface.beginPath();
    surface.moveTo(...points[0]);
    for (const point of points.slice(1)) surface.lineTo(...point);
    surface.closePath();
    surface.fillStyle = fill;
    surface.fill();
    if (border) {
      surface.strokeStyle = border;
      surface.lineWidth = 3;
      surface.stroke();
    }
  }

  function makeTerrain() {
    const plate = document.createElement("canvas");
    plate.width = mapWidth;
    plate.height = mapHeight;
    const surface = plate.getContext("2d");
    surface.fillStyle = "#1f1d19";
    surface.fillRect(0, 0, mapWidth, mapHeight);
    for (let x = 0; x < mapWidth; x += 32) {
      surface.fillStyle = x % 160 ? "#ffffff08" : "#ffffff12";
      surface.fillRect(x, 0, 1, mapHeight);
    }
    for (let y = 0; y < mapHeight; y += 32) {
      surface.fillStyle = y % 160 ? "#ffffff08" : "#ffffff12";
      surface.fillRect(0, y, mapWidth, 1);
    }
    for (const lake of landmarks) shape(surface, lake, "#1f3346", "#2f5373");
    surface.fillStyle = "#b9b3a6";
    surface.font = "700 20px Inter, Segoe UI, sans-serif";
    surface.fillText("С ↑", mapWidth - 70, 40);
    for (const [x, y, label, size, color = "#8d887c"] of labels) {
      surface.fillStyle = color;
      surface.font = "700 " + size + "px Inter, Segoe UI, sans-serif";
      surface.fillText(label, x, y);
    }
    return plate;
  }

  const terrain = makeTerrain();

  function routeEdges(start, goal, maxPhase) {
    const open = new Set([start]);
    const ranks = new Map([[start, 0]]);
    const previous = new Map();
    while (open.size) {
      const node = [...open].reduce((best, candidate) => ranks.get(candidate) < ranks.get(best) ? candidate : best);
      if (node === goal) break;
      open.delete(node);
      for (const edge of corridors) {
        if (edge.phase > maxPhase || (edge.from !== node && edge.to !== node)) continue;
        const next = edge.from === node ? edge.to : edge.from;
        const length = edge.points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - edge.points[i][0], y - edge.points[i][1]), 0);
        const distance = ranks.get(node) + length;
        if (distance >= (ranks.get(next) ?? Infinity)) continue;
        ranks.set(next, distance);
        previous.set(next, { node, edge });
        open.add(next);
      }
    }
    const result = [];
    for (let node = goal; previous.has(node);) {
      const { node: source, edge } = previous.get(node);
      result.unshift(edge.from === source ? edge.points : [...edge.points].reverse());
      node = source;
    }
    return result;
  }

  function tip(x, y, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(7, 0);
    context.lineTo(-7, -5);
    context.lineTo(-4, 0);
    context.lineTo(-7, 5);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawDirected(points, color, dash = [], width = 3, offset = 5, outline = true) {
    const shifted = points.map(([x, y], index) => {
      const before = points[Math.max(0, index - 1)];
      const after = points[Math.min(points.length - 1, index + 1)];
      const dx = after[0] - before[0];
      const dy = after[1] - before[1];
      const magnitude = Math.hypot(dx, dy) || 1;
      return [x - dy / magnitude * offset, y + dx / magnitude * offset];
    });
    const path = smooth(shifted);
    if (outline) stroke(path, "#14130f", width + 4);
    stroke(path, color, width, dash);
    for (let index = 1; index < shifted.length; index += 1) {
      const [x, y] = shifted[index - 1];
      const [nextX, nextY] = shifted[index];
      if (Math.hypot(nextX - x, nextY - y) < 28) continue;
      const fraction = index === shifted.length - 1 ? .77 : .65;
      tip(x + (nextX - x) * fraction, y + (nextY - y) * fraction, Math.atan2(nextY - y, nextX - x), color);
    }
    return shifted;
  }

  function drawFlow([from, to, , cargo, mode]) {
    const source = factoryPlan[from].rail;
    const target = factoryPlan[to].rail;
    const direction = to === selected ? "incoming" : "outgoing";
    const other = to === selected ? from : to;
    const color = directions[direction];
    const paths = mode ? [[junctions[source], junctions[target]]] : routeEdges(source, target, phase || 3);
    if (!paths.length) return null;
    const dash = mode === "drone" ? [11, 6] : mode === "local" ? [2, 7] : [];
    const shifted = drawDirected(paths.flatMap((leg, index) => index ? leg.slice(1) : leg), color, dash, 3, mode ? 11 : 5);
    return { other, direction, cargo, mode, color, anchor: other === from ? shifted[0] : shifted.at(-1) };
  }

  function servicePath(service) {
    return routeEdges(factoryPlan[service.from].rail, factoryPlan[service.to].rail, phase || 3);
  }

  function drawItemRoutes() {
    const cargo = itemCatalog.name(activeItem);
    const paths = [];
    for (const [from, to, , , mode] of itemCatalog.routes(activeItem)) {
      if (!isActive(factoryPlan[from].phase) || !isActive(factoryPlan[to].phase)) continue;
      const start = factoryPlan[from].rail;
      const end = factoryPlan[to].rail;
      const segments = mode ? [[junctions[start], junctions[end]]] : routeEdges(start, end, phase || 3);
      if (!segments.length) continue;
      const coordinates = segments.flatMap((leg, index) => index ? leg.slice(1) : leg);
      const dash = mode === "drone" ? [11, 6] : mode === "local" ? [2, 7] : [];
      const shifted = drawDirected(coordinates, itemColor, dash, 4, mode ? 11 : 4);
      paths.push({ other: to, direction: "catalog", color: itemColor, cargo, mode, iconId: activeItem, anchor: shifted.at(-1) });
    }
    return paths;
  }

  function drawFleet() {
    const service = fleetById.get(selectedService);
    if (service) {
      const segments = servicePath(service);
      if (!segments.length) return [];
      const points = segments.flatMap((edge, index) => index ? edge.slice(1) : edge);
      drawDirected([...points].reverse(), railColors.return, [4, 8], 2.5, 9);
      const loaded = drawDirected(points, railColors.fleet, [], 4, 8);
      return [
        { other: service.from, direction: "fleet", cargo: "Л" + service.id + " · Погрузка · " + service.cargo, color: railColors.fleet, anchor: loaded[0], iconId: fleetCargoItems[service.id] },
        { other: service.to, direction: "fleet", cargo: "Л" + service.id + " · Разгрузка · " + service.cargo, color: railColors.fleet, anchor: loaded.at(-1), iconId: fleetCargoItems[service.id] }
      ];
    }
    const badges = [];
    const directed = new Set();
    const activeServices = fleetPlan.filter(item => isActive(item.phase));
    const ordered = [...activeServices.filter(item => !item.onDemand), ...activeServices.filter(item => item.onDemand)];
    for (const entry of ordered) {
      const orbit = servicePath(entry);
      if (!orbit.length) continue;
      const color = entry.onDemand ? railColors.reserve : railColors.fleet;
      for (const points of orbit) {
        const key = points[0].join(",") + ":" + points.at(-1).join(",");
        if (directed.has(key)) continue;
        directed.add(key);
        drawDirected(points, color, entry.onDemand ? [6, 6] : [], 2, 4, false);
      }
      const pin = factoryPlan[entry.labelAt]?.rail ?? entry.labelAt;
      badges.push({ other: entry.labelAt, direction: entry.onDemand ? "reserve" : "fleet", color, anchor: junctions[pin],
        cargo: "Л" + entry.id + " · " + entry.cargo + " · " + (entry.onDemand ? "по запросу" : number.format(fleetCount(entry))),
        service: entry, iconId: fleetCargoItems[entry.id] });
    }
    return badges;
  }

  function placeFlowLabels(flows) {
    const overlay = $("flow-labels");
    const bounds = Object.values(positions).map(({ x, y }) => ({ x: x - 5, y: y - 5, width: cardWidth + 10, height: cardHeight + 20 }));
    const badges = document.createDocumentFragment();
    const font = 15;
    context.font = "700 " + font + "px Inter, Segoe UI, sans-serif";
    for (const { other, direction, cargo, mode, color, anchor, service, iconId } of flows) {
      const text = (mode === "drone" ? "Дроны · " : "") + cargo;
      const iconWidth = iconId ? 22 : 0;
      const width = Math.min(244, Math.max(100, Math.ceil(context.measureText(text).width) + 22 + iconWidth));
      const lines = Math.ceil(context.measureText(text).width / Math.max(70, width - 30 - iconWidth));
      const height = 13 + Math.min(3, lines) * 18;
      const [anchorX, anchorY] = anchor;
      const { x, y } = positions[other] ?? { x: anchorX - cardWidth / 2, y: anchorY - cardHeight / 2 };
      const choices = [
        [x, y + cardHeight + 13], [x, y - height - 11],
        [x + cardWidth + 9, y + 22], [x - width - 9, y + 22]
      ];
      for (const radius of [28, 54, 80, 107, 141, 183]) {
        choices.push([anchorX + radius, anchorY - 12], [anchorX - radius - width, anchorY - 12],
          [anchorX - width / 2, anchorY + radius], [anchorX - width / 2, anchorY - radius - height]);
      }
      const candidates = choices.map(([candidateX, candidateY]) => ({
        x: Math.max(8, Math.min(mapWidth - width - 8, candidateX)),
        y: Math.max(8, Math.min(mapHeight - height - 8, candidateY)), width, height
      }));
      const intersects = (first, second) => first.x < second.x + second.width && first.x + first.width > second.x &&
        first.y < second.y + second.height && first.y + first.height > second.y;
      const box = candidates.find(candidate => !bounds.some(bound => intersects(candidate, bound))) || candidates.at(-1);
      bounds.push(box);
      const label = document.createElement(service ? "button" : "span");
      label.className = "flow-badge " + direction + (service ? " fleet-tag" : "") + (iconId ? " has-item-icon" : "");
      label.style.left = box.x + "px";
      label.style.top = box.y + "px";
      label.style.width = width + "px";
      if (iconId) label.append(itemCatalog.icon(iconId));
      label.append(text);
      if (service) {
        label.type = "button";
        label.title = factoryPlan[service.from].title + " → " + factoryPlan[service.to].title;
        label.addEventListener("click", () => selectService(service.id));
      } else if (direction === "incoming" || direction === "outgoing") {
        label.setAttribute("aria-label", (direction === "incoming" ? "Входящий от " : "Исходящий в ") + factoryPlan[other].title + " · " + text);
      }
      badges.append(label);
      const leader = smooth([anchor, [box.x + box.width / 2, box.y + box.height / 2]]);
      stroke(leader, color + "bd", 1.3, [3, 4]);
    }
    overlay.replaceChildren(badges);
  }

  function drawStations() {
    for (const [id, district] of districts) {
      const key = district.rail;
      const at = junctions[key];
      const edges = corridors.filter(edge => edge.from === key || edge.to === key);
      if (!at || !edges.length) continue;
      const first = edges[0].from === key ? edges[0].points[1] : edges[0].points.at(-2);
      let dx = first[0] - at[0];
      let dy = first[1] - at[1];
      const length = Math.hypot(dx, dy) || 1;
      dx /= length;
      dy /= length;
      const card = positions[id];
      const toCard = [card.x + cardWidth / 2 - at[0], card.y + cardHeight / 2 - at[1]];
      let nx = -dy;
      let ny = dx;
      if (nx * toCard[0] + ny * toCard[1] > 0) { nx = -nx; ny = -ny; }
      const layout = stationLayout[id];
      if (layout?.side && edges.length > 1) [nx, ny] = layout.side;
      const pt = (along, side) => [at[0] + dx * along + nx * side, at[1] + dy * along + ny * side];
      const path = new Path2D();
      let stop;
      if (edges.length > 1) {
        // проходной карман: съезд с линии, станционный путь рядом, выезд обратно
        path.moveTo(...pt(-70, 0));
        path.lineTo(...pt(-48, 20));
        path.lineTo(...pt(48, 20));
        path.lineTo(...pt(70, 0));
        stop = pt(0, 20);
      } else {
        // тупиковый карман с петлёй разворота
        path.moveTo(...at);
        path.lineTo(...pt(-18, 10));
        path.lineTo(...pt(-70, 10));
        path.arc(...pt(-70, 0), 10, Math.atan2(ny, nx), Math.atan2(-ny, -nx), dx * ny - dy * nx > 0);
        path.lineTo(...pt(-18, -10));
        path.lineTo(...at);
        stop = pt(-44, 10);
      }
      context.globalAlpha = isActive(district.phase) ? 1 : .35;
      stroke(path, "#14130f", 11);
      stroke(path, "#8d887c", 7);
      stroke(path, "#26241f", 2);
      context.fillStyle = "#ff9b2f";
      context.strokeStyle = "#14130f";
      context.lineWidth = 2;
      context.fillRect(stop[0] - 6, stop[1] - 6, 12, 12);
      context.strokeRect(stop[0] - 6, stop[1] - 6, 12, 12);
      const name = stationNames[id];
      if (name) {
        const [tx, ty] = layout?.label ?? (edges.length > 1 ? pt(0, 40) : pt(-44, 30));
        context.font = "600 13px Inter, Segoe UI, sans-serif";
        context.textAlign = layout?.align ?? "center";
        context.textBaseline = "middle";
        context.lineWidth = 4;
        context.strokeStyle = "#1f1d19";
        context.strokeText(name, tx, ty);
        context.fillStyle = "#ffc27d";
        context.fillText(name, tx, ty);
        context.textAlign = "start";
        context.textBaseline = "alphabetic";
      }
    }
    context.globalAlpha = 1;
  }

  function drawMap() {
    context.clearRect(0, 0, mapWidth, mapHeight);
    context.drawImage(terrain, 0, 0);
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const edge of corridors) {
      const path = smooth(edge.points);
      context.globalAlpha = isActive(edge.phase) ? 1 : .35;
      stroke(path, "#14130f", 14);
      stroke(path, "#8d887c", 10);
      stroke(path, "#26241f", 4);
    }
    context.globalAlpha = 1;
    drawStations();
    let visibleFlows = [];
    if ($("flows").checked) {
      if (mapMode === "fleet") visibleFlows = drawFleet();
      else if (mapMode === "item") visibleFlows = drawItemRoutes();
      else visibleFlows = factoryFlows.filter(([from, to]) => (from === selected || to === selected) &&
        isActive(factoryPlan[from].phase) && isActive(factoryPlan[to].phase)).map(drawFlow).filter(Boolean);
    }
    for (const [id, district] of districts) {
      const start = junctions[district.rail];
      const { x, y } = positions[id];
      const tint = factoryResources[district.family].color;
      const center = [x + cardWidth / 2, y + cardHeight / 2];
      const cable = smooth([start, center]);
      context.globalAlpha = isActive(district.phase) ? .8 : .3;
      stroke(cable, tint, id === selected ? 2 : 1, [4, 5]);
      context.fillStyle = "#1f1d1a";
      context.fillRect(start[0] - 6, start[1] - 6, 12, 12);
      context.strokeStyle = tint;
      context.lineWidth = 2;
      context.strokeRect(start[0] - 5, start[1] - 5, 10, 10);
    }
    context.globalAlpha = 1;
    for (const id of rings) {
      const [x, y] = junctions[id];
      context.fillStyle = "#1f1d19";
      context.strokeStyle = "#8d887c";
      context.lineWidth = 7;
      context.beginPath();
      context.arc(x, y, 17, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.strokeStyle = "#ff9b2f";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x, y, 22, 0, Math.PI * 2);
      context.stroke();
    }
    placeFlowLabels(visibleFlows);
  }

  function syncCards() {
    for (const [id, card] of cards) {
      const { x, y } = positions[id];
      card.style.left = x + "px";
      card.style.top = y + "px";
    }
    drawMap();
  }

  function appendList(container, name, items) {
    const section = document.createElement("section");
    section.className = "district-field";
    const title = document.createElement("h3");
    title.textContent = name;
    const list = document.createElement("ul");
    for (const item of items) {
      const entry = document.createElement("li");
      entry.textContent = item;
      list.append(entry);
    }
    section.append(title, list);
    container.append(section);
  }

  function renderDrawer() {
    const district = factoryPlan[selected];
    $("district-drawer").style.setProperty("--drawer-accent", factoryResources[district.family].color);
    $("drawer-kind").textContent = district.kind;
    $("drawer-title").textContent = district.title;
    $("drawer-space").hidden = selected !== "launch" && selected !== "robocargo";
    $("drawer-metal").hidden = selected !== "metal";
    const fields = $("drawer-fields");
    fields.replaceChildren();
    appendList(fields, "Что сюда везут", district.incoming);
    appendList(fields, "Что отсюда отправляют", district.outgoing);
    appendList(fields, "Что здесь строить", district.equipment);
    $("drawer-body").scrollTop = 0;
  }

  function openDrawer(opener) {
    drawerOpener = opener;
    if (opener.classList.contains("district")) {
      const rect = opener.getBoundingClientRect();
      $("district-drawer").classList.toggle("drawer-left", rect.left + rect.width / 2 > window.innerWidth * .6);
    } else {
      $("district-drawer").classList.remove("drawer-left");
    }
    if ($("district-drawer").hidden) renderDrawer();
    $("district-drawer").hidden = false;
    cards.get(selected).setAttribute("aria-expanded", "true");
    $("drawer-title").focus({ preventScroll: true });
  }

  function closeDrawer(restoreFocus = false) {
    $("district-drawer").hidden = true;
    cards.get(selected).setAttribute("aria-expanded", "false");
    if (restoreFocus) drawerOpener?.focus({ preventScroll: true });
    drawerOpener = undefined;
  }

  function showDistrict(id, preserveItem = false) {
    selected = id;
    if (!preserveItem) mapMode = "district";
    $("flows").checked = true;
    if (!isActive(factoryPlan[id].phase)) phase = 0;
    render();
    save();
  }

  function showItem(id) {
    if (!itemCatalog.items.has(id)) return;
    activeItem = id;
    mapMode = "item";
    selectedService = "";
    phase = 0;
    $("flows").checked = true;
    if (!$("district-drawer").hidden) closeDrawer();
    fit();
    render();
    save();
  }

  function selectService(id) {
    const service = fleetById.get(id);
    if (service && !isActive(service.phase)) phase = 0;
    selectedService = service ? id : "";
    mapMode = "fleet";
    $("flows").checked = true;
    if (!$("district-drawer").hidden) closeDrawer();
    render();
    if (service) {
      const points = servicePath(service).flat();
      if (points.length) {
        const xs = points.map(([x]) => x);
        const ys = points.map(([, y]) => y);
        const left = Math.min(...xs);
        const right = Math.max(...xs);
        const top = Math.min(...ys);
        const bottom = Math.max(...ys);
        view.scale = Math.max(minimumScale(), Math.min(1.2, $("viewport").clientWidth / (right - left + 440),
          $("viewport").clientHeight / (bottom - top + 270)));
        view.x = ($("viewport").clientWidth - (left + right) * view.scale) / 2;
        view.y = ($("viewport").clientHeight - (top + bottom) * view.scale) / 2;
        moveView();
      }
    } else {
      fit();
    }
  }

  function renderFleet(keepInputs = false) {
    const services = fleetPlan.filter(item => isActive(item.phase));
    if (!services.some(item => item.id === selectedService)) selectedService = "";
    const service = fleetById.get(selectedService);
    const fleetTotal = services.filter(item => !item.onDemand).reduce((sum, item) => sum + fleetCount(item), 0);
    const reserveTotal = services.filter(item => item.onDemand).length;
    const districtView = mapMode === "district";
    const itemView = mapMode === "item";
    const key = $("map-flow-key");
    const lines = { one: "линия", few: "линии", many: "линий" };
    const trains = { one: "состав", few: "состава", many: "составов" };
    const dedicated = { one: "выделенный состав", few: "выделенных состава", many: "выделенных составов" };
    const overviewLabel = number.format(services.length) + " " + lines[plural.select(services.length)] + " · " +
      number.format(fleetTotal) + " " + dedicated[plural.select(fleetTotal)];
    $("fleet-mode").setAttribute("aria-pressed", String(mapMode === "fleet"));
    $("district-mode").setAttribute("aria-pressed", String(districtView));
    $("item-mode").setAttribute("aria-pressed", String(itemView));
    $("route-picker").hidden = mapMode !== "fleet";
    $("jump-calculator").hidden = mapMode !== "fleet" || !service;
    $("jump-item").hidden = !itemView;
    if (!keepInputs) {
      $("route-select").replaceChildren(new Option("Все линии этапа", ""),
        ...services.map(item => new Option("Л" + item.id + " · " + item.cargo, item.id)));
      $("route-select").value = selectedService;
    }
    $("fleet-total").textContent = number.format(fleetTotal);
    if (itemView) {
      const links = itemCatalog.routes(activeItem).filter(([from, to]) =>
        isActive(factoryPlan[from].phase) && isActive(factoryPlan[to].phase));
      $("map-fleet-total").replaceChildren(itemCatalog.icon(activeItem), itemCatalog.name(activeItem));
      $("map-fleet-summary").textContent = links.length ? "Поставок на карте: " + links.length + ". Стрелки идут от поставщика к получателю."
        : "Межрайонного маршрута на этом этапе нет. Смотри производство и применение под картой.";
      key.innerHTML = '<span class="item-flow-key"><b aria-hidden="true">→</b> Выбранный предмет</span><span>Зелёный контур · производство</span><span>Голубой контур · потребляет</span>';
    } else if (districtView) {
      $("map-fleet-total").textContent = factoryPlan[selected].title;
      $("map-fleet-summary").textContent = "Голубые стрелки показывают подвоз, янтарные — отправку. Штриховая линия отмечает перевозку дронами.";
      key.innerHTML = '<span class="inbound"><b aria-hidden="true">→</b> В район</span><span class="outbound"><b aria-hidden="true">→</b> Из района</span><span>Штриховая линия · дроны</span>';
    } else if (service) {
      $("map-fleet-total").textContent = "Л" + service.id + " · " + service.cargo;
      const count = fleetCount(service);
      $("map-fleet-summary").textContent = factoryPlan[service.from].title + " → " + factoryPlan[service.to].title +
        " · " + (service.onDemand ? "сервисный рейс по запросу" : number.format(count) + " " + trains[plural.select(count)] + " по расчёту");
      key.innerHTML = '<span class="loaded-key"><b aria-hidden="true">→</b> Загруженный поезд</span><span>Пунктир · пустой возврат</span>';
    } else {
      $("map-fleet-total").textContent = overviewLabel;
      $("map-fleet-summary").textContent = "Нажми на номер линии прямо на карте. " + (reserveTotal
        ? number.format(reserveTotal) + " линий по запросу показаны без отдельного состава."
        : "Показаны только линии выбранного этапа.");
      key.innerHTML = '<span class="loaded-key"><b aria-hidden="true">→</b> Гружёный ход</span><span class="reserve-key"><b aria-hidden="true">→</b> Линия по запросу</span><span>Цифра рядом с грузом · число составов</span>';
    }
    const rows = document.createDocumentFragment();
    for (const item of services) {
      const values = fleetInputs.get(item.id);
      const row = document.createElement("tr");
      row.classList.toggle("fleet-active", item.id === selectedService);
      const heading = document.createElement("th");
      heading.scope = "row";
      const link = document.createElement("button");
      link.type = "button";
      link.className = "table-district";
      link.textContent = "Л" + item.id + " · " + item.cargo;
      link.addEventListener("click", () => { selectService(item.id); $("map-dispatch").scrollIntoView({ block: "nearest" }); });
      heading.append(link);
      row.append(heading);
      const unit = item.fluid ? " ед. жидкости" : " шт.";
      for (const text of [
        factoryPlan[item.from].title, factoryPlan[item.to].title, number.format(values.batch) + unit,
        number.format(values.rate) + "/мин · " + number.format(values.minutes) + " мин",
        item.onDemand ? "По запросу" : number.format(fleetCount(item))
      ]) {
        const cell = document.createElement("td");
        cell.textContent = text;
        row.append(cell);
      }
      rows.append(row);
    }
    $("fleet-rows").replaceChildren(rows);
    $("fleet-detail").hidden = !service;
    if (!service) return;
    const values = fleetInputs.get(service.id);
    const unit = service.fluid ? " ед. жидкости" : " шт.";
    $("fleet-detail-id").textContent = "ЛИНИЯ " + service.id + " / " + (service.fluid ? "ЛОКОМОТИВ + 2 ЦИСТЕРНЫ" : "ЛОКОМОТИВ + 2 ГРУЗОВЫХ ВАГОНА");
    $("fleet-detail-title").textContent = service.cargo;
    $("fleet-stops").textContent = factoryPlan[service.from].title + " («" + service.cargo + " +») → " +
      factoryPlan[service.to].title + " («" + service.cargo + " −»).";
    $("fleet-schedule").textContent = "Погрузка до " + number.format(values.batch) + unit + " → выгрузка до пустого груза → возврат. " +
      (service.onDemand ? "Для смешанного рейса используй фильтры и отдельные разгрузочные буферы."
        : "При одной площадке ожидания начни с лимита станции 1.");
    $("fleet-note").textContent = service.note || "Добавляй следующий состав после замера полного оборота, если текущего груза не хватает при свободных станциях.";
    $("fleet-rate-label").firstChild.nodeValue = service.fluid ? "Расход жидкости в минуту" : "Расход предметов в минуту";
    $("fleet-batch-label").firstChild.nodeValue = service.fluid ? "Жидкость за рейс" : "Предметов за рейс";
    if (service.payload) $("fleet-batch").max = service.payload;
    else $("fleet-batch").removeAttribute("max");
    if (!keepInputs) {
      $("fleet-rate").value = values.rate;
      $("fleet-minutes").value = values.minutes;
      $("fleet-batch").value = values.batch;
    }
    $("fleet-result").textContent = "Нужно по расчёту: " + number.format(fleetCount(service)) +
      ". Пропускная способность одного состава: " + number.format(values.batch / values.minutes) + "/мин." +
      (service.payload ? " Максимальная загрузка: " + number.format(service.payload) + unit : " Полезная партия смешанного груза задана вручную.");
  }

  function render() {
    const itemView = mapMode === "item";
    const related = new Set(itemView ? itemCatalog.routes(activeItem).flatMap(([from, to]) => [from, to]) : []);
    for (const [id, district] of districts) {
      const card = cards.get(id);
      const assignment = itemDistricts[id];
      const makes = itemView && assignment?.makes?.includes(activeItem);
      const uses = itemView && assignment?.uses?.includes(activeItem);
      card.classList.toggle("future", !isActive(district.phase));
      card.classList.toggle("selected", id === selected);
      card.classList.toggle("item-source", Boolean(makes));
      card.classList.toggle("item-use", Boolean(uses));
      card.classList.toggle("item-related", Boolean(itemView && related.has(id)));
      card.classList.toggle("item-unrelated", itemView && !makes && !uses && !related.has(id));
      card.setAttribute("aria-pressed", String(id === selected));
      card.setAttribute("aria-expanded", String(id === selected && !$("district-drawer").hidden));
    }
    [...$("phases").children].forEach((button, index) => button.setAttribute("aria-pressed", String(index === phase)));
    $("district-select").value = selected;
    $("map-count").textContent = "РАЙОНЫ " + districts.filter(([, district]) => isActive(district.phase)).length + " / " + districts.length;
    const district = factoryPlan[selected];
    $("inspector-kind").textContent = district.kind + " / " + (district.phase ? "ЭТАП " + district.phase : "ДЕЙСТВУЕТ");
    $("inspector-title").textContent = district.title;
    $("inspector-metal").hidden = selected !== "metal";
    $("district-columns").replaceChildren();
    appendList($("district-columns"), "Приходит", district.incoming);
    appendList($("district-columns"), "Что построить", district.equipment);
    appendList($("district-columns"), "Уходит", district.outgoing);
    $("district-check").textContent = district.checkpoint;
    if (!$("district-drawer").hidden) renderDrawer();
    const links = $("district-links");
    links.replaceChildren();
    for (const [from, to, , cargo] of factoryFlows) {
      if (from !== selected && to !== selected) continue;
      const receiving = to === selected;
      const other = receiving ? from : to;
      const link = document.createElement("button");
      link.type = "button";
      link.className = "connection";
      link.textContent = (receiving ? "От " : "Для ") + factoryPlan[other].title + " · " + cargo;
      link.addEventListener("click", () => { showDistrict(other); focusMap(other); });
      links.append(link);
    }
    $("phase-title").textContent = phases[phase][1];
    $("phase-notes").replaceChildren(...phases[phase][2].map(note => {
      const item = document.createElement("li");
      item.textContent = note;
      return item;
    }));
    renderFleet();
    syncCards();
    window.dispatchEvent(new CustomEvent("planner:catalog-state", { detail: { visible: itemView, item: activeItem } }));
  }

  function moveView() {
    const { clientWidth: width, clientHeight: height } = $("viewport");
    const horizontal = width - mapWidth * view.scale;
    const vertical = height - mapHeight * view.scale;
    view.x = horizontal >= 0 ? horizontal / 2 : Math.max(horizontal, Math.min(0, view.x));
    view.y = vertical >= 0 ? vertical / 2 : Math.max(vertical, Math.min(0, view.y));
    $("stage").style.transform = "translate(" + view.x + "px," + view.y + "px) scale(" + view.scale + ")";
  }

  function minimumScale() {
    return Math.max(.1, Math.min($("viewport").clientWidth / mapWidth, $("viewport").clientHeight / mapHeight));
  }

  function fit() {
    view.scale = minimumScale();
    view.x = 0;
    view.y = 0;
    moveView();
  }

  function focusMap(id) {
    view.scale = Math.max(.82, view.scale);
    view.x = $("viewport").clientWidth / 2 - (positions[id].x + cardWidth / 2) * view.scale;
    view.y = $("viewport").clientHeight / 2 - (positions[id].y + cardHeight / 2) * view.scale;
    moveView();
  }

  function zoom(factor) {
    const x = $("viewport").clientWidth / 2;
    const y = $("viewport").clientHeight / 2;
    const next = Math.max(minimumScale(), Math.min(2, view.scale * factor));
    view.x = x - (x - view.x) * next / view.scale;
    view.y = y - (y - view.y) * next / view.scale;
    view.scale = next;
    moveView();
  }

  restore();
  for (const [id, district] of districts) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "district";
    card.dataset.district = id;
    card.setAttribute("aria-controls", "district-drawer");
    card.style.setProperty("--accent", factoryResources[district.family].color);
    card.innerHTML = '<span class="district-kind">' + district.kind + "</span><strong>" + district.title + "</strong><small>" + district.short + "</small>";
    const picture = itemCatalog.icon(itemDistricts[id]?.icon);
    picture.classList.add("district-icon");
    card.prepend(picture);
    card.addEventListener("click", event => {
      if (suppressClick && event.detail !== 0) return;
      showDistrict(id, mapMode === "item");
      openDrawer(card);
    });
    cards.set(id, card);
    $("districts").append(card);
    $("district-select").add(new Option(district.title, id));
  }
  for (const [index, [label]] of phases.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "phase-button";
    button.textContent = label;
    button.addEventListener("click", () => {
      phase = index;
      if (!isActive(factoryPlan[selected].phase)) selected = ["science", "ore", "science", "power"][index];
      if (mapMode === "fleet") {
        selectedService = "";
        $("flows").checked = true;
        fit();
      }
      render();
      save();
    });
    $("phases").append(button);
  }
  $("legend").innerHTML = '<span class="legend-item"><i style="background:#b1ab9f"></i>Рельсовый коридор</span><span class="legend-item"><i style="background:#e8bc78"></i>Номер развилки</span>' +
    Object.values(factoryResources).map(({ label, color }) => '<span class="legend-item"><i style="background:' + color + '"></i>' + label + "</span>").join("");
  $("terrain-notes").replaceChildren(...terrainLabels.map(label => {
    const item = document.createElement("li");
    item.textContent = label;
    return item;
  }));
  $("district-select").addEventListener("change", event => {
    showDistrict(event.target.value, mapMode === "item");
    focusMap(event.target.value);
    openDrawer(event.target);
  });
  $("fleet-mode").addEventListener("click", () => selectService(""));
  $("district-mode").addEventListener("click", () => showDistrict(selected));
  $("item-mode").addEventListener("click", () => {
    showItem(activeItem);
    $("catalog-search").focus({ preventScroll: true });
  });
  window.addEventListener("planner:item-selected", event => showItem(event.detail));
  window.addEventListener("planner:item-district", event => {
    if (!Object.hasOwn(factoryPlan, event.detail)) return;
    showDistrict(event.detail, true);
    focusMap(event.detail);
    $("map-dispatch").scrollIntoView({ block: "start" });
  });
  $("route-select").addEventListener("change", event => selectService(event.target.value));
  $("jump-calculator").addEventListener("click", () => {
    $("fleet-detail").scrollIntoView({ block: "start" });
    $("fleet-rate").focus({ preventScroll: true });
  });
  for (const id of ["fleet-rate", "fleet-minutes", "fleet-batch"]) {
    $(id).addEventListener("input", () => {
      const service = fleetById.get(selectedService);
      if (!service) return;
      const keys = { rate: "fleet-rate", minutes: "fleet-minutes", batch: "fleet-batch" };
      const values = Object.fromEntries(Object.entries(keys).map(([field, input]) => [field, $(input).valueAsNumber]));
      if (Object.values(keys).some(input => !$(input).validity.valid || !Number.isFinite($(input).valueAsNumber))) {
        $("fleet-result").textContent = "Проверь расход, длительность и груз за рейс. Партия не должна превышать вместимость состава.";
        return;
      }
      fleetInputs.set(service.id, values);
      renderFleet(true);
      drawMap();
      save();
    });
  }
  $("drawer-close").addEventListener("click", () => closeDrawer(true));
  $("drawer-full").addEventListener("click", () => {
    closeDrawer();
    $("inspector-title").focus({ preventScroll: true });
    $("inspector").scrollIntoView({ block: "start" });
  });
  $("drawer-space").addEventListener("click", () => {
    const tab = document.querySelector('.view-button[data-view="space"]');
    tab.click();
    tab.focus({ preventScroll: true });
    tab.scrollIntoView({ block: "nearest" });
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("district-drawer").hidden) closeDrawer(true);
  });
  document.querySelectorAll(".view-button").forEach(button => button.addEventListener("click", () => {
    if (button.dataset.view !== "network") closeDrawer();
  }));
  $("flows").addEventListener("change", () => { drawMap(); save(); });
  $("zoom-in").addEventListener("click", () => zoom(1.22));
  $("zoom-out").addEventListener("click", () => zoom(1 / 1.22));
  $("fit").addEventListener("click", fit);
  $("reset").addEventListener("click", () => {
    if (!window.confirm("Вернуть районы и настройки карты к исходному плану?")) return;
    closeDrawer();
    resetPositions();
    phase = 0;
    selected = "science";
    activeItem = "iron-plate";
    mapMode = "fleet";
    selectedService = "";
    for (const service of fleetPlan) fleetInputs.set(service.id, { rate: service.rate, minutes: service.minutes, batch: service.batch ?? service.payload });
    $("flows").checked = true;
    render();
    fit();
    save();
  });
  $("viewport").addEventListener("pointerdown", event => {
    if (event.button !== 0 || drag || event.target.closest(".fleet-tag")) return;
    const card = event.target.closest(".district");
    suppressClick = false;
    drag = { id: card?.dataset.district, pointer: event.pointerId, x: event.clientX, y: event.clientY,
      moved: false, start: card ? { ...positions[card.dataset.district] } : { x: view.x, y: view.y } };
    (card || $("viewport")).setPointerCapture(event.pointerId);
  });
  $("viewport").addEventListener("pointermove", event => {
    if (!drag || drag.pointer !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    $("viewport").classList.add("grabbing");
    if (drag.id) {
      positions[drag.id] = bounded({ x: drag.start.x + dx / view.scale, y: drag.start.y + dy / view.scale });
      syncCards();
    } else {
      view.x = drag.start.x + dx;
      view.y = drag.start.y + dy;
      moveView();
    }
  });
  function finishDrag(event) {
    if (!drag || drag.pointer !== event.pointerId) return;
    const finished = drag;
    drag = undefined;
    suppressClick = finished.moved;
    $("viewport").classList.remove("grabbing");
    if (finished.id && finished.moved) showDistrict(finished.id, mapMode === "item");
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) $("viewport").addEventListener(event, finishDrag);
  $("viewport").addEventListener("keydown", event => {
    if (event.key === "+" || event.key === "=") zoom(1.22);
    else if (event.key === "-") zoom(1 / 1.22);
    else if (event.key === "ArrowLeft") { view.x += 50; moveView(); }
    else if (event.key === "ArrowRight") { view.x -= 50; moveView(); }
    else if (event.key === "ArrowUp") { view.y += 50; moveView(); }
    else if (event.key === "ArrowDown") { view.y -= 50; moveView(); }
    else return;
    event.preventDefault();
  });

  function resize() {
    if (!$("viewport").clientWidth) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = mapWidth * density;
    canvas.height = mapHeight * density;
    context.setTransform(density, 0, 0, density, 0, 0);
    drawMap();
    fit();
  }
  $("viewport").addEventListener("planner:show-map", () => requestAnimationFrame(resize));
  window.addEventListener("resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(resize);
  });
  render();
  resize();
  window.addEventListener("planner:district", event => {
    if (!Object.hasOwn(factoryPlan, event.detail)) return;
    requestAnimationFrame(() => { showDistrict(event.detail); focusMap(event.detail); $("inspector").scrollIntoView({ block: "nearest" }); });
  });
})();
