#!/usr/bin/env node
"use strict";

// MCP-сервер «factorio-planner»: отвечает AI-агенту на вопросы о проекте «Рельсовая фабрика».
// Протокол: JSON-RPC 2.0 по stdio, одно сообщение на строку (MCP stdio transport). Зависимостей нет.
// Запуск: node mcp/server.cjs   ·   Проверка: node mcp/selftest.cjs

const fs = require("node:fs");
const path = require("node:path");
const { load, trainCount, lineId, normalize, ROOT, PHASE_NAMES } = require("./data.cjs");

const KB_DIR = path.join(ROOT, "kb");
const SERVER_INFO = { name: "factorio-planner", version: "1.0.0" };
const PROTOCOL_FALLBACK = "2025-06-18";

let data = load();
const fmt = n => typeof n === "number" ? Math.round(n * 100) / 100 : n;
const itemName = id => data.items.get(id)?.name || data.catalog.other[id] || ({ electricity: "Электричество", research: "Исследования", heat: "Тепло" })[id] || id;
const distTitle = id => data.factoryPlan[id]?.title || id;

// ───────────────────────── поиск сущностей ─────────────────────────

function resolveDistrict(query) {
  const q = normalize(query);
  if (data.factoryPlan[query]) return query;
  const entries = Object.entries(data.factoryPlan);
  const exact = entries.find(([id, d]) => normalize(id) === q || normalize(d.title) === q);
  if (exact) return exact[0];
  const station = Object.entries(data.map.stationNames).find(([, name]) => normalize(name).includes(q));
  if (station && data.factoryPlan[station[0]]) return station[0];
  const partial = entries.find(([, d]) => normalize(d.title).includes(q) || normalize(d.short).includes(q) || normalize(d.kind) === q);
  return partial?.[0];
}

// Разговорные названия поверх catalogAliases из item-routes.js.
const EXTRA_ALIASES = {
  "automation-science-pack": ["красная наука", "красные пакеты", "красный пакет"],
  "logistic-science-pack": ["зелёная наука", "зелёные пакеты", "зелёный пакет"],
  "military-science-pack": ["серая наука", "чёрная наука", "военная наука"],
  "chemical-science-pack": ["синие пакеты"], "production-science-pack": ["фиолетовые пакеты"],
  "utility-science-pack": ["жёлтые пакеты"], "space-science-pack": ["белая наука", "космическая наука"],
  "low-density-structure": ["лдс", "lds", "конструкция малой плотности"], "plastic-bar": ["пластик"],
  "electric-engine-unit": ["электродвигатель"], "engine-unit": ["двигатель"], "stone-brick": ["кирпич"],
  "petroleum-gas": ["газ", "петрогаз"], "uranium-fuel-cell": ["твэл", "топливная ячейка"]
};

