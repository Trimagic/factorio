"use strict";

// Схема планировки «Стройсклада»: депо разгрузки слева, шина, цеха в два ряда, склад роботов и погрузка справа.
// Все расходы берутся из buildPlan.build; здесь только раскладка (в клетках игры) и правила доставки.
(() => {
  const $ = id => document.getElementById(id);
  const SVG = "http://www.w3.org/2000/svg";
  const plan = buildPlan.build;
  const items = new Map(factorioCatalog.items.map(item => [item.id, item]));
  const name = id => items.get(id)?.name || id;
  const fmt = n => (n >= 1000 ? Math.round(n).toLocaleString("ru-RU") : n > 0 && n < 0.1 ? String(Number(n.toPrecision(1))) : String(Math.round(n * 10) / 10)).replace(".", ",");

  // ---------- правила доставки ----------
  const S = 14;                       // пикселей на клетку
  const TRAIN_SLOTS = 40 * 3;         // поезд 1–3: три вагона по 40 ячеек
  const FLUID_TRAIN = 100000;         // стандарт проекта для цистерн
  const BELT = 900;                   // жёлтая лента, предметов в минуту (2 дорожки по 450)

  const pockets = [
    { id: "fluid", title: "Жидкости −", kind: "fluid", stations: ["Жидкости −"], hint: "насосы из цистерн прямо в трубы шины" },
    { id: "mixed", title: "Сборный −", kind: "mixed", stations: ["Схемы −", "Медь −", "Кирпич −", "Двигатели −"],
      hint: "мелкие грузы: можно назвать стоп одним именем и дать лимит 1 — поезда Л09, Л10, плавки и механики приходят по очереди" },
    { id: "stone", title: "Камень −", stations: ["Камень −"], hint: "Л04" },
    { id: "steel", title: "Сталь −", stations: ["Сталь −"], hint: "Л12" },
    { id: "iron", title: "Железо −", stations: ["Железо −"], hint: "с плавки, самый большой поток — ближе всех к шине" }
  ];

  // ленты шины сверху вниз; у двухпредметной ленты по предмету на дорожку
  const lanes = [
    { id: "iron", items: ["iron-plate"], from: "iron" },
    { id: "steel", items: ["steel-plate"], from: "steel" },
    { id: "stone", items: ["stone"], from: "stone" },
    { id: "circ", items: ["electronic-circuit", "advanced-circuit"], from: "mixed" },
    { id: "cu", items: ["copper-plate", "stone-brick"], from: "mixed" },
    { id: "stick", items: ["iron-stick"], from: "Железные пруты" },
    { id: "gear", items: ["iron-gear-wheel"], from: "Шестерни, трубы, кабель" },
    { id: "pipe", items: ["pipe", "copper-cable"], from: "Шестерни, трубы, кабель" },
    { id: "concrete", items: ["concrete"], from: "Бетон и засыпка" },
    { id: "water", items: ["water"], from: "fluid", fluid: true },
    { id: "lube", items: ["lubricant"], from: "fluid", fluid: true }
  ];
  const direct = { "refined-concrete": "манипулятор из соседнего цеха", "decider-combinator": "внутри цеха" };

  // порядок цехов вдоль шины: сначала полуфабрикаты, потом потребители, рельсы — у погрузки
  const order = ["Шестерни, трубы, кабель", "Железные пруты", "Ленты и манипуляторы", "Трубы, помпы, резервуары",
    "Станции, светофоры, составы", "Сундуки", "Здания производства", "Комбинаторы, лампы, дисплеи",
    "Опоры, подстанции, накопители", "Бетон и засыпка", "Ядерное и ракетное", "Железобетон", "Надземные рельсы", "Рельсы"];

  const colors = {
    "iron-plate": "#b9c4cf", "steel-plate": "#8fa3b8", stone: "#a8977a", "electronic-circuit": "#6bbf6b", "advanced-circuit": "#e05a5a",
    "copper-plate": "#e0a060", "stone-brick": "#c9a27a", "iron-stick": "#d0c8b8", "iron-gear-wheel": "#9aa3ad", pipe: "#7f8fa0",
    "copper-cable": "#f0b878", concrete: "#a8a8a0", water: "#4a9be0", lubricant: "#6bbf6b", rail: "#ffb347", robots: "#cdb4f6"
  };
  const color = id => colors[id] || "#ff9b2f";

  // ---------- модель ----------
  const laneOf = new Map();
  lanes.forEach(lane => lane.items.forEach(item => laneOf.set(item, lane)));
  const blocks = order.map(title => plan.blocks.find(b => b.title === title)).filter(Boolean)
    .concat(plan.blocks.filter(b => !order.includes(b.title)));
  const inputsOf = pocket => plan.inputs.filter(i => pocket.stations.includes(i.station));

  // размеры цеха: автоматы в два ряда по 3×3, между ними лента и манипуляторы
  const BLOCK_H = 11;
  const blockW = b => Math.max(5, Math.ceil(b.count / 2) * 3 + 2);
  const POCKET_GAP = 6;
  const depotW = pockets.length * POCKET_GAP + 2;
  const X0 = depotW + 9;               // зазор под подписи лент
  const TOP = 1;
  const BUS0 = TOP + BLOCK_H + 2;
  const laneY = i => BUS0 + i + Math.floor(i / 4) * 0.6;
  const BUS1 = laneY(lanes.length - 1) + 1.5;
  const BOTTOM = BUS1 + 1;
  const H = BOTTOM + BLOCK_H + 1;

  // жадная раскладка в два ряда: каждый следующий цех — в ряд, который короче
  const rows = [X0, X0];
  const placed = blocks.map(b => {
    const row = rows[0] <= rows[1] ? 0 : 1;
    const w = blockW(b);
    const x = rows[row];
    rows[row] += w + 1;
    return { b, row, x, w, y: row === 0 ? TOP : BOTTOM };
  });
  const XE = Math.max(...rows) + 1;
  const STORE_X = XE + 1;
  const STORE_W = 9;
  const LOAD_X = STORE_X + STORE_W + 2;

  // отводы: сначала выходы, потом входы; только то, что идёт по шине
  placed.forEach(p => {
    const outs = (p.b.makes || []).filter(([id]) => laneOf.has(id) && laneOf.get(id).from === p.b.title).map(([id, r]) => ({ id, r, dir: "out" }));
    const ins = (p.b.uses || []).filter(([id]) => laneOf.has(id) && laneOf.get(id).from !== p.b.title).map(([id, r]) => ({ id, r, dir: "in" }));
    const taps = outs.concat(ins);
    const step = Math.min(1, (p.w - 1.4) / Math.max(1, taps.length));
    taps.forEach((t, i) => { t.x = p.x + 0.7 + step * (i + 0.5); });
    p.taps = taps;
    p.robots = (p.b.uses || []).filter(([id]) => !laneOf.has(id) && !direct[id]);
    p.direct = (p.b.uses || []).filter(([id]) => direct[id]);
  });

  const pocketX = i => 2 + i * POCKET_GAP;
  const pocketById = new Map(pockets.map((p, i) => [p.id, { ...p, i, x: pocketX(i) }]));

  // поток по каждому предмету: источник, отводы, остаток уходит в склад
  const flows = new Map();
  lanes.forEach(lane => lane.items.forEach(item => {
    const events = [];
    let startX, start = 0;
    if (pocketById.has(lane.from)) {
      const pk = pocketById.get(lane.from);
      start = inputsOf(pk).filter(i => i.item === item).reduce((s, i) => s + i.rate, 0);
      startX = X0 - 1;
    } else {
      const src = placed.find(p => p.b.title === lane.from);
      const tap = src.taps.find(t => t.id === item && t.dir === "out");
      start = tap.r; startX = tap.x;
    }
    placed.forEach(p => p.taps.filter(t => t.id === item && t.dir === "in").forEach(t => events.push({ x: t.x, r: t.r, block: p.b.title })));
    events.sort((a, b) => a.x - b.x);
    const used = events.reduce((s, e) => s + e.r, 0);
    const rest = start - used;
    const toStore = rest > 0.3;          // хвосты округления не тянут ленту до склада
    const endX = toStore ? STORE_X + 1 : (events.length ? events[events.length - 1].x : startX + 1);
    flows.set(item, { item, lane, start, startX, events, rest, toStore, endX });
  }));

  // ---------- рисование ----------
  const svg = document.createElementNS(SVG, "svg");
  const W = LOAD_X + 2 * POCKET_GAP + 2;
  svg.setAttribute("viewBox", `0 0 ${W * S} ${H * S}`);
  svg.setAttribute("class", "yard-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Схема стройсклада: разгрузка слева, шина, цеха, погрузка справа");
  const el = (tag, attrs = {}, parent = svg) => {
    const node = document.createElementNS(SVG, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    parent.append(node);
    return node;
  };
  const text = (x, y, value, cls = "", parent = svg, anchor = "start") => {
    const node = el("text", { x: x * S, y: y * S, class: cls, "text-anchor": anchor }, parent);
    node.textContent = value;
    return node;
  };
  const tag = (node, data) => { Object.entries(data).forEach(([k, v]) => node.dataset[k] = v); return node; };

  // сетка и зоны
  el("rect", { x: 0, y: 0, width: W * S, height: H * S, class: "yard-ground" });
  const zone = (x, w, title) => {
    el("rect", { x: x * S, y: 0.2 * S, width: w * S, height: (H - 0.4) * S, class: "yard-zone" });
    text(x + 0.4, H - 0.6, title, "yard-zone-title");
  };
  zone(0.2, depotW - 0.4, "ДЕПО РАЗГРУЗКИ");
  zone(STORE_X, STORE_W, "СКЛАД РОБОТОВ");
  zone(LOAD_X - 1, 2 * POCKET_GAP + 1.6, "ПОГРУЗКА");

  // путь и поезд 1–3 (сверху вниз, сквозной карман)
  const TRAIN_Y = (H - 28) / 2;
  function track(x, title, sub, kind, data) {
    const g = tag(el("g", { class: "yard-pocket" }), data);
    el("line", { x1: (x + 1) * S, y1: 0, x2: (x + 1) * S, y2: H * S, class: "yard-rail" }, g);
    for (let c = 0; c < 4; c++) {
      const y = TRAIN_Y + c * 7;
      const loco = c === 3;
      el("rect", { x: (x + 0.25) * S, y: (y + 0.3) * S, width: 1.5 * S, height: 6.4 * S, rx: 3,
        class: loco ? "yard-loco" : kind === "fluid" ? "yard-tank" : "yard-wagon" }, g);
      if (!loco) for (let k = 0; k < 6; k++) {
        el("rect", { x: (x + 2.1) * S, y: (y + 0.5 + k) * S, width: 0.8 * S, height: 0.8 * S, class: kind === "fluid" ? "yard-pump" : "yard-ins" }, g);
        el("rect", { x: (x + 3.0) * S, y: (y + 0.5 + k) * S, width: 0.9 * S, height: 0.9 * S, class: kind === "mixed" ? "yard-chest-robot" : "yard-chest" }, g);
      }
    }
    el("rect", { x: (x + 0.1) * S, y: (TRAIN_Y + 28.2) * S, width: 1.8 * S, height: 0.6 * S, class: "yard-stop" }, g);
    text(x + 1, TRAIN_Y - 1.6, title, "yard-pocket-title", g, "middle");
    text(x + 1, TRAIN_Y - 0.6, sub, "yard-pocket-sub", g, "middle");
    return g;
  }

  pockets.forEach((pk, i) => {
    const rate = inputsOf(pk).reduce((s, x) => s + x.rate, 0);
    track(pocketX(i), pk.title, fmt(rate) + "/мин", pk.kind, { pocket: pk.id });
  });

  // шина: лента = полоса, двухпредметная — две дорожки
  const segLabel = [];
  lanes.forEach((lane, li) => {
    const y = laneY(li);
    const fl = lane.items.map(id => flows.get(id));
    const x1 = Math.min(...fl.map(f => f.startX));
    const x2 = Math.max(...fl.map(f => f.endX));
    const g = tag(el("g", { class: "yard-lane" + (lane.fluid ? " fluid" : "") }), { lane: lane.id, item: lane.items.join(" ") });
    // подход от кармана: вниз/вверх вдоль пути, затем направо под соседними путями
    if (pocketById.has(lane.from)) {
      const pk = pocketById.get(lane.from);
      const nth = lanes.filter(l => l.from === lane.from).indexOf(lane);
      const cx = pk.x + 4.4 + nth * 0.7;
      const midY = TRAIN_Y + 14;
      el("path", { d: `M${cx * S},${midY * S} V${(y + 0.4) * S}`, class: "yard-feed", stroke: color(lane.items[0]) }, g);
      el("line", { x1: cx * S, y1: (y + 0.4) * S, x2: (X0 - 1) * S, y2: (y + 0.4) * S, class: "yard-feed", stroke: color(lane.items[0]) }, g);
      for (let k = pk.i + 1; k < pockets.length; k++) {
        const rx = pocketX(k) + 1;
        el("line", { x1: (rx - 1.2) * S, y1: (y + 0.4) * S, x2: (rx + 1.2) * S, y2: (y + 0.4) * S, class: "yard-under" }, g);
      }
    }
    lane.items.forEach((id, k) => {
      const f = flows.get(id);
      const off = lane.items.length === 1 ? 0.1 : k * 0.4 + 0.05;
      const h = lane.items.length === 1 ? 0.6 : 0.32;
      el("rect", { x: f.startX * S, y: (y + off) * S, width: Math.max(0.5, f.endX - f.startX) * S, height: h * S, rx: 2,
        fill: color(id), class: "yard-belt" + (lane.fluid ? " yard-pipe" : "") }, g);
      // остаток после каждого отвода
      let left = f.start, prev = f.startX;
      f.events.concat([{ x: f.endX, r: 0, end: true }]).forEach(e => {
        if (e.x - prev > 7) segLabel.push({ x: (prev + e.x) / 2, y: y + 0.45, v: left, id, two: lane.items.length > 1, k });
        left -= e.r; prev = e.x;
      });
    });
    text(X0 - 1.3, y + 0.55, lane.items.map(id => short(id)).join(" | "), "yard-lane-name", g, "end");
  });
  segLabel.forEach(s => {
    const t = text(s.x, s.y + (s.two ? (s.k ? 0.42 : -0.02) : 0.15), fmt(s.v), "yard-seg", svg, "middle");
    t.dataset.item = s.id;
  });

  function short(id) {
    return ({ "iron-plate": "Железо", "steel-plate": "Сталь", stone: "Камень", "electronic-circuit": "Зелёные", "advanced-circuit": "Красные",
      "copper-plate": "Медь", "stone-brick": "Кирпич", "iron-stick": "Пруты", "iron-gear-wheel": "Шестерни", pipe: "Трубы",
      "copper-cable": "Кабель", concrete: "Бетон", water: "Вода", lubricant: "Смазка", rail: "Рельсы" })[id] || name(id);
  }

  // цеха
  placed.forEach(p => {
    const g = tag(el("g", { class: "yard-block" }), { block: p.b.title, item: (p.b.uses || []).concat(p.b.makes || []).map(([id]) => id).join(" ") });
    el("rect", { x: p.x * S, y: p.y * S, width: p.w * S, height: BLOCK_H * S, rx: 5, class: "yard-block-box" }, g);
    const cols = Math.ceil(p.b.count / 2);
    for (let i = 0; i < p.b.count; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      const mx = p.x + 1 + c * 3, my = p.y + (r ? 7 : 1.6);
      el("rect", { x: (mx + 0.1) * S, y: my * S, width: 2.8 * S, height: 2.8 * S, rx: 2, class: "yard-machine" }, g);
    }
    el("line", { x1: (p.x + 0.8) * S, y1: (p.y + 5.5) * S, x2: (p.x + p.w - 0.8) * S, y2: (p.y + 5.5) * S, class: "yard-inner" }, g);
    const nameY = p.row === 0 ? p.y + 0.95 : p.y + BLOCK_H - 0.35;
    text(p.x + 0.5, nameY, p.b.title.length > p.w * 1.55 ? p.b.title.slice(0, Math.floor(p.w * 1.5)) + "…" : p.b.title, "yard-block-title", g);
    text(p.x + p.w - 0.4, p.row === 0 ? p.y + BLOCK_H - 0.35 : p.y + 0.95, "×" + p.b.count, "yard-block-count", g, "end");
    if (p.robots.length) el("circle", { cx: (p.x + p.w - 0.9) * S, cy: (p.y + 5.5) * S, r: 0.45 * S, class: "yard-robot-dot" }, g);
    // отводы к лентам
    p.taps.forEach(t => {
      const li = lanes.indexOf(laneOf.get(t.id));
      const ly = laneY(li) + 0.4;
      const edge = p.row === 0 ? p.y + BLOCK_H : p.y;
      const line = el("line", { x1: t.x * S, y1: edge * S, x2: t.x * S, y2: ly * S, class: "yard-tap " + t.dir, stroke: color(t.id) }, g);
      line.dataset.item = t.id;
      el("circle", { cx: t.x * S, cy: ly * S, r: 2.6, fill: color(t.id), class: "yard-tap-dot" }, g);
    });
  });

  // рельсы — лентой прямо в погрузку
  const railBlock = placed.find(p => p.b.title === "Рельсы");
  const loadPockets = [
    { id: "rail", title: "Рельсы +", sub: "300/мин · наука", items: plan.outputs.filter(o => o.station === "Рельсы +") },
    { id: "cargo", title: "Стройгрузы +", sub: "Л20 · робохаб", items: plan.outputs.filter(o => o.station === "Стройгрузы +") }
  ];
  loadPockets.forEach((lp, i) => track(LOAD_X + i * POCKET_GAP, lp.title, lp.sub, "cargo", { load: lp.id }));
  if (railBlock) {
    const rx = railBlock.x + railBlock.w;
    const ry = railBlock.y + 5.5;
    const tx = LOAD_X + 3.5;
    const g = tag(el("g", { class: "yard-lane" }), { item: "rail" });
    el("path", { d: `M${rx * S},${ry * S} H${(STORE_X + STORE_W + 0.6) * S} V${(TRAIN_Y + 14) * S} H${tx * S}`, class: "yard-feed thick", stroke: color("rail") }, g);
    text(STORE_X + STORE_W / 2, ry + (railBlock.row ? -0.5 : 1.3), "рельсы 300/мин → погрузка", "yard-seg", g, "middle");
  }

  // склад роботов: робопорты и сундуки
  const store = tag(el("g", { class: "yard-store" }), { store: "1" });
  for (let r = 0; r < 3; r++) {
    const ry = 3 + r * ((H - 8) / 2);
    el("rect", { x: (STORE_X + 3.5) * S, y: ry * S, width: 2 * S, height: 2 * S, class: "yard-roboport" }, store);
    for (let k = 0; k < 6; k++) el("rect", { x: (STORE_X + 0.8 + (k % 3) * 2.8) * S, y: (ry + 3 + Math.floor(k / 3) * 1.4) * S,
      width: 0.9 * S, height: 0.9 * S, class: "yard-chest-robot" }, store);
  }
  text(STORE_X + STORE_W / 2, 2, "сундуки-поставщики", "yard-pocket-sub", store, "middle");
  // роботы: от сборного кармана к склад и обратно к цехам — пунктирная дуга
  el("path", { d: `M${(pocketX(1) + 3.5) * S},${(TRAIN_Y - 2.6) * S} Q${((pocketX(1) + STORE_X) / 2) * S},${-1.5 * S} ${(STORE_X + 4.5) * S},${2.6 * S}`, class: "yard-robots" });
  text((pocketX(1) + STORE_X) / 2, 0.9, "роботы: мелкие грузы из «Сборного» в цеха, готовое — в склад", "yard-robots-label", svg, "middle");

  $("yard-board").append(svg);

  // ---------- подсказки ----------
  const info = $("yard-info");
  const row = (id, r, extra = "") => `<li><i style="background:${color(id)}"></i><span>${name(id)}</span><b>${fmt(r)}</b>${extra ? `<small>${extra}</small>` : ""}</li>`;
  const via = id => laneOf.has(id) ? "лента «" + laneOf.get(id).items.map(short).join(" | ") + "»" : direct[id] || "роботы";
  function showBlock(title) {
    const p = placed.find(x => x.b.title === title);
    const b = p.b;
    info.innerHTML = `<h3>${b.title}</h3><p class="yard-info-sub">${b.count} × сборочный автомат 2 · ${p.w}×${BLOCK_H} клеток · ${p.row ? "под шиной" : "над шиной"}</p>
      <h4>Берёт</h4><ul>${(b.uses || []).map(([id, r]) => row(id, r, via(id))).join("")}</ul>
      <h4>Отдаёт</h4><ul>${(b.makes || []).map(([id, r]) => row(id, r, laneOf.get(id)?.from === b.title ? "на ленту шины" : id === "rail" ? "лента в погрузку" : "в сундук-поставщик")).join("")}</ul>
      ${b.note ? `<p class="yard-info-note">${b.note}</p>` : ""}`;
  }
  function showLane(laneId) {
    const lane = lanes.find(l => l.id === laneId);
    info.innerHTML = `<h3>${lane.fluid ? "Труба" : "Лента"} «${lane.items.map(short).join(" | ")}»</h3>` + lane.items.map(id => {
      const f = flows.get(id);
      const load = lane.fluid ? "" : ` · дорожка ${Math.round(f.start / (lane.items.length > 1 ? BELT / 2 : BELT) * 100)}% жёлтой`;
      return `<p class="yard-info-sub">${name(id)}: ${fmt(f.start)}/мин${load} · длина ${Math.round(f.endX - f.startX)} клеток</p>
        <ul>${f.events.map(e => row(id, e.r, e.block)).join("")}${f.toStore ? row(id, f.rest, "остаток — в склад") : ""}</ul>`;
    }).join("");
  }
  function showPocket(id) {
    const pk = pocketById.get(id);
    const ins = inputsOf(pk);
    info.innerHTML = `<h3>${pk.title}</h3><p class="yard-info-sub">${pk.stations.join(", ")} · поезд 1–3, сквозной карман</p>
      <ul>${ins.map(i => row(i.item, i.rate, i.via + " · " + interval(i.item, i.rate))).join("")}</ul><p class="yard-info-note">${pk.hint}</p>`;
  }
  function interval(id, rate) {
    const it = items.get(id);
    const payload = it?.fluid ? FLUID_TRAIN : (it?.stack || 50) * TRAIN_SLOTS;
    const min = payload / rate;
    return min > 600 ? "состав на 10+ часов" : "состав раз в " + (min >= 120 ? fmt(min / 60) + " ч" : Math.round(min) + " мин");
  }
  function showLoad(id) {
    if (id === "rail") info.innerHTML = `<h3>Рельсы +</h3><p class="yard-info-sub">300/мин в научный центр (фиолетовая наука) · ${interval("rail", 300)}</p>
      <p class="yard-info-note">Лента прямо из цеха рельсов вдоль склада к манипуляторам вагонов. Отдельной линии в fleet-plan пока нет.</p>`;
    else info.innerHTML = `<h3>Стройгрузы +</h3><p class="yard-info-sub">Л20 по запросу в робохаб: ленты, манипуляторы, опоры, рельсы, ремкомплекты</p>
      <p class="yard-info-note">Сундуки-запросчики у вагонов, роботы приносят из склада. Лимит поездов 1.</p>`;
  }
  svg.addEventListener("mouseover", e => {
    const g = e.target.closest("[data-block],[data-lane],[data-pocket],[data-load],[data-store]");
    if (!g) return;
    if (g.dataset.block) showBlock(g.dataset.block);
    else if (g.dataset.lane) showLane(g.dataset.lane);
    else if (g.dataset.pocket) showPocket(g.dataset.pocket);
    else if (g.dataset.load) showLoad(g.dataset.load);
    else info.innerHTML = `<h3>Склад роботов</h3><p class="yard-info-sub">Сундуки-поставщики с лимитом и робопорты</p>
      <ul>${plan.outputs.filter(o => o.station.startsWith("Склад")).map(o => `<li><span>${o.station.replace("Склад: ", "")}</span><b>${o.items.length} поз.</b></li>`).join("")}</ul>`;
  });

  // ---------- подсветка предмета ----------
  const chips = $("yard-legend");
  const legendItems = [...new Set(lanes.flatMap(l => l.items).concat(["rail"]))];
  legendItems.forEach(id => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "phase-button yard-chip"; b.setAttribute("aria-pressed", "false");
    b.innerHTML = `<i style="background:${color(id)}"></i>${short(id)}`;
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      chips.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", String(on));
      svg.classList.toggle("focus", on);
      svg.querySelectorAll("[data-item]").forEach(n => n.classList.toggle("hit", on && n.dataset.item.split(" ").includes(id)));
    });
    chips.append(b);
  });

  // ---------- масштаб ----------
  const fit = $("yard-fit"), big = $("yard-big");
  function zoom(full) {
    svg.style.width = full ? W * S + "px" : "100%";
    fit.setAttribute("aria-pressed", String(!full)); big.setAttribute("aria-pressed", String(full));
  }
  fit.addEventListener("click", () => zoom(false));
  big.addEventListener("click", () => zoom(true));
  zoom(false);

  // ---------- таблицы ----------
  const totalMachines = blocks.reduce((s, b) => s + b.count, 0);
  $("yard-total").textContent = `Площадка ≈ ${Math.round(W)}×${Math.round(H)} клеток · ${totalMachines} автоматов · ${lanes.filter(l => !l.fluid).length} лент и ${lanes.filter(l => l.fluid).length} трубы на шине · ${plan.power}`;

  const tr = cells => `<tr>${cells.map(c => `<td>${c}</td>`).join("")}</tr>`;
  const dot = id => `<i class="yard-dot" style="background:${color(id)}"></i>`;
  $("yard-unload").innerHTML = pockets.map(pk => inputsOf(pk).map((i, k) =>
    tr([k ? "" : `<b>${pk.title}</b>`, dot(i.item) + name(i.item), fmt(i.rate), i.via, interval(i.item, i.rate),
      laneOf.has(i.item) ? (laneOf.get(i.item).fluid ? "труба шины" : "лента шины") : "сундук → роботы"])).join("")).join("");
  $("yard-bus").innerHTML = lanes.map(lane => lane.items.map((id, k) => {
    const f = flows.get(id);
    const cap = lane.fluid ? "—" : Math.round(f.start / (lane.items.length > 1 ? BELT / 2 : BELT) * 100) + "%";
    return tr([k ? "" : `<b>${lane.fluid ? "труба" : "лента"} ${lanes.indexOf(lane) + 1}</b>`, dot(id) + name(id), fmt(f.start), cap,
      Math.round(f.endX - f.startX), f.events.map(e => e.block).join(" → ") + (f.toStore ? ` → склад (${fmt(f.rest)})` : "")]);
  }).join("")).join("");
  const robotItems = new Map();
  placed.forEach(p => p.robots.forEach(([id, r]) => robotItems.set(id, (robotItems.get(id) || 0) + r)));
  $("yard-robot").innerHTML = [...robotItems].map(([id, r]) => tr([dot(id) + name(id), fmt(r),
    placed.filter(p => p.robots.some(([x]) => x === id)).map(p => p.b.title).join(", ")])).join("");
  $("yard-load").innerHTML = plan.outputs.map(o => tr([`<b>${o.station}</b>`, o.items.map(([id, r]) => `${name(id)} ${fmt(r)}`).join(", "), o.to])).join("");
})();
