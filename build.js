"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const SVG = "http://www.w3.org/2000/svg";
  const items = new Map(factorioCatalog.items.map(item => [item.id, item]));
  const extra = { electricity: ["Электричество", "⚡"], research: ["Исследования", "🔬"], heat: ["Тепло", "♨"] };
  const order = ["steam", "bulk", "ore", "copper", "metal", "fuel", "oilfield", "oil", "circuits", "build", "military", "arsenal", "mechanics", "science", "robots", "iron2", "uranium", "fuelcells", "power", "launch", "robocargo"];
  const units = { electricity: " МВт", heat: " МВт" };
  const fmt = (n, id) => (n >= 1000 ? Math.round(n).toLocaleString("ru-RU") : n > 0 && n < 0.1 ? String(Number(n.toPrecision(1))).replace(".", ",") : String(Math.round(n * 10) / 10).replace(".", ",")) + (units[id] || "");
  const name = id => items.get(id)?.name || extra[id]?.[0] || id;
  const short = {
    "iron-plate": "Железо", "copper-plate": "Медь", "steel-plate": "Сталь", "stone-brick": "Кирпич", "iron-ore": "Жел. руда", "copper-ore": "Медн. руда",
    "electronic-circuit": "Зелёные", "advanced-circuit": "Красные", "processing-unit": "Синие", "copper-cable": "Кабель", "iron-gear-wheel": "Шестерни",
    "petroleum-gas": "Газ", "light-oil": "Дизтопливо", "heavy-oil": "Мазут", "sulfuric-acid": "Кислота", "plastic-bar": "Пластик", "crude-oil": "Нефть",
    "low-density-structure": "Конструкции", lubricant: "Смазка", electricity: "Ток", water: "Вода", steam: "Пар", coal: "Уголь", stone: "Камень", sulfur: "Сера", battery: "Аккумуляторы", "flying-robot-frame": "Каркасы", "engine-unit": "Двигатели", "electric-engine-unit": "Электродвиг.",
    "solid-fuel": "Тв. топливо", "uranium-fuel-cell": "Ячейки", "construction-robot": "Дроны", "firearm-magazine": "Магазины",
    "piercing-rounds-magazine": "Бронебойные", "automation-science-pack": "Красн. пакет", "logistic-science-pack": "Зел. пакет",
    "chemical-science-pack": "Син. пакет", "production-science-pack": "Фиол. пакет", "utility-science-pack": "Жёлт. пакет", "military-science-pack": "Сер. пакет", grenade: "Гранаты",
    "transport-belt": "Ленты", "electric-furnace": "Электропечи", "productivity-module": "Модули", "rail-signal": "Светофоры", "iron-stick": "Пруты",
    "uranium-238": "U‑238", "uranium-235": "U‑235", "uranium-ore": "Урановая руда", "stone-wall": "Стены", "repair-pack": "Ремкомплекты",
    "gun-turret": "Турели", "space-science-pack": "Косм. пакет", "rocket-fuel": "Р. топливо", "rocket-part": "Детали ракеты", explosives: "Взрывчатка", "space-platform-foundation": "Покрытие платф.", "solar-panel": "Солн. панели", "cannon-shell": "Снаряды", "uranium-cannon-shell": "Уран. снаряды", "uranium-rounds-magazine": "Уран. магазины", "laser-turret": "Лазерные турели", "land-mine": "Мины", "depleted-uranium-fuel-cell": "Отраб. ячейки", concrete: "Бетон", landfill: "Засыпка", pipe: "Трубы", "logistic-robot": "Трансп. дроны", "oil-refinery": "НПЗ", "electric-mining-drill": "Электробур", "assembling-machine-2": "Сборщик 2", "assembling-machine-1": "Сборщик 1", "chemical-plant": "Химзавод", "train-stop": "Ж/д станция", "rail-chain-signal": "Светофор цепи", "fluid-wagon": "Цистерна", "cargo-wagon": "Вагон", locomotive: "Локомотив", "passive-provider-chest": "Пасс. сундук", "requester-chest": "Сундук запроса", "storage-chest": "Сундук хранения", "buffer-chest": "Буфер. сундук", "active-provider-chest": "Акт. сундук", "iron-chest": "Жел. сундук", "steel-chest": "Стал. сундук", "arithmetic-combinator": "Арифм. комб.", "decider-combinator": "Решающий комб.", "constant-combinator": "Пост. комб.", "small-lamp": "Лампа", "nuclear-reactor": "Реактор", "heat-exchanger": "Теплообменник", "steam-turbine": "Турбина", "heat-pipe": "Теплотруба", "rocket-silo": "Шахта ракеты", "cargo-landing-pad": "Посад. площадка", "medium-electric-pole": "Средн. опора", "big-electric-pole": "Больш. опора", substation: "Подстанция", "pipe-to-ground": "Подз. труба", "underground-belt": "Подз. лента", splitter: "Разделитель", "long-handed-inserter": "Длин. манип.", "fast-inserter": "Быстр. манип.", "bulk-inserter": "Пакет. манип.", inserter: "Манипуляторы", "offshore-pump": "Приб. насос", "steam-engine": "Паровая машина", boiler: "Бойлер", pumpjack: "Качалка", pump: "Помпа", "storage-tank": "Резервуар", lab: "Лаборатория", centrifuge: "Центрифуга", "stone-furnace": "Кам. печь", radar: "Радар", gate: "Ворота", rocket: "Ракеты", "rail-chain-signal": "Светофор цепи", __bundle: "Готовое на склад", "fast-transport-belt": "Красн. лента", "fast-underground-belt": "Красн. подз.", "fast-splitter": "Красн. раздел.", "express-transport-belt": "Синяя лента", "express-underground-belt": "Син. подз.", "express-splitter": "Син. раздел."
  };
  const label = id => short[id] || name(id);
  // цвета линий по грузу, как на доске НПЗ
  const palette = {
    "iron-ore": "#7d9bb5", "iron-plate": "#b9c4cf", "steel-plate": "#8fa3b8", "copper-ore": "#c4703a", "copper-plate": "#e0a060", "copper-cable": "#f0b878",
    "stone": "#a8977a", "stone-brick": "#c9a27a", "coal": "#6b6b6b", "water": "#4a9be0", "steam": "#d8dde3", "electricity": "#f2d34a", "heat": "#f0784a",
    "crude-oil": "#a77fd1", "heavy-oil": "#c4703a", "light-oil": "#e3c341", "petroleum-gas": "#b892e0", "lubricant": "#6bbf6b", "sulfuric-acid": "#c9e04a",
    "sulfur": "#e9e27a", "plastic-bar": "#f2f0ea", "solid-fuel": "#8a6a4a", "rocket-fuel": "#e07a4a",
    "electronic-circuit": "#6bbf6b", "advanced-circuit": "#e05a5a", "processing-unit": "#4a8be0", "battery": "#a6c86b",
    "iron-gear-wheel": "#9aa3ad", "pipe": "#8d99a6", "engine-unit": "#c89a5a", "electric-engine-unit": "#5ab0c8", "low-density-structure": "#d8b060",
    "flying-robot-frame": "#9ab8d8", "inserter": "#e3c341", "transport-belt": "#d8a840",
    "automation-science-pack": "#e05a5a", "logistic-science-pack": "#6bbf6b", "chemical-science-pack": "#4a9be0", "production-science-pack": "#a77fd1",
    "utility-science-pack": "#e3c341", "military-science-pack": "#9aa3ad", "grenade": "#7d8a5a", "stone-wall": "#c9b89a", "piercing-rounds-magazine": "#e07a4a", "firearm-magazine": "#e3b341", "space-science-pack": "#e8e8e8", "research": "#ff9b2f",
    "uranium-ore": "#8fd14a", "uranium-238": "#6b9a3a", "uranium-235": "#7ae04a", "uranium-fuel-cell": "#b0e04a", explosives: "#d9534f", concrete: "#a8a8a0", "space-platform-foundation": "#8a9ab0", "solar-panel": "#4a6fa0", "depleted-uranium-fuel-cell": "#7a9a3a", __bundle: "#ff9b2f"
  };
  const spare = ["#e396b7", "#82cfcd", "#ffc27d", "#cdb4f6", "#d1c5a6", "#efd38b", "#9ad0a0", "#f0a0a0"];
  const colorOfItem = id => palette[id] || spare[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % spare.length];

  function icon(id, size = 24) {
    const badge = document.createElement("span");
    badge.className = "item-icon";
    badge.style.width = badge.style.height = size + "px";
    const fallback = document.createElement("span");
    fallback.textContent = extra[id]?.[1] || (items.get(id)?.fluid ? "◈" : "◆");
    badge.append(fallback);
    const src = items.get(id)?.icon;
    if (src) {
      const img = document.createElement("img");
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.loading = "lazy";
      img.addEventListener("load", () => badge.classList.add("loaded"), { once: true });
      img.addEventListener("error", () => img.remove(), { once: true });
      img.src = src;
      badge.append(img);
    }
    badge.title = name(id);
    return badge;
  }

  function el(tag, cls, ...children) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    for (const child of children) node.append(child);
    return node;
  }

  // «Л26» → понятная подпись: какой это поезд и откуда куда едет
  const lines = new Map(fleetPlan.map(line => [line.id, line]));
  function rich(text) {
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const match of String(text).matchAll(/Л(\d\d)/g)) {
      frag.append(text.slice(last, match.index));
      const line = lines.get(match[1]);
      const pill = el("span", "bp-line", "🚂 " + match[0]);
      if (line) {
        const from = factoryPlan[line.from]?.title || line.from;
        const to = factoryPlan[line.to]?.title || line.to;
        pill.title = `Поезд ${match[0]} «${line.cargo}»: ${from} → ${to}, ${line.rate.toLocaleString("ru-RU")}/мин`;
        frag.append(pill, el("span", "bp-line-text", ` поезд «${line.cargo}», ${from} → ${to}`));
      } else frag.append(pill);
      last = match.index + match[0].length;
    }
    frag.append(String(text).slice(last));
    return frag;
  }

  function rateRow([id, rate], sign) {
    const row = el("span", "bp-rate", el("i", ""), icon(id, 18), el("span", "", label(id)), el("b", "", (sign || "") + fmt(rate, id)));
    row.querySelector("i").style.background = colorOfItem(id);
    return row;
  }

  const ids = order.filter(id => buildPlan[id] && factoryPlan[id]);
  const colorOf = id => factoryResources[factoryPlan[id].family]?.color || "#ff9b2f";

  // боковой список
  const nav = $("bp-nav");
  for (const phase of [1, 2, 3]) {
    const list = ids.filter(id => factoryPlan[id].phase === phase);
    if (!list.length) continue;
    nav.append(el("p", "bp-nav-phase", `Этап ${phase}`));
    for (const id of list) {
      const link = el("a", "bp-nav-link", el("i", ""), factoryPlan[id].title, el("small", "", String(buildPlan[id].blocks.reduce((s, b) => s + b.count, 0))));
      link.href = "#" + id;
      link.dataset.id = id;
      link.querySelector("i").style.background = colorOf(id);
      nav.append(link);
    }
  }

  // Узлы схемы раскладываются по стадиям: приём → первые цехи → следующие → отгрузка.
  function layoutNodes(plan) {
    const nodes = [];
    plan.inputs.forEach(input => nodes.push({ kind: "in", data: input, makes: new Map([[input.item, input.rate]]), uses: new Map() }));
    plan.blocks.forEach((block, index) => nodes.push({ kind: "block", data: block, index,
      makes: new Map(block.makes), uses: new Map(block.uses || []) }));
    plan.outputs.forEach(output => nodes.push({ kind: "out", data: output, makes: new Map(), uses: new Map(output.items) }));
    const links = [];
    for (const target of nodes) {
      for (const [item, rate] of target.uses) {
        for (const source of nodes) {
          if (source === target || source.kind === "out" || !source.makes.has(item)) continue;
          if (source.kind === "block" && target.kind === "block" && source.index > target.index && source.uses.has(item)) continue;
          links.push({ source, target, item, rate });
        }
      }
    }
    // много грузов от цеха к одной станции отгрузки рисуем одним жгутом
    const pairs = new Map();
    for (const link of links) if (link.target.kind === "out" && link.source.kind === "block") {
      const key = nodes.indexOf(link.source) + ">" + nodes.indexOf(link.target);
      if (!pairs.has(key)) pairs.set(key, []);
      pairs.get(key).push(link);
    }
    for (const group of pairs.values()) if (group.length > 3) {
      for (const link of group) links.splice(links.indexOf(link), 1);
      links.push({ source: group[0].source, target: group[0].target, item: "__bundle", count: group.length });
    }
    for (const node of nodes) node.depth = node.kind === "in" ? 0 : 1;
    for (let pass = 0; pass < nodes.length; pass++) {
      let changed = false;
      for (const { source, target } of links) {
        if (target.kind !== "block" || source.kind !== "block" || source.index >= target.index) continue;
        if (target.depth < source.depth + 1) { target.depth = source.depth + 1; changed = true; }
      }
      if (!changed) break;
    }
    const last = Math.max(...nodes.filter(n => n.kind === "block").map(n => n.depth)) + 1;
    for (const node of nodes) if (node.kind === "out") node.depth = last;
    // внутри колонки — по средней высоте источников, чтобы линии меньше пересекались
    const columns = [];
    for (let depth = 0; depth <= last; depth++) {
      const column = nodes.filter(n => n.depth === depth);
      if (depth > 0) {
        const rank = node => {
          const from = links.filter(l => l.target === node && l.source.depth < depth).map(l => l.source.order);
          return from.length ? from.reduce((a, b) => a + b, 0) / from.length : 999;
        };
        column.forEach(node => { node.rank = rank(node); });
        if (depth === last) column.sort((a, b) => a.rank - b.rank);
      }
      column.forEach((node, index) => { node.order = index; });
      columns.push(column);
    }
    return { nodes, links, columns };
  }

  function renderNode(node) {
    if (node.kind === "in") {
      const input = node.data;
      return el("div", "bp-node bp-station", icon(input.item, 28),
        el("div", "", el("strong", "", input.station), el("span", "", name(input.item)), el("small", "", `${fmt(input.rate, input.item)}/мин · `, rich(input.via))));
    }
    if (node.kind === "out") {
      const output = node.data;
      return el("div", "bp-node bp-station bp-ship",
        el("div", "bp-ship-icons", ...output.items.map(([item]) => icon(item, 24))),
        el("div", "", el("strong", "", output.station), el("div", "bp-ship-items", ...output.items.map(row => rateRow(row))), el("small", "", "→ ", rich(output.to))));
    }
    const block = node.data;
    const body = el("div", "bp-io");
    if (block.uses?.length) body.append(el("div", "bp-uses", ...block.uses.map(row => rateRow(row, "−"))));
    body.append(el("div", "bp-makes", ...block.makes.map(row => rateRow(row, "+"))));
    return el("div", "bp-node bp-block",
      el("div", "bp-block-head", icon(block.machine, 34),
        el("div", "", el("strong", "", block.title), el("span", "", `${name(block.machine)} × ${block.count}`))),
      body, el("small", "bp-note", rich(block.note)));
  }

  const root = $("bp-list");
  let boards = [];
  // Рисуем только один район: остальные строятся при клике, чтобы не грузить браузер.
  function show(id) {
    if (!buildPlan[id]) id = ids[0];
    root.replaceChildren();
    boards = [];
    const district = factoryPlan[id];
    const plan = buildPlan[id];
    const section = el("section", "metal-panel bp-district");
    section.id = id;
    section.style.setProperty("--accent", colorOf(id));
    const machines = new Map();
    for (const block of plan.blocks) machines.set(block.machine, (machines.get(block.machine) || 0) + block.count);
    const summary = el("div", "bp-summary");
    for (const [machine, count] of machines) summary.append(el("span", "bp-chip", icon(machine, 22), el("b", "", "× " + count), el("span", "", name(machine))));
    summary.append(el("span", "bp-chip bp-power", "⚡ " + plan.power));
    if (id === "build") {
      const link = el("a", "bp-chip", "Схема планировки →");
      link.href = "build-yard.html";
      summary.append(link);
    }
    section.append(el("header", "bp-head",
      el("div", "", el("p", "bp-kind", `${district.kind} · этап ${district.phase}`), el("h2", "", district.title), el("p", "bp-short", district.short)),
      summary));

    const layout = layoutNodes(plan);
    const stage = el("div", "bp-stage");
    const svg = document.createElementNS(SVG, "svg");
    svg.classList.add("bp-wires");
    stage.append(svg);
    const titles = ["Приём"];
    for (let depth = 1; depth < layout.columns.length - 1; depth++) titles.push(layout.columns.length > 3 ? `Цехи · ступень ${depth}` : "Цехи");
    titles.push("Отгрузка");
    layout.columns.forEach((column, depth) => {
      const col = el("div", "bp-col", el("p", "bp-col-title", titles[depth]));
      if (!column.length && depth === 0) col.append(el("p", "bp-empty", "Ничего не принимает: добыча из залежи"));
      for (const node of column) {
        node.el = renderNode(node);
        col.append(node.el);
      }
      stage.append(col);
    });
    const scroller = el("div", "bp-board", stage);
    section.append(scroller);

    const used = [...new Set(layout.links.map(link => link.item))];
    const legend = el("div", "bp-legend", ...used.map(item => {
      const chip = el("span", "", el("i", ""), label(item));
      chip.querySelector("i").style.background = colorOfItem(item);
      return chip;
    }));
    section.append(legend);
    const steps = el("ol", "bp-order", ...plan.order.map(text => el("li", "", rich(text))));
    section.append(el("div", "bp-foot", el("h3", "", "Порядок стройки"), steps));
    root.append(section);
    const board = { stage, svg, layout, sel: null };
    // клик по плитке: видны только её линии и соседние плитки, остальное притушено; повторный клик или клик по пустому месту — снять
    layout.nodes.forEach((node, i) => node.el.addEventListener("click", event => {
      event.stopPropagation();
      board.sel = board.sel === i ? null : i;
      focus(board);
    }));
    scroller.addEventListener("click", () => { if (board.sel !== null) { board.sel = null; focus(board); } });
    boards.push(board);
    nav.querySelectorAll(".bp-nav-link").forEach(link => link.classList.toggle("active", link.dataset.id === id));
    document.title = district.title + " · Застройка · Factorio";
    requestAnimationFrame(rewire);
  }

  // Линии: каждая — свой цвет груза, подпись «груз · в минуту» у выхода, вертикальная полоса в просвете между колонками.
  function focus({ stage, svg, layout, sel }) {
    stage.classList.toggle("bp-focus", sel !== null);
    const index = new Map(layout.nodes.map((node, i) => [node, i]));
    const near = new Set([sel]);
    const lit = new Set();
    for (const link of layout.links) {
      const s = index.get(link.source), t = index.get(link.target);
      if (s === sel || t === sel) { near.add(s); near.add(t); lit.add(s + ":" + link.item); }
    }
    layout.nodes.forEach((node, i) => {
      node.el.classList.toggle("bp-on", sel !== null && near.has(i));
      node.el.classList.toggle("bp-sel", i === sel);
    });
    const wires = svg.firstChild;
    svg.querySelectorAll("[data-t]").forEach(e => {
      const on = sel !== null && (+e.dataset.s === sel || +e.dataset.t === sel);
      e.classList.toggle("bp-on", on);
      if (on && wires) wires.append(e);
    });
    svg.querySelectorAll("g[data-item]").forEach(g => g.classList.toggle("bp-on", lit.has(g.dataset.s + ":" + g.dataset.item)));
  }

  function wire(board) {
    const { stage, svg, layout } = board;
    const box = stage.getBoundingClientRect();
    if (!box.width) return;
    svg.setAttribute("width", stage.scrollWidth);
    svg.setAttribute("height", stage.scrollHeight);
    svg.replaceChildren();
    const rect = node => {
      const r = node.el.getBoundingClientRect();
      return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top };
    };
    const colLeft = layout.columns.map(column => Math.min(...column.map(n => rect(n).l), Infinity));
    const colRight = layout.columns.map(column => Math.max(...column.map(n => rect(n).r), -Infinity));
    // точки выхода и входа: по одной на каждый груз, равномерно по краю карточки
    const port = (node, side, item) => {
      const list = [...new Set(layout.links.filter(l => (side === "out" ? l.source : l.target) === node).map(l => l.item))];
      const r = rect(node);
      const top = r.t + 20;
      const span = Math.max(r.b - 14 - top, 0);
      const i = list.indexOf(item);
      return list.length === 1 ? Math.min(r.t + 30, (r.t + r.b) / 2) : top + span * i / (list.length - 1);
    };
    // полосы в просвете перед колонкой назначения
    const lanes = new Map();
    const laneX = (depth, item, target) => {
      const key = depth + ":" + item + ":" + (target ? target.depth : "");
      if (!lanes.has(depth)) lanes.set(depth, []);
      const list = lanes.get(depth);
      if (!list.includes(key)) list.push(key);
      const gapLeft = colRight[depth - 1] ?? 0;
      const gapRight = colLeft[depth];
      const k = list.indexOf(key);
      return gapRight - 18 - (k % 8) * 11 > gapLeft + 8 ? gapRight - 18 - (k % 8) * 11 : (gapLeft + gapRight) / 2;
    };
    const wiresLayer = document.createElementNS(SVG, "g");
    const labelLayer = document.createElementNS(SVG, "g");
    svg.append(wiresLayer, labelLayer);
    const labelled = new Set();
    const sorted = [...layout.links].sort((a, b) => a.target.depth - b.target.depth || a.source.depth - b.source.depth);
    for (const link of sorted) {
      const { source, target, item } = link;
      const color = colorOfItem(item);
      const a = rect(source);
      const b = rect(target);
      const y1 = port(source, "out", item);
      const y2 = port(target, "in", item);
      const path = document.createElementNS(SVG, "path");
      let d;
      if (target.depth > source.depth) {
        const x = laneX(target.depth, item, source);
        d = `M${a.r} ${y1} H${x} V${y2} H${b.l - 6}`;
        const arrow = document.createElementNS(SVG, "path");
        arrow.setAttribute("d", `M${b.l - 7} ${y2 - 4} L${b.l - 1} ${y2} L${b.l - 7} ${y2 + 4} Z`);
        arrow.setAttribute("fill", color);
        arrow.dataset.s = layout.nodes.indexOf(source);
        arrow.dataset.t = layout.nodes.indexOf(target);
        wiresLayer.append(arrow);
      } else {
        // обратная или в той же колонке — петля справа от колонки
        const x = (colRight[source.depth] ?? a.r) + 14 + (lanes.get("loop" + source.depth)?.length || 0) * 8;
        lanes.set("loop" + source.depth, [...(lanes.get("loop" + source.depth) || []), item]);
        d = `M${a.r} ${y1} H${x} V${y2} H${b.r + 6}`;
        path.setAttribute("stroke-dasharray", "5 4");
      }
      path.setAttribute("d", d);
      path.setAttribute("stroke", color);
      path.classList.add("bp-wire");
      path.dataset.s = layout.nodes.indexOf(source);
      path.dataset.t = layout.nodes.indexOf(target);
      const title = document.createElementNS(SVG, "title");
      title.textContent = `${name(item)}: ${source.kind === "in" ? source.data.station : source.data.title ?? ""} → ${target.data.title ?? target.data.station}`;
      path.append(title);
      wiresLayer.append(path);
      // подпись — у выхода источника, один раз на груз
      const labelKey = layout.nodes.indexOf(source) + ":" + item;
      if (labelled.has(labelKey)) continue;
      labelled.add(labelKey);
      const rate = source.makes.get(item);
      const bundle = item === "__bundle" ? `${link.count} предметов` : null;
      const g = document.createElementNS(SVG, "g");
      g.dataset.s = layout.nodes.indexOf(source);
      g.dataset.item = item;
      const text = document.createElementNS(SVG, "text");
      text.textContent = bundle || `${label(item)} · ${fmt(rate, item)}`;
      text.setAttribute("x", a.r + 10);
      text.setAttribute("y", y1 - 6);
      text.setAttribute("fill", color);
      g.append(text);
      labelLayer.append(g);
      const room = (colLeft[source.depth + 1] ?? a.r + 200) - a.r - 30;
      let w = text.getComputedTextLength();
      if (w > room && !bundle) {
        text.textContent = `${label(item)}`.slice(0, 14) + " · " + fmt(rate, item);
        w = text.getComputedTextLength();
      }
      if (w > room && !bundle) {
        text.textContent = fmt(rate, item);
        w = text.getComputedTextLength();
      }
      const bg = document.createElementNS(SVG, "rect");
      bg.setAttribute("x", a.r + 6);
      bg.setAttribute("y", y1 - 18);
      bg.setAttribute("width", w + 8);
      bg.setAttribute("height", 15);
      bg.setAttribute("rx", 3);
      bg.setAttribute("stroke", color);
      g.prepend(bg);
    }
    focus(board);
  }
  const rewire = () => boards.forEach(wire);
  addEventListener("resize", rewire);
  addEventListener("load", rewire);
  document.fonts?.ready.then(rewire);
  requestAnimationFrame(rewire);
  let pending = 0;
  root.addEventListener("load", () => { clearTimeout(pending); pending = setTimeout(rewire, 150); }, true);

  // вкладки: район берётся из адреса (#oil), клик по списку меняет адрес
  const current = () => decodeURIComponent(location.hash.slice(1));
  addEventListener("hashchange", () => {
    show(current());
    const top = $("bp-list").getBoundingClientRect().top + scrollY - 16;
    if (scrollY > top) scrollTo({ top });
  });
  show(current());

  const total = ids.reduce((sum, id) => sum + buildPlan[id].blocks.reduce((s, b) => s + b.count, 0), 0);
  $("bp-total").textContent = `${ids.length} районов · ${total.toLocaleString("ru-RU")} зданий`;
})();