function findItems(query, limit = 10) {
  const q = normalize(query);
  if (!q) return [];
  const scored = [];
  for (const item of data.catalog.items) {
    const aliases = [...(data.catalogAliases[item.id] || []), ...(EXTRA_ALIASES[item.id] || [])];
    const fields = [item.id, item.name, item.en, ...aliases].map(normalize);
    let score = 0;
    if (fields.some(f => f === q)) score = 100;
    else if (fields.some(f => f.startsWith(q))) score = 60;
    else if (fields.some(f => f.includes(q))) score = 30;
    else if (q.split(/\s+/).every(w => fields.some(f => f.includes(w)))) score = 15;
    if (!score) continue;
    if (item.base) score += 5;
    if (data.producedBy.has(item.id)) score += 2;
    scored.push([score, item]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(([, item]) => item);
}

function resolveItem(query) {
  if (data.items.has(query)) return query;
  return findItems(query, 1)[0]?.id;
}

// ───────────────────────── описания ─────────────────────────

function lineSummary(s) {
  const batch = s.batch ?? s.payload;
  return {
    line: "Л" + s.id, phase: s.phase, cargo: s.cargo, cargo_item: data.fleetCargoItems[s.id],
    from: s.from, from_title: distTitle(s.from), to: s.to, to_title: distTitle(s.to),
    rate_per_min: s.rate, round_trip_min: s.minutes, payload: s.payload, batch,
    trains: trainCount(s.rate, s.minutes, batch), fluid: !!s.fluid, on_demand: !!s.onDemand, note: s.note
  };
}

function recipeSummary(r) {
  return {
    id: r.id, name: r.name, seconds: r.seconds, kind: r.kind, edition: r.edition,
    inputs: r.inputs.map(([id, n]) => ({ id, name: itemName(id), amount: n })),
    outputs: r.outputs.map(([id, n]) => ({ id, name: itemName(id), amount: n })),
    machines: r.machines.map(id => ({ id, name: itemName(id) })),
    locations: r.locations
  };
}

function districtInfo(id) {
  const d = data.factoryPlan[id];
  const b = data.buildPlan[id];
  return {
    id, title: d.title, kind: d.kind, short: d.short, phase: d.phase, phase_name: PHASE_NAMES[d.phase],
    family: d.family, family_label: data.factoryResources[d.family]?.label, rail_station: data.map.stationNames[id],
    map_position: { x: d.x, y: d.y }, junction: data.map.junctions[id],
    incoming: d.incoming, equipment: d.equipment, outgoing: d.outgoing, checkpoint: d.checkpoint,
    items: { makes: (data.itemDistricts[id]?.makes || []).map(i => ({ id: i, name: itemName(i) })),
      uses: (data.itemDistricts[id]?.uses || []).map(i => ({ id: i, name: itemName(i) })) },
    flows_in: data.factoryFlows.filter(f => f.to === id).map(f => ({ from: f.from, from_title: distTitle(f.from), label: f.label, kind: f.kind, items: data.itemsByDistrictLink[f.from + ":" + id] })),
    flows_out: data.factoryFlows.filter(f => f.from === id).map(f => ({ to: f.to, to_title: distTitle(f.to), label: f.label, kind: f.kind, items: data.itemsByDistrictLink[id + ":" + f.to] })),
    lines_in: data.fleetPlan.filter(s => s.to === id).map(lineSummary),
    lines_out: data.fleetPlan.filter(s => s.from === id).map(lineSummary),
    build: b && {
      power: b.power,
      inputs: b.inputs.map(i => ({ ...i, name: itemName(i.item) })),
      blocks: b.blocks.map(bl => ({ title: bl.title, machine: bl.machine, machine_name: itemName(bl.machine), count: bl.count,
        uses: (bl.uses || []).map(([i, r]) => ({ id: i, name: itemName(i), per_min: r })),
        makes: (bl.makes || []).map(([i, r]) => ({ id: i, name: itemName(i), per_min: r })), note: bl.note })),
      outputs: b.outputs.map(o => ({ station: o.station, to: o.to, items: o.items.map(([i, r]) => ({ id: i, name: itemName(i), per_min: r })) })),
      order: b.order
    }
  };
}

function itemInfo(id) {
  const item = data.items.get(id);
  const districtsMaking = Object.entries(data.itemDistricts).filter(([, v]) => v.makes?.includes(id)).map(([k]) => ({ id: k, title: distTitle(k) }));
  const districtsUsing = Object.entries(data.itemDistricts).filter(([, v]) => v.uses?.includes(id)).map(([k]) => ({ id: k, title: distTitle(k) }));
  const links = Object.entries(data.itemsByDistrictLink).filter(([, v]) => v.includes(id)).map(([k]) => {
    const [from, to] = k.split(":");
    return { from, from_title: distTitle(from), to, to_title: distTitle(to) };
  });
  const lines = data.fleetPlan.filter(s => data.fleetCargoItems[s.id] === id).map(lineSummary);
  const buildMentions = [];
  for (const [dist, b] of Object.entries(data.buildPlan)) {
    for (const bl of b.blocks) {
      const made = (bl.makes || []).find(([i]) => i === id);
      const used = (bl.uses || []).find(([i]) => i === id);
      if (made || used || bl.machine === id) buildMentions.push({ district: dist, title: distTitle(dist), block: bl.title, machine: bl.machine, count: bl.count, makes_per_min: made?.[1], uses_per_min: used?.[1] });
    }
  }
  return {
    ...item, aliases: [...(data.catalogAliases[id] || []), ...(EXTRA_ALIASES[id] || [])],
    recipes_producing: (data.producedBy.get(id) || []).filter(r => r.kind !== "recycling").map(recipeSummary),
    used_in_recipes: (data.usedBy.get(id) || []).filter(r => r.kind !== "recycling").map(r => ({ id: r.id, name: r.name, edition: r.edition })),
    districts_making: districtsMaking, districts_using: districtsUsing, rail_links: links, train_lines: lines, build_plan: buildMentions
  };
}

// ───────────────────────── калькуляторы ─────────────────────────

const MACHINE_SPEED = {
  "assembling-machine-1": 0.5, "assembling-machine-2": 0.75, "assembling-machine-3": 1.25,
  "stone-furnace": 1, "steel-furnace": 2, "electric-furnace": 2, "chemical-plant": 1, "oil-refinery": 1,
  "centrifuge": 1, "rocket-silo": 1, "foundry": 4, "electromagnetic-plant": 2, "cryogenic-plant": 2, "biochamber": 2, "crusher": 1, "recycler": 0.5
};
const PREFERRED_MACHINES = ["assembling-machine-2", "electric-furnace", "chemical-plant", "oil-refinery", "centrifuge", "rocket-silo"];
const DEFAULT_RAW = ["iron-ore", "copper-ore", "stone", "coal", "crude-oil", "water", "uranium-ore", "wood",
  "petroleum-gas", "light-oil", "heavy-oil", "steam"];

function pickRecipe(id, edition) {
  const ok = r => r.kind === "craft" && (edition === "space" ? true : r.edition !== "space");
  const candidates = (data.producedBy.get(id) || []).filter(ok);
  return candidates.find(r => r.id === id) || candidates.find(r => r.outputs.length === 1) || candidates[0];
}

function pickMachine(recipe, overrides) {
  const forced = recipe.machines.find(m => overrides.includes(m));
  if (forced) return forced;
  return PREFERRED_MACHINES.find(m => recipe.machines.includes(m)) || recipe.machines[0];
}

function calcProduction({ item, rate_per_min, edition = "base", raw = [], machines = [], depth_limit = 15 }) {
  const id = resolveItem(item);
  if (!id) throw new Error("Предмет не найден: " + item);
  const rawSet = new Set([...DEFAULT_RAW, ...raw.map(r => resolveItem(r) || r)]);
  const steps = new Map();
  const rawTotals = new Map();
  const notes = [];
  const visit = (itemId, rate, depth, chain) => {
    if (rawSet.has(itemId) || depth > depth_limit) { rawTotals.set(itemId, (rawTotals.get(itemId) || 0) + rate); return; }
    if (chain.includes(itemId)) { notes.push("Цикл: " + [...chain, itemId].join(" → ")); rawTotals.set(itemId, (rawTotals.get(itemId) || 0) + rate); return; }
    const recipe = pickRecipe(itemId, edition);
    if (!recipe) { rawTotals.set(itemId, (rawTotals.get(itemId) || 0) + rate); return; }
    const out = recipe.outputs.find(([o]) => o === itemId)[1];
    const crafts = rate / out; // рецептов в минуту
    const machine = pickMachine(recipe, machines);
    const speed = MACHINE_SPEED[machine] ?? 1;
    const step = steps.get(itemId) || { item: itemId, name: itemName(itemId), recipe: recipe.id, machine, machine_name: itemName(machine), speed, rate_per_min: 0, machines: 0 };
    step.rate_per_min += rate;
    step.machines += crafts * recipe.seconds / 60 / speed;
    steps.set(itemId, step);
    for (const [input, amount] of recipe.inputs) visit(input, crafts * amount, depth + 1, [...chain, itemId]);
  };
  visit(id, rate_per_min, 0, []);
  return {
    target: { id, name: itemName(id), rate_per_min },
    assumptions: "Без модулей и бонусов продуктивности. Скорости: сборочный автомат 2 = 0,75, электропечь = 2, химзавод/НПЗ = 1. Сырьё и продукты НПЗ считаются входящими потоками. Edition: " + edition,
    steps: [...steps.values()].map(s => ({ ...s, rate_per_min: fmt(s.rate_per_min), machines: fmt(s.machines), machines_ceil: Math.ceil(s.machines - 1e-9) })),
    raw_per_min: Object.fromEntries([...rawTotals].map(([k, v]) => [k + " (" + itemName(k) + ")", fmt(v)])),
    notes
  };
}

function furnaceCalc({ item, rate_per_min }) {
  const out = data.metallurgyPlan.outputs.find(o => o.id === (resolveItem(item) || item));
  if (!out) throw new Error("Металлургия считает только: " + data.metallurgyPlan.outputs.map(o => o.id).join(", "));
  const { speed, kw } = data.metallurgyPlan.furnace;
  const perFurnace = 60 / out.seconds * speed; // продукции в минуту с одной печи
  const rate = rate_per_min ?? out.target;
  const furnaces = Math.ceil(rate / perFurnace - 1e-9);
  return {
    item: out.id, name: itemName(out.id), rate_per_min: rate, input: out.input, input_name: itemName(out.input),
    input_per_min: fmt(rate * out.ratio), per_furnace_per_min: fmt(perFurnace), furnaces, power_mw: fmt(furnaces * kw / 1000),
    default_target: out.target,
    hint: "Электропечь: скорость " + speed + ", " + kw + " кВт. Ряд из 10 печей по железу даёт 375 плит/мин."
  };
}

function powerSummary() {
  const rows = Object.entries(data.buildPlan).map(([id, b]) => {
    const value = parseFloat(String(b.power).replace(/[^\d.,]/g, "").replace(",", ".")) || 0;
    const produces = /даёт/.test(b.power);
    return { id, title: distTitle(id), power: b.power, mw: value, produces };
  });
  const consumption = rows.filter(r => !r.produces).reduce((s, r) => s + r.mw, 0);
  const production = rows.filter(r => r.produces).reduce((s, r) => s + r.mw, 0);
  return { consumption_mw: fmt(consumption), production_mw: fmt(production), balance_mw: fmt(production - consumption), districts: rows };
}

// ───────────────────────── проверка данных ─────────────────────────

function validate() {
  const ids = new Set(Object.keys(data.factoryPlan));
  const issues = [];
  const add = (level, msg) => issues.push({ level, msg });
  const pseudo = new Set(["electricity", "research", "heat"]);
  const chk = (where, id) => { if (!data.items.has(id) && !pseudo.has(id) && !data.catalog.other[id]) add("error", where + ": неизвестный предмет " + id); };
  for (const s of data.fleetPlan) {
    for (const k of ["from", "to"]) if (!ids.has(s[k])) add("error", "Л" + s.id + ": район " + k + "=" + s[k] + " не существует");
    if (!data.fleetCargoItems[s.id]) add("warn", "Л" + s.id + ": нет предмета в fleetCargoItems");
    const m = /(\d+)\s+поезд/.exec(s.note || "");
    const calc = trainCount(s.rate, s.minutes, s.batch ?? s.payload);
    if (m && Number(m[1]) !== calc) add("warn", "Л" + s.id + ": в заметке " + m[1] + " поезд(а), а формула ceil(rate·minutes/batch) даёт " + calc);
  }
  const lineNums = data.fleetPlan.map(s => Number(s.id)).sort((a, b) => a - b);
  for (let n = lineNums[0]; n <= lineNums[lineNums.length - 1]; n++) if (!lineNums.includes(n)) add("info", "Номер линии Л" + String(n).padStart(2, "0") + " пропущен");
  for (const f of data.factoryFlows) for (const k of ["from", "to"]) if (!ids.has(f[k])) add("error", "Поток " + f.from + "→" + f.to + ": район не найден");
  const flowKeys = new Set(data.factoryFlows.map(f => f.from + ":" + f.to));
  for (const k of Object.keys(data.itemsByDistrictLink)) if (!flowKeys.has(k)) add("warn", "itemsByDistrictLink[" + k + "] есть, а потока в factoryFlows нет");
  for (const f of data.factoryFlows) if (f.kind === "rail" && !data.itemsByDistrictLink[f.from + ":" + f.to]) add("warn", "Поток " + f.from + "→" + f.to + " без списка предметов");
  // planner.js:388 — labelAt может быть id района (берётся его rail) или ключом junctions.
  for (const s of data.fleetPlan) if (s.labelAt && !data.map.junctions[data.factoryPlan[s.labelAt]?.rail ?? s.labelAt]) add("warn", "Л" + s.id + ": labelAt=" + s.labelAt + " не найден ни в районах, ни в junctions");
  for (const c of data.map.corridors) for (const k of ["from", "to"]) if (!data.map.junctions[c[k]]) add("error", "Коридор " + c.from + "↔" + c.to + ": нет развязки " + c[k]);
  for (const id of ids) {
    const d = data.factoryPlan[id];
    if (!data.map.junctions[d.rail]) add("error", "Район " + id + ": rail=" + d.rail + " нет в junctions (planner.js)");
    if (!data.factoryResources[d.family]) add("error", "Район " + id + ": family=" + d.family + " нет в factoryResources");
    if (!data.buildPlan[id]) add("warn", "Район " + id + " без buildPlan");
    if (!data.itemDistricts[id]) add("warn", "Район " + id + " без itemDistricts");
  }
  for (const k of Object.keys(data.buildPlan)) if (!ids.has(k)) add("error", "buildPlan." + k + " без района");
  for (const [k, v] of Object.entries(data.itemDistricts)) [...(v.makes || []), ...(v.uses || [])].forEach(i => chk("itemDistricts." + k, i));
  for (const [k, v] of Object.entries(data.itemsByDistrictLink)) v.forEach(i => chk("itemsByDistrictLink." + k, i));
  for (const [k, v] of Object.entries(data.fleetCargoItems)) chk("fleetCargoItems." + k, v);
  for (const [k, b] of Object.entries(data.buildPlan)) {
    for (const bl of b.blocks) { chk("buildPlan." + k + " machine", bl.machine); [...(bl.makes || []), ...(bl.uses || [])].forEach(([i]) => chk("buildPlan." + k, i)); }
    for (const i of b.inputs) {
      chk("buildPlan." + k + ".inputs", i.item);
      const line = data.fleetById.get(lineId(i.via || ""));
      if (i.via && /^Л\d+$/.test(i.via) && !line) add("warn", "buildPlan." + k + ": вход через " + i.via + ", но такой линии нет");
      if (line && line.to !== k) add("info", "buildPlan." + k + ": вход " + i.item + " через " + i.via + ", а линия идёт в " + line.to);
      if (line && Math.abs(line.rate - i.rate) > Math.max(1, line.rate * 0.05) && line.to === k) add("info", "buildPlan." + k + ": " + i.item + " " + i.rate + "/мин ≠ fleetPlan Л" + line.id + " " + line.rate + "/мин");
    }
  }
  // dist/ должен совпадать с исходниками
  const distDir = path.join(ROOT, "dist");
  if (fs.existsSync(distDir)) {
    for (const f of fs.readdirSync(distDir)) {
      const src = path.join(ROOT, f);
      if (!fs.existsSync(src)) add("warn", "dist/" + f + " нет в корне");
      else if (!fs.readFileSync(src).equals(fs.readFileSync(path.join(distDir, f)))) add("warn", "dist/" + f + " отличается от исходника — пересобери dist");
    }
  }
  return { ok: !issues.some(i => i.level === "error"), counts: { error: issues.filter(i => i.level === "error").length, warn: issues.filter(i => i.level === "warn").length, info: issues.filter(i => i.level === "info").length }, issues };
}

// ───────────────────────── полнотекстовый поиск ─────────────────────────

function projectFiles(includeCatalog) {
  const files = fs.readdirSync(ROOT).filter(f => /\.(js|cjs|html|css|json|md)$/.test(f) && (includeCatalog || f !== "item-data.js"));
  if (fs.existsSync(KB_DIR)) files.push(...fs.readdirSync(KB_DIR).filter(f => f.endsWith(".md")).map(f => "kb/" + f));
  files.push(...fs.readdirSync(__dirname).filter(f => /\.(cjs|md)$/.test(f)).map(f => "mcp/" + f));
  return files;
}

function search({ query, scope = "all", limit = 40, include_catalog = false }) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) throw new Error("Пустой запрос");
  const files = projectFiles(include_catalog).filter(f => scope === "all" || (scope === "kb" ? f.startsWith("kb/") : !f.startsWith("kb/")));
  const hits = [];
  for (const file of files) {
    const lines = fs.readFileSync(path.join(ROOT, file), "utf8").split("\n");
    lines.forEach((line, i) => {
      const n = normalize(line);
      if (words.every(w => n.includes(w))) hits.push({ file, line: i + 1, text: line.trim().slice(0, 300) });
    });
  }
  return { query, total: hits.length, hits: hits.slice(0, limit) };
}

