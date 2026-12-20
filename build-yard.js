"use strict";

// Схема планировки «Стройсклада»: три сквозных ж/д пути вдоль всего района, у каждого ресурса своя станция 1–3.
// Между путями — два ряда цехов «улицами»: ряд берёт грузы с лент по обе стороны.
// Расходы — из buildPlan.build; здесь только раскладка (в клетках игры) и правила доставки.
(() => {
  const $ = id => document.getElementById(id);
  const SVG = "http://www.w3.org/2000/svg";
  const plan = buildPlan.build;
  const items = new Map(factorioCatalog.items.map(item => [item.id, item]));
  const name = id => items.get(id)?.name || id;
  const fmt = n => (n >= 1000 ? Math.round(n).toLocaleString("ru-RU") : n > 0 && n < 0.1 ? String(Number(n.toPrecision(1))) : String(Math.round(n * 10) / 10)).replace(".", ",");
  const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);

  // ---------- правила ----------
  const S = 12;                       // пикселей на клетку
  const TRAIN = 28;                   // поезд 1–3: 4 × 7 клеток
  const STATION_GAP = 3;              // светофоры между станциями
  const TRAIN_SLOTS = 40 * 3;
  const FLUID_TRAIN = 100000;
  const BELT = 900;                   // жёлтая лента в минуту, 450 на дорожку
  const ROBOT_BELOW = 1;              // меньше 1/мин — роботами, ленту не тянем

  // три пути сверху вниз; станции — по ресурсу, погрузка в восточном конце
  const lines = [
    { id: "L1", title: "Путь 1 · плиты и жидкости", items: ["copper-plate", "stone-brick", "iron-ore", "water", "lubricant"], load: [] },
    { id: "L2", title: "Путь 2 · металл и двигатели", items: ["iron-plate", "steel-plate", "stone", "engine-unit", "electric-engine-unit"], load: ["Рельсы +"] },
    { id: "L3", title: "Путь 3 · схемы", items: ["electronic-circuit", "advanced-circuit", "processing-unit", "battery"], load: ["Стройгрузы +"] }
  ];
  // ряды цехов: ряд 1 между путями 1 и 2, ряд 2 — между 2 и 3
  const rowsPlan = [
    { id: "R1", above: "L1", below: "L2", blocks: ["Шестерни, трубы, кабель", "Ленты и манипуляторы", "Бетон и засыпка", "Ядерное и ракетное", "Железобетон", "Надземные рельсы"] },
    { id: "R2", above: "L2", below: "L3", blocks: ["Железные пруты", "Трубы, помпы, резервуары", "Станции, светофоры, составы", "Сундуки", "Здания производства",
      "Комбинаторы, лампы, дисплеи", "Опоры, подстанции, накопители", "Рельсы"] }
  ];
  // полуфабрикаты: на какую сторону своего ряда цех кладёт ленту
  const outSide = { "iron-gear-wheel": "below", pipe: "below", "copper-cable": "below", "iron-stick": "above", concrete: "above" };
  const direct = { "refined-concrete": "манипулятор из соседнего цеха", "decider-combinator": "внутри цеха" };

  const colors = {
    "iron-plate": "#b9c4cf", "steel-plate": "#8fa3b8", stone: "#a8977a", "electronic-circuit": "#6bbf6b", "advanced-circuit": "#e05a5a",
    "copper-plate": "#e0a060", "stone-brick": "#c9a27a", "iron-stick": "#d0c8b8", "iron-gear-wheel": "#9aa3ad", pipe: "#7f8fa0",
    "copper-cable": "#f0b878", concrete: "#a8a8a0", water: "#4a9be0", lubricant: "#7fd37f", rail: "#ffb347", "iron-ore": "#7d9bb5",
    "engine-unit": "#c89a5a", "electric-engine-unit": "#5ab0c8", "processing-unit": "#4a8be0", battery: "#a6c86b"
  };
  const color = id => colors[id] || "#ff9b2f";
  const shortName = { "iron-plate": "Железо", "steel-plate": "Сталь", stone: "Камень", "electronic-circuit": "Зелёные", "advanced-circuit": "Красные",
    "copper-plate": "Медь", "stone-brick": "Кирпич", "iron-stick": "Пруты", "iron-gear-wheel": "Шестерни", pipe: "Трубы", "copper-cable": "Кабель",
    concrete: "Бетон", water: "Вода", lubricant: "Смазка", rail: "Рельсы", "iron-ore": "Руда", "engine-unit": "Двигатели",
    "electric-engine-unit": "Электродвиг.", "processing-unit": "Синие", battery: "Аккумуляторы" };
  const short = id => shortName[id] || name(id);
  const isFluid = id => !!items.get(id)?.fluid;

  // ---------- ряды и источники ----------
  const lineOfItem = new Map();
  lines.forEach(l => l.items.forEach(i => lineOfItem.set(i, l)));
  const blockByTitle = new Map(plan.blocks.map(b => [b.title, b]));
  const rows = rowsPlan.map(r => ({ ...r, list: r.blocks.map(t => blockByTitle.get(t)).filter(Boolean) }));
  const leftovers = plan.blocks.filter(b => !rows.some(r => r.list.includes(b)));
  rows[1].list.push(...leftovers);
  const rowOfBlock = new Map();
  rows.forEach(r => r.list.forEach(b => rowOfBlock.set(b.title, r)));

  // откуда цех берёт каждый вход: лента своей «улицы», полуфабрикат соседа или роботы
  const sideOf = (row, lineId) => row.above === lineId ? "above" : row.below === lineId ? "below" : null;
  const producers = new Map();
  plan.blocks.forEach(b => (b.makes || []).forEach(([id]) => { if (outSide[id]) producers.set(id, b); }));
  function sourceOf(block, id, rate) {
    if (direct[id]) return { kind: "direct" };
    const row = rowOfBlock.get(block.title);
    const prod = producers.get(id);
    if (prod && prod !== block) {
      const prow = rowOfBlock.get(prod.title);
      if (prow === row && rate >= ROBOT_BELOW) return { kind: "belt", side: outSide[id], from: prod.title };
      return { kind: "robot", from: prod.title };
    }
    const line = lineOfItem.get(id);
    if (line) {
      const side = sideOf(row, line.id);
      if (side && (rate >= ROBOT_BELOW || isFluid(id))) return { kind: "belt", side, from: line.id };
      return { kind: "robot", from: line.id };
    }
    return { kind: "robot", from: "склад" };
  }

  // ---------- раскладка цехов по горизонтали ----------
  const MARGIN = 7;                         // слева подпись пути
  const X0 = MARGIN + 2;
  const BLOCK_H = 5;                         // манипулятор, автомат 3×3, манипулятор
  const blockW = b => b.count * 3 + 1;
  rows.forEach(r => {
    let x = X0;
    r.placed = r.list.map(b => { const p = { b, row: r, x, w: blockW(b) }; x += p.w + 2; return p; });
    r.end = x;
  });
  const placed = rows.flatMap(r => r.placed);

  // отводы: выходы-полуфабрикаты, затем входы с лент
  placed.forEach(p => {
    p.taps = [];
    p.robots = [];
    p.direct = [];
    (p.b.makes || []).forEach(([id, r]) => { if (outSide[id]) p.taps.push({ id, r, dir: "out", side: outSide[id] }); });
    (p.b.uses || []).forEach(([id, r]) => {
      const src = sourceOf(p.b, id, r);
      if (src.kind === "belt") p.taps.push({ id, r, dir: "in", side: src.side });
      else if (src.kind === "robot") p.robots.push([id, r, src.from]);
      else p.direct.push([id, r]);
    });
    ["above", "below"].forEach(side => {
      const list = p.taps.filter(t => t.side === side);
      const step = Math.min(1.6, (p.w - 1) / Math.max(1, list.length));
      list.forEach((t, i) => { t.x = p.x + 0.6 + step * (i + 0.5); });
    });
  });

  // «улицы»: ленты между путём и рядом цехов
  const strips = [
    { id: "L1s", line: "L1", row: rows[0], side: "above" },
    { id: "L2n", line: "L2", row: rows[0], side: "below" },
    { id: "L2s", line: "L2", row: rows[1], side: "above" },
    { id: "L3n", line: "L3", row: rows[1], side: "below" }
  ];
  strips.forEach(st => {
    const ids = new Map();
    st.row.placed.forEach(p => p.taps.filter(t => t.side === st.side).forEach(t => {
      const e = ids.get(t.id) || { id: t.id, uses: [], out: null };
      if (t.dir === "in") e.uses.push({ x: t.x, r: t.r, block: p.b.title }); else e.out = { x: t.x, r: t.r, block: p.b.title };
      ids.set(t.id, e);
    }));
    st.flows = [...ids.values()];
  });

  // ---------- станции вдоль путей ----------
  // желаемое место — у первого потребителя на соседних рядах; станции стоят подряд и не налезают друг на друга
  const firstUse = id => Math.min(...strips.flatMap(st => st.flows.filter(f => f.id === id).flatMap(f => f.uses.map(u => u.x))), Infinity);
  lines.forEach(l => {
    const wanted = l.items.map(id => {
      const fx = firstUse(id);
      return { id, want: Number.isFinite(fx) ? fx - TRAIN + 4 : Infinity };
    }).sort((a, b) => a.want - b.want);
    let cursor = MARGIN;
    l.stations = wanted.map(w => {
      const x = Math.max(cursor, Number.isFinite(w.want) ? w.want : cursor);
      cursor = x + TRAIN + STATION_GAP;
      const input = plan.inputs.find(i => i.item === w.id);
      return { id: w.id, x, rate: input ? input.rate : 0, via: input ? input.via : "", station: input ? input.station : "" };
    });
    l.cursor = cursor;
  });
  const stationOf = id => lines.flatMap(l => l.stations).find(s => s.id === id);

  // поток каждой ленты: источник (станция или цех), отводы, остаток
  strips.forEach(st => st.flows.forEach(f => {
    if (f.out) { f.startX = f.out.x; f.start = f.out.r; f.src = f.out.block; }
    else {
      const s = stationOf(f.id);
      f.startX = Math.min(Math.max(Math.min(...f.uses.map(u => u.x)) - 1, s.x + 1), s.x + TRAIN - 1);
      f.start = sum(f.uses, u => u.r);       // со станции на эту улицу уходит ровно расход ряда
      f.src = "станция «" + short(f.id) + " −»";
    }
    f.uses.sort((a, b) => Math.abs(a.x - f.startX) - Math.abs(b.x - f.startX));
    const xs = f.uses.map(u => u.x).concat([f.startX]);
    f.x1 = Math.min(...xs) - 0.3; f.x2 = Math.max(...xs) + 0.3;
    f.rest = f.start - sum(f.uses, u => u.r);
  }));
  // маленькие потоки — парами на одну ленту, по дорожке; жидкости — в трубы
  strips.forEach(st => {
    const solid = st.flows.filter(f => !isFluid(f.id));
    const belts = [];
    solid.filter(f => f.start > BELT / 2).forEach(f => belts.push([f]));
    const small = solid.filter(f => f.start <= BELT / 2).sort((a, b) => b.start - a.start);
    while (small.length) belts.push(small.splice(0, 2));
    st.flows.filter(f => isFluid(f.id)).forEach(f => belts.push([f]));
    st.belts = belts;
  });

  // ---------- геометрия по вертикали ----------
  // путь, 2 клетки манипуляторов и сундуков, ленты улицы, ряд цехов, ленты улицы, сундуки, следующий путь
  const Y = {};
  let y = 3;
  Y.L1 = y;
  const s1 = strips[0], s2 = strips[1], s3 = strips[2], s4 = strips[3];
  s1.y0 = Y.L1 + 2.6;
  rows[0].y = s1.y0 + s1.belts.length + 0.5;
  s2.y0 = rows[0].y + BLOCK_H + 0.5;
  Y.L2 = s2.y0 + s2.belts.length + 2.6;
  s3.y0 = Y.L2 + 2.6;
  rows[1].y = s3.y0 + s3.belts.length + 0.5;
  s4.y0 = rows[1].y + BLOCK_H + 0.5;
  Y.L3 = s4.y0 + s4.belts.length + 2.6;
  const H = Y.L3 + 4;

  // ---------- погрузка и склад ----------
  const rowEnd = Math.max(...rows.map(r => r.end));
  lines.forEach(l => {
    l.loads = l.load.map(title => {
      const x = Math.max(l.cursor, rowEnd + 2);
      l.cursor = x + TRAIN + STATION_GAP;
      return { title, x, out: plan.outputs.find(o => o.station === title) };
    });
  });
  const W = Math.max(...lines.map(l => l.cursor), rowEnd + 14) + 3;
  const STORE = { x: rows[0].end + 1, y: rows[0].y, h: BLOCK_H };
  STORE.w = Math.max(10, W - STORE.x - 2);

  // ---------- рисование ----------
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `0 0 ${W * S} ${H * S}`);
  svg.setAttribute("class", "yard-svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Схема стройсклада: три ж/д пути, станции по ресурсам, два ряда цехов");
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
  el("rect", { x: 0, y: 0, width: W * S, height: H * S, class: "yard-ground" });

  // поезд головой на восток; dir: 1 — разгрузка на юг, −1 — на север
  function train(x, yc, kind, g, sides) {
    for (let c = 0; c < 4; c++) {
      const cx = x + c * 7;
      const loco = c === 3;
      el("rect", { x: (cx + 0.3) * S, y: (yc - 0.75) * S, width: 6.4 * S, height: 1.5 * S, rx: 3,
        class: loco ? "yard-loco" : kind === "fluid" ? "yard-tank" : "yard-wagon" }, g);
      if (loco) continue;
      sides.forEach(dir => {
        for (let k = 0; k < 6; k++) {
          const ix = cx + 0.4 + k;
          el("rect", { x: ix * S, y: (yc + dir * 1.25 - 0.4) * S, width: 0.8 * S, height: 0.8 * S, class: kind === "fluid" ? "yard-pump" : "yard-ins" }, g);
          if (kind !== "fluid") el("rect", { x: ix * S, y: (yc + dir * 2.15 - 0.45) * S, width: 0.9 * S, height: 0.9 * S, class: kind === "robot" ? "yard-chest-robot" : "yard-chest" }, g);
        }
      });
    }
    el("rect", { x: (x + TRAIN + 0.1) * S, y: (yc - 1.1) * S, width: 0.6 * S, height: 0.6 * S, class: "yard-stop" }, g);
    el("rect", { x: (x - 1.2) * S, y: (yc - 1.3) * S, width: 0.5 * S, height: 0.5 * S, class: "yard-signal" }, g);
  }
  lines.forEach((l, li) => {
    const yc = Y[l.id];
    el("line", { x1: 0, y1: yc * S, x2: W * S, y2: yc * S, class: "yard-rail" });
    el("rect", { x: 0.2 * S, y: (yc - 0.7) * S, width: (MARGIN - 1) * S, height: 1.4 * S, rx: 3, class: "yard-line-tag" });
    const tt = text(0.6, yc + 0.35, "ПУТЬ " + l.id.slice(1) + " →", "yard-zone-title");
    tt.dataset.line = l.id;
    const labelY = li === 2 ? yc + 3.2 : yc - 1.8;
    l.stations.forEach(st => {
      const g = tag(el("g", { class: "yard-pocket" }), { station: st.id, item: st.id });
      const sides = strips.filter(s => s.line === l.id && s.flows.some(f => f.id === st.id && !f.out)).map(s => s.side === "above" ? 1 : -1);
      const robotOnly = !sides.length;
      const toward = li === 0 ? 1 : li === 2 ? -1 : 1;
      train(st.x, yc, isFluid(st.id) ? "fluid" : robotOnly ? "robot" : "solid", g, robotOnly ? [toward] : sides);
      text(st.x + TRAIN / 2, labelY, `«${short(st.id)} −» ${fmt(st.rate)}/мин`, "yard-station-label", g, "middle");
    });
    l.loads.forEach(ld => {
      const g = tag(el("g", { class: "yard-pocket load" }), { load: ld.title });
      const rail = ld.title === "Рельсы +";
      train(ld.x, yc, rail ? "solid" : "robot", g, [rail ? 1 : -1]);
      text(ld.x + TRAIN / 2, labelY, `«${ld.title}» погрузка`, "yard-station-label load", g, "middle");
    });
  });

  // ленты улиц
  const segLabels = [];
  strips.forEach(st => {
    st.belts.forEach((belt, bi) => {
      const by = st.y0 + bi;
      belt.forEach((f, k) => {
        const two = belt.length > 1;
        const off = two ? k * 0.44 + 0.06 : 0.14;
        const h = two ? 0.38 : 0.62;
        const g = tag(el("g", { class: "yard-lane" + (isFluid(f.id) ? " fluid" : "") }), { flow: st.id + ":" + f.id, item: f.id });
        el("rect", { x: f.x1 * S, y: (by + off) * S, width: Math.max(0.6, f.x2 - f.x1) * S, height: h * S, rx: 2,
          fill: color(f.id), class: "yard-belt" + (isFluid(f.id) ? " yard-pipe" : "") }, g);
        f.y = by + off + h / 2;
        let left = f.start, prev = f.startX;
        segLabels.push({ x: f.startX + 0.4 + k * 8, y: f.y, v: short(f.id) + " " + fmt(f.start), id: f.id, start: true });
        f.uses.forEach(u => {
          left -= u.r;
          if (Math.abs(u.x - prev) > 10 && Math.abs((u.x + prev) / 2 - f.startX) > 14 && left > 0.05) segLabels.push({ x: (u.x + prev) / 2 + 2, y: f.y, v: fmt(left), id: f.id });
          prev = u.x;
        });
      });
    });
  });

  // врезки от станции к её ленте
  strips.forEach(st => st.flows.filter(f => !f.out).forEach(f => {
    const yc = Y[st.line];
    const sy = st.side === "above" ? yc + 2.6 : yc - 2.6;
    const node = el("line", { x1: f.startX * S, y1: sy * S, x2: f.startX * S, y2: f.y * S, class: "yard-feed", stroke: color(f.id) });
    node.dataset.item = f.id;
  }));

  // цеха: автоматы в одну линию, манипуляторы к лентам с обеих сторон
  placed.forEach(p => {
    const y0 = p.row.y;
    const g = tag(el("g", { class: "yard-block" }), { block: p.b.title, item: (p.b.uses || []).concat(p.b.makes || []).map(([id]) => id).join(" ") });
    el("rect", { x: p.x * S, y: y0 * S, width: p.w * S, height: BLOCK_H * S, rx: 4, class: "yard-block-box" }, g);
    for (let i = 0; i < p.b.count; i++) el("rect", { x: (p.x + 0.6 + i * 3) * S, y: (y0 + 1.1) * S, width: 2.8 * S, height: 2.8 * S, rx: 2, class: "yard-machine" }, g);
    p.taps.forEach(t => {
      const st = strips.find(s => s.row === p.row && s.side === t.side);
      const f = st.flows.find(x => x.id === t.id);
      const edge = t.side === "above" ? y0 : y0 + BLOCK_H;
      const line = el("line", { x1: t.x * S, y1: edge * S, x2: t.x * S, y2: f.y * S, class: "yard-tap " + t.dir, stroke: color(t.id) }, g);
      line.dataset.item = t.id;
      el("circle", { cx: t.x * S, cy: f.y * S, r: 2.4, fill: color(t.id), class: "yard-tap-dot" }, g);
    });
    const max = Math.floor(p.w * 1.55);
    const title = p.b.title.length > max ? p.b.title.slice(0, Math.max(3, max - 1)) + "…" : p.b.title;
    text(p.x + 0.4, y0 + 2.85, title, "yard-block-title", g);
    text(p.x + p.w - 0.3, y0 + 4.65, "×" + p.b.count, "yard-block-count", g, "end");
    if (p.robots.length) el("circle", { cx: (p.x + p.w - 0.7) * S, cy: (y0 + 0.65) * S, r: 0.38 * S, class: "yard-robot-dot" }, g);
  });
  segLabels.forEach(s => {
    const t = text(s.x, s.y + 0.32, s.v, "yard-seg" + (s.start ? " start" : ""), svg, s.start ? "start" : "middle");
    t.dataset.item = s.id;
  });

  // рельсы — лентой к погрузке «Рельсы +» под путём 2
  const railBlock = placed.find(p => p.b.title === "Рельсы");
  const railLoad = lines[1].loads.find(l => l.title === "Рельсы +");
  if (railBlock && railLoad) {
    const yb = s3.y0 + s3.belts.length + 0.1;
    const tx = railLoad.x + 12;
    const g = tag(el("g", { class: "yard-lane" }), { item: "rail", load: "Рельсы +" });
    el("path", { d: `M${(railBlock.x + railBlock.w - 1.5) * S},${rows[1].y * S} V${yb * S} H${tx * S} V${(Y.L2 + 2.6) * S}`, class: "yard-feed thick", stroke: color("rail") }, g);
    text((railBlock.x + railBlock.w + tx) / 2, yb + 0.95, "рельсы 300/мин → вагоны", "yard-seg", g, "middle");
  }

  // склад роботов в конце ряда 1
  const store = tag(el("g", { class: "yard-store" }), { store: "1" });
  el("rect", { x: STORE.x * S, y: STORE.y * S, width: STORE.w * S, height: STORE.h * S, rx: 4, class: "yard-store-box" }, store);
  for (let k = 0; k * 4 < STORE.w - 3; k++) {
    el("rect", { x: (STORE.x + 1 + k * 4) * S, y: (STORE.y + 0.6) * S, width: 2 * S, height: 2 * S, class: "yard-roboport" }, store);
    el("rect", { x: (STORE.x + 3.2 + k * 4) * S, y: (STORE.y + 0.6) * S, width: 0.9 * S, height: 0.9 * S, class: "yard-chest-robot" }, store);
    el("rect", { x: (STORE.x + 3.2 + k * 4) * S, y: (STORE.y + 1.7) * S, width: 0.9 * S, height: 0.9 * S, class: "yard-chest-robot" }, store);
  }
  text(STORE.x + 0.5, STORE.y + 4.3, "склад роботов: готовое, мелкие и перекрёстные грузы", "yard-block-title", store);

  $("yard-board").append(svg);

  // ---------- подсказки ----------
  const info = $("yard-info");
  const li = (id, r, extra = "") => `<li><i style="background:${color(id)}"></i><span>${name(id)}</span><b>${fmt(r)}</b>${extra ? `<small>${extra}</small>` : ""}</li>`;
  const sideText = (row, side) => "лента у пути " + (side === "above" ? row.above : row.below).slice(1);
  const fromText = from => from.startsWith("L") ? "станции на пути " + from.slice(1) : from;
  function interval(id, rate) {
    const it = items.get(id);
    const payload = it?.fluid ? FLUID_TRAIN : (it?.stack || 50) * TRAIN_SLOTS;
    const min = payload / rate;
    return min > 600 ? "полный состав на 10+ ч — возить партией по запросу" : "состав раз в " + (min >= 120 ? fmt(min / 60) + " ч" : Math.round(min) + " мин");
  }
  function showBlock(title) {
    const p = placed.find(x => x.b.title === title);
    const b = p.b;
    const usesHtml = (b.uses || []).map(([id, r]) => {
      const t = p.taps.find(x => x.id === id && x.dir === "in");
      const rb = p.robots.find(x => x[0] === id);
      return li(id, r, t ? sideText(p.row, t.side) : rb ? "роботы · из " + fromText(rb[2]) : direct[id]);
    }).join("");
    const outText = id => outSide[id] ? "на ленту у пути " + (outSide[id] === "above" ? p.row.above : p.row.below).slice(1) : id === "rail" ? "лента к погрузке «Рельсы +»" : "сундук-поставщик";
    info.innerHTML = `<h3>${b.title}</h3><p class="yard-info-sub">${b.count} × сборочный автомат 2 в линию · ${p.w}×${BLOCK_H} клеток · ряд ${rows.indexOf(p.row) + 1}</p>
      <h4>Берёт</h4><ul>${usesHtml}</ul>
      <h4>Отдаёт</h4><ul>${(b.makes || []).map(([id, r]) => li(id, r, outText(id))).join("")}</ul>
      ${b.note ? `<p class="yard-info-note">${b.note}</p>` : ""}`;
  }
  function showFlow(key) {
    const [sid, id] = key.split(":");
    const st = strips.find(s => s.id === sid);
    const f = st.flows.find(x => x.id === id);
    info.innerHTML = `<h3>${isFluid(id) ? "Труба" : "Лента"} «${short(id)}»</h3>
      <p class="yard-info-sub">ряд ${rows.indexOf(st.row) + 1}, ${sideText(st.row, st.side)} · из: ${f.src} · ${fmt(f.start)}/мин${isFluid(id) ? "" : " · " + Math.round(f.start / (BELT / 2) * 100) + "% дорожки жёлтой"} · ${Math.round(f.x2 - f.x1)} клеток</p>
      <ul>${f.uses.map(u => li(id, u.r, u.block)).join("")}${f.rest > 0.3 ? li(id, f.rest, "остаток — в склад") : ""}</ul>`;
  }
  function showStation(id) {
    const s = stationOf(id);
    const l = lineOfItem.get(id);
    const parts = strips.flatMap(st => st.flows.filter(f => f.id === id && !f.out).map(f => `лентой ${fmt(f.start)} на ряд ${rows.indexOf(st.row) + 1}`));
    const robo = placed.flatMap(p => p.robots.filter(r => r[0] === id && r[2] === l.id).map(r => `${p.b.title} ${fmt(r[1])}`));
    info.innerHTML = `<h3>«${s.station || short(id) + " −"}» · ${name(id)}</h3><p class="yard-info-sub">путь ${l.id.slice(1)} · ${fmt(s.rate)}/мин · ${s.via} · ${interval(id, s.rate)}</p>
      <ul>${parts.map(t => `<li><i style="background:${color(id)}"></i><span>${t}</span></li>`).join("")}
      ${robo.length ? `<li><i class="k-robot"></i><span>роботами: ${robo.join(", ")}</span></li>` : ""}</ul>
      <p class="yard-info-note">Поезд 1–3 только с этим грузом. Станции стоят на пути подряд, поезда идут на восток. Перед каждой станцией проходной светофор: поезд к дальней станции ждёт внутри района, а не на кольце.</p>`;
  }
  function showLoad(title) {
    const o = plan.outputs.find(x => x.station === title);
    info.innerHTML = `<h3>«${title}»</h3><p class="yard-info-sub">${o ? o.items.map(([id, r]) => name(id) + " " + fmt(r)).join(", ") + " · " + o.to : ""}</p>
      <p class="yard-info-note">${title === "Рельсы +" ? "Лента из цеха рельсов вдоль улицы пути 2, манипуляторы прямо в вагоны. " + interval("rail", 300) + "." : "Сундуки-запросчики у вагонов, роботы приносят со склада: ленты, манипуляторы, опоры, рельсы. Лимит поездов 1."}</p>`;
  }
  svg.addEventListener("mouseover", e => {
    const g = e.target.closest("[data-block],[data-flow],[data-station],[data-load],[data-store]");
    if (!g) return;
    if (g.dataset.block) showBlock(g.dataset.block);
    else if (g.dataset.flow) showFlow(g.dataset.flow);
    else if (g.dataset.station) showStation(g.dataset.station);
    else if (g.dataset.load) showLoad(g.dataset.load);
    else info.innerHTML = `<h3>Склад роботов</h3><p class="yard-info-sub">Робопорты и сундуки-поставщики с лимитом; у каждого цеха свой выходной сундук</p>
      <ul>${plan.outputs.filter(o => o.station.startsWith("Склад")).map(o => `<li><span>${o.station.replace("Склад: ", "")}</span><b>${o.items.length} поз.</b></li>`).join("")}</ul>`;
  });

  // ---------- подсветка предмета ----------
  const chips = $("yard-legend");
  const legendItems = [...new Set(lines.flatMap(l => l.items).concat(Object.keys(outSide), ["rail"]))];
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
  const allStations = lines.flatMap(l => l.stations);
  const nBelts = sum(strips, s => s.belts.filter(b => !isFluid(b[0].id)).length);
  $("yard-total").textContent = `Площадка ≈ ${Math.round(W)}×${Math.round(H)} клеток · 3 пути · ${allStations.length} станций разгрузки и ${sum(lines, l => l.loads.length)} погрузки · ${sum(plan.blocks, b => b.count)} автоматов · ${nBelts} лент на улицах · ${plan.power}`;

  const tr = cells => `<tr>${cells.map(c => `<td>${c}</td>`).join("")}</tr>`;
  const dot = id => `<i class="yard-dot" style="background:${color(id)}"></i>`;
  $("yard-unload").innerHTML = lines.map(l => l.stations.map((s, k) => {
    const where = strips.flatMap(st => st.flows.filter(f => f.id === s.id && !f.out).map(f => "ряд " + (rows.indexOf(st.row) + 1)));
    const robo = placed.some(p => p.robots.some(r => r[0] === s.id && r[2] === l.id));
    return tr([k ? "" : `<b>путь ${l.id.slice(1)}</b>`, dot(s.id) + name(s.id), fmt(s.rate), s.via, interval(s.id, s.rate),
      where.join(", ") + (robo ? (where.length ? " + " : "") + "роботы" : "")]);
  }).join("")).join("");
  $("yard-bus").innerHTML = strips.map(st => st.belts.map((belt, bi) => belt.map((f, k) => tr([
    !bi && !k ? `<b>ряд ${rows.indexOf(st.row) + 1}, у пути ${st.line.slice(1)}</b>` : "",
    dot(f.id) + name(f.id) + (belt.length > 1 ? ` <small>(дорожка ${k + 1})</small>` : ""), fmt(f.start),
    isFluid(f.id) ? "труба" : Math.round(f.start / (belt.length > 1 ? BELT / 2 : BELT) * 100) + "%",
    Math.round(f.x2 - f.x1), f.src + " → " + f.uses.map(u => u.block).join(" → ")])).join("")).join("")).join("");
  const robotRows = new Map();
  placed.forEach(p => p.robots.forEach(([id, r, from]) => {
    const e = robotRows.get(id) || { r: 0, from, to: [] };
    e.r += r; e.to.push(p.b.title); robotRows.set(id, e);
  }));
  $("yard-robot").innerHTML = [...robotRows].map(([id, e]) => tr([dot(id) + name(id), fmt(e.r), fromText(e.from) + " → " + e.to.join(", ")])).join("");
  $("yard-load").innerHTML = plan.outputs.map(o => tr([`<b>${o.station}</b>`, o.items.map(([id, r]) => `${name(id)} ${fmt(r)}`).join(", "), o.to])).join("");
})();