// ───────────────────────── база знаний ─────────────────────────

function kbFiles() {
  return fs.existsSync(KB_DIR) ? fs.readdirSync(KB_DIR).filter(f => f.endsWith(".md")).sort() : [];
}

function readKb(name) {
  const files = kbFiles();
  const file = files.find(f => f === name || f === name + ".md" || f.replace(/^\d+-/, "").replace(/\.md$/, "") === name);
  if (!file) throw new Error("Нет статьи «" + name + "». Есть: " + files.join(", "));
  return fs.readFileSync(path.join(KB_DIR, file), "utf8");
}

// ───────────────────────── инструменты ─────────────────────────

const str = description => ({ type: "string", description });
const num = description => ({ type: "number", description });

const tools = [
  { name: "project_overview", description: "Краткая сводка проекта «Рельсовая фабрика» (Factorio 2.0/Space Age): страницы, файлы данных, количество районов/линий/предметов, этапы, стандарт поезда. Начинай с неё, если не знаешь проект.",
    inputSchema: { type: "object", properties: {} },
    run: () => ({
      what: "Статический веб-планировщик базы Factorio 2.0 (+Space Age) на русском: карта районов на кольцевой ж/д сети, поезда, застройка, металлургия, симулятор сигналов, космос.",
      pages: { "index.html": "Общая карта (planner.js), Первый рейс и Т-узел (rail-plan.js), Космос (space-plan.js), каталог предметов (item-catalog.js)",
        "districts.html": "Сводка районов (districts.js)", "metallurgy.html": "Металлургия: карта, двор, калькулятор печей", "build.html": "Застройка районов: граф зданий (build.js)", "rail-lab.html": "Симулятор блоков и сигналов (rail-lab*.js)" },
      counts: { districts: Object.keys(data.factoryPlan).length, flows: data.factoryFlows.length, train_lines: data.fleetPlan.length,
        catalog_items: data.catalog.items.length, recipes: data.catalog.recipes.length, game_version: data.catalog.versions },
      train_standard: "1 локомотив + 3 вагона (1–3). Твёрдый груз: 6 000 руды / 12 000 пластин на состав; цистерны 100 000.",
      target: "30 пакетов/мин каждой науки (красная…жёлтая), без модулей; сборочный автомат 2, электропечи.",
      phases: PHASE_NAMES,
      run: "node preview.cjs → http://127.0.0.1:8765 (конфиг .claude/launch.json «factorio-plan»)",
      knowledge_base: kbFiles()
    }) },
  { name: "list_districts", description: "Список районов фабрики (id, название, тип, этап, семья ресурсов). Можно отфильтровать по этапу 0–3.",
    inputSchema: { type: "object", properties: { phase: num("Этап 0–3 (необязательно)") } },
    run: ({ phase }) => Object.entries(data.factoryPlan).filter(([, d]) => phase === undefined || d.phase === phase)
      .map(([id, d]) => ({ id, title: d.title, kind: d.kind, short: d.short, phase: d.phase, family: d.family, power: data.buildPlan[id]?.power })) },
  { name: "get_district", description: "Полная карточка района: что приходит/уходит, оборудование, контрольная точка, потоки, поезда (вход/выход), здания из плана застройки с расходами в минуту, порядок стройки. Принимает id (metal, circuits…) или русское название («Плавка», «НПЗ»).",
    inputSchema: { type: "object", properties: { district: str("id или название района") }, required: ["district"] },
    run: ({ district }) => { const id = resolveDistrict(district); if (!id) throw new Error("Район не найден: " + district + ". Используй list_districts."); return districtInfo(id); } },
  { name: "list_train_lines", description: "Все ж/д линии (Л01…Л30): груз, откуда/куда, расход в минуту, оборот, партия и расчётное число поездов. Фильтры: этап, район.",
    inputSchema: { type: "object", properties: { phase: num("Этап 1–3"), district: str("Только линии, касающиеся района") } },
    run: ({ phase, district }) => {
      const id = district && resolveDistrict(district);
      return data.fleetPlan.filter(s => (phase === undefined || s.phase === phase) && (!id || s.from === id || s.to === id)).map(lineSummary);
    } },
  { name: "get_train_line", description: "Одна линия по номеру (\"Л05\", \"5\", \"05\") с заметкой и расчётом поездов.",
    inputSchema: { type: "object", properties: { line: str("Номер линии") }, required: ["line"] },
    run: ({ line }) => { const s = data.fleetById.get(lineId(line)); if (!s) throw new Error("Нет линии " + line); return lineSummary(s); } },
  { name: "calc_trains", description: "Сколько поездов нужно: ceil(расход/мин × оборот_мин / партия), минимум 1 (как fleetCount в fleet-plan.js). Можно передать line, чтобы взять её значения и переопределить любое из них.",
    inputSchema: { type: "object", properties: { line: str("Номер линии (необязательно)"), rate_per_min: num("Расход в минуту"), round_trip_min: num("Полный оборот, мин"), batch: num("Партия за рейс (полный состав 1–3: 6000 руды, 12000 пластин, 100000 жидкости)") } },
    run: ({ line, rate_per_min, round_trip_min, batch }) => {
      const s = line ? data.fleetById.get(lineId(line)) : null;
      if (line && !s) throw new Error("Нет линии " + line);
      const rate = rate_per_min ?? s?.rate, minutes = round_trip_min ?? s?.minutes, b = batch ?? s?.batch ?? s?.payload;
      if (![rate, minutes, b].every(v => v > 0)) throw new Error("Нужны rate_per_min, round_trip_min, batch > 0");
      const exact = rate * minutes / b;
      return { rate_per_min: rate, round_trip_min: minutes, batch: b, exact: fmt(exact), trains: trainCount(rate, minutes, b),
        capacity_per_train_per_min: fmt(b / minutes), utilization_pct: fmt(exact / trainCount(rate, minutes, b) * 100) };
    } },
  { name: "find_item", description: "Найти предмет/жидкость в каталоге Factorio по русскому или английскому названию, id или народному алиасу («зелёные схемы», «сталь»).",
    inputSchema: { type: "object", properties: { query: str("Название"), limit: num("Сколько результатов (10)") }, required: ["query"] },
    run: ({ query, limit = 10 }) => findItems(query, limit).map(i => ({ id: i.id, name: i.name, en: i.en, group: i.group, fluid: i.fluid, base: i.base, wiki: i.wiki })) },
  { name: "get_item", description: "Всё о предмете: рецепты (вход/выход/время/машины), где используется, какие районы его делают/потребляют, по каким ж/д связям и линиям едет, где встречается в плане застройки.",
    inputSchema: { type: "object", properties: { item: str("id или название") }, required: ["item"] },
    run: ({ item }) => { const id = resolveItem(item); if (!id) throw new Error("Не найден: " + item); return itemInfo(id); } },
  { name: "get_recipe", description: "Рецепт по id или по предмету-результату (все варианты).",
    inputSchema: { type: "object", properties: { recipe: str("id рецепта или предмета") }, required: ["recipe"] },
    run: ({ recipe }) => {
      const direct = data.catalog.recipes.filter(r => r.id === recipe);
      if (direct.length) return direct.map(recipeSummary);
      const id = resolveItem(recipe);
      return (data.producedBy.get(id) || []).filter(r => r.kind !== "recycling").map(recipeSummary);
    } },
  { name: "calc_production", description: "Цепочка производства: сколько машин каждого типа и сколько сырья в минуту нужно для заданного выпуска предмета. Без модулей. Сырьё по умолчанию: руды, уголь, камень, нефть и продукты НПЗ, вода.",
    inputSchema: { type: "object", properties: { item: str("Предмет"), rate_per_min: num("Выпуск в минуту"),
      edition: { type: "string", enum: ["base", "space"], description: "base — только рецепты базовой игры (по умолчанию), space — с Space Age" },
      raw: { type: "array", items: { type: "string" }, description: "Доп. предметы, которые считать привозными (например iron-plate)" },
      machines: { type: "array", items: { type: "string" }, description: "Предпочесть машины (например assembling-machine-3)" } }, required: ["item", "rate_per_min"] },
    run: calcProduction },
  { name: "furnace_calc", description: "Калькулятор металлургии (как на metallurgy.html): сколько электропечей и руды нужно на выпуск железа/меди/стали/кирпича.",
    inputSchema: { type: "object", properties: { item: str("iron-plate | copper-plate | steel-plate | stone-brick"), rate_per_min: num("Выпуск в минуту (по умолчанию цель плана)") }, required: ["item"] },
    run: furnaceCalc },
  { name: "power_summary", description: "Энергобаланс по плану застройки: потребление каждого района, производство ТЭС/АЭС, итог.",
    inputSchema: { type: "object", properties: {} }, run: powerSummary },
  { name: "get_metallurgy", description: "План района металлургии: этапы, узлы карты, станции двора разгрузки/погрузки, схема сигналов (Ц1/Ц2/Р1/Ц3/Р2), инструкции по установке.",
    inputSchema: { type: "object", properties: { section: { type: "string", enum: ["all", "phases", "nodes", "yard", "installation", "outputs"], description: "Раздел (all)" } } },
    run: ({ section = "all" }) => { const m = data.metallurgyPlan; const pick = { phases: m.phases, nodes: m.nodes, yard: m.yard, installation: m.installation, outputs: m.outputs, furnace: m.furnace };
      return section === "all" ? pick : pick[section]; } },
  { name: "get_rail_lab", description: "Сценарии симулятора сигналов (rail-lab): инструкция, точки, маршруты, правильная расстановка сигналов (chain=проходной/цепной, regular=обычный).",
    inputSchema: { type: "object", properties: { scenario: str("yard | crossing | choice | passing (пусто — список)") } },
    run: ({ scenario }) => {
      if (!scenario) return Object.entries(data.railLabPlans).map(([id, p]) => ({ id, title: p.title, instruction: p.instruction, answer: p.good }));
      const plan = data.railLabPlans[scenario];
      if (!plan) throw new Error("Сценарии: " + Object.keys(data.railLabPlans).join(", "));
      return plan;
    } },
  { name: "get_space_plan", description: "Space Age: что везти на каждую планету (Вулкан, Фульгора, Глеба, Аквило), что экспортировать, что проверить, и советы по модулям платформы.",
    inputSchema: { type: "object", properties: { planet: str("vulcanus | fulgora | gleba | aquilo или русское имя (пусто — все)") } },
    run: ({ planet }) => {
      if (!planet) return data.space;
      const found = data.space.planets.find(p => p.id === planet || normalize(p.name) === normalize(planet));
      if (!found) throw new Error("Планеты: " + data.space.planets.map(p => p.id + " (" + p.name + ")").join(", "));
      return { ...found, modules: data.space.modules };
    } },
  { name: "get_rail_network", description: "Топология общей карты: кольцевые развязки, коридоры между ними (с этапом постройки), имена станций в игре, тексты этапов и советы по переносу на местность.",
    inputSchema: { type: "object", properties: {} }, run: () => data.map },
  { name: "search_project", description: "Полнотекстовый поиск (все слова, без учёта регистра и ё) по исходникам и базе знаний kb/. Возвращает файл:строка. Каталог item-data.js исключён, если не include_catalog.",
    inputSchema: { type: "object", properties: { query: str("Что искать"), scope: { type: "string", enum: ["all", "code", "kb"] }, limit: num("Максимум совпадений (40)"), include_catalog: { type: "boolean" } }, required: ["query"] },
    run: search },
  { name: "read_kb", description: "Прочитать статью базы знаний kb/*.md. Без аргумента — оглавление (README).",
    inputSchema: { type: "object", properties: { article: str("Имя файла или темы, например 03-districts или districts") } },
    run: ({ article }) => readKb(article || "README") },
  { name: "validate_data", description: "Проверить согласованность данных: ссылки районов, предметы, линии, заметки о числе поездов, совпадение dist/ с исходниками. Используй после правок данных.",
    inputSchema: { type: "object", properties: {} }, run: validate },
  { name: "reload_data", description: "Перечитать файлы данных после их изменения (без перезапуска сервера).",
    inputSchema: { type: "object", properties: {} }, run: () => { data = load(); return { reloaded: true, districts: Object.keys(data.factoryPlan).length, lines: data.fleetPlan.length }; } }
];
const toolByName = new Map(tools.map(t => [t.name, t]));

const prompts = [
  { name: "ask_planner", description: "Задать вопрос о фабрике: агент сначала смотрит базу знаний и данные через инструменты, отвечает с цифрами и ссылками на файлы.",
    arguments: [{ name: "question", description: "Вопрос", required: true }],
    build: ({ question }) => "Ты эксперт по проекту «Рельсовая фабрика» (планировщик базы Factorio 2.0). Ответь на вопрос, опираясь только на данные проекта: " +
      "сначала read_kb (оглавление), затем get_district / get_item / list_train_lines / calc_production / search_project по необходимости. " +
      "Указывай цифры в минуту, номера линий (Л01…), id районов и файлы с номерами строк. Если данные противоречат друг другу — скажи об этом.\n\nВопрос: " + question },
  { name: "change_plan", description: "Спланировать изменение данных (новый район, линия, другая цель по науке) с перечнем файлов для правки.",
    arguments: [{ name: "change", description: "Что изменить", required: true }],
    build: ({ change }) => "Нужно изменить план фабрики: " + change + "\nПрочитай kb 02-data-model и 08-howto-change, найди затронутые районы/линии через инструменты, " +
      "посчитай новые расходы (calc_production, calc_trains) и перечисли точные правки по файлам (district-plan.js, fleet-plan.js, item-routes.js, build-plan.js, planner.js). " +
      "После правок вызови reload_data и validate_data." }
];

// ───────────────────────── JSON-RPC / MCP ─────────────────────────

function send(message) { process.stdout.write(JSON.stringify(message) + "\n"); }
const result = (id, value) => send({ jsonrpc: "2.0", id, result: value });
const error = (id, code, message) => send({ jsonrpc: "2.0", id, error: { code, message } });

function handle(msg) {
  const { id, method, params = {} } = msg;
  const isRequest = id !== undefined && id !== null;
  try {
    switch (method) {
      case "initialize":
        return result(id, {
          protocolVersion: params.protocolVersion || PROTOCOL_FALLBACK,
          capabilities: { tools: {}, resources: {}, prompts: {} },
          serverInfo: SERVER_INFO,
          instructions: "Сервер знаний о проекте «Рельсовая фабрика» (Factorio). Начни с project_overview или read_kb. Для районов — get_district, для поездов — list_train_lines/calc_trains, для предметов — get_item/calc_production. Все расходы в минуту."
        });
      case "ping": return result(id, {});
      case "tools/list":
        return result(id, { tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
      case "tools/call": {
        const tool = toolByName.get(params.name);
        if (!tool) return error(id, -32602, "Неизвестный инструмент: " + params.name);
        try {
          const out = tool.run(params.arguments || {});
          const text = typeof out === "string" ? out : JSON.stringify(out, null, 1);
          return result(id, { content: [{ type: "text", text }] });
        } catch (e) {
          return result(id, { content: [{ type: "text", text: "Ошибка: " + e.message }], isError: true });
        }
      }
      case "resources/list":
        return result(id, { resources: kbFiles().map(f => ({ uri: "kb://" + f, name: f, mimeType: "text/markdown", description: "База знаний: " + f })) });
      case "resources/read": {
        const name = String(params.uri || "").replace(/^kb:\/\//, "");
        return result(id, { contents: [{ uri: params.uri, mimeType: "text/markdown", text: readKb(name) }] });
      }
      case "resources/templates/list": return result(id, { resourceTemplates: [] });
      case "prompts/list":
        return result(id, { prompts: prompts.map(({ name, description, arguments: a }) => ({ name, description, arguments: a })) });
      case "prompts/get": {
        const p = prompts.find(x => x.name === params.name);
        if (!p) return error(id, -32602, "Нет промпта " + params.name);
        return result(id, { description: p.description, messages: [{ role: "user", content: { type: "text", text: p.build(params.arguments || {}) } }] });
      }
      default:
        if (isRequest) return error(id, -32601, "Метод не поддерживается: " + method);
    }
  } catch (e) {
    if (isRequest) error(id, -32603, e.message);
  }
}

if (require.main === module) {
  let buffer = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", chunk => {
    buffer += chunk;
    let nl;
    while ((nl = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { error(null, -32700, "Parse error"); continue; }
      for (const m of Array.isArray(msg) ? msg : [msg]) handle(m);
    }
  });
  process.stdin.on("end", () => process.exit(0));
}

module.exports = { tools, toolByName, validate, calcProduction, reload: () => { data = load(); } };
