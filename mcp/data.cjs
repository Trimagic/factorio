"use strict";

// Загружает данные планировщика из исходных .js-файлов проекта (те же, что грузит браузер)
// и строит индексы для MCP-сервера и генератора базы знаний. Без внешних зависимостей.

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");

// Файлы с данными: имя файла -> константы, которые он объявляет.
const DATA_FILES = [
  ["district-plan.js", ["factoryPlan", "factoryResources", "factoryFlows"]],
  ["fleet-plan.js", ["fleetPlan", "fleetInputs"]],
  ["item-data.js", ["factorioCatalog"]],
  ["item-routes.js", ["itemDistricts", "itemsByDistrictLink", "fleetCargoItems", "catalogAliases"]],
  ["build-plan.js", ["buildPlan"]],
  ["metallurgy-plan.js", ["metallurgyPlan"]],
  ["rail-lab-plan.js", ["railLabPlans"]]
];

const PHASE_NAMES = ["Вся сеть (фильтр «показать всё» на карте)", "Этап 1 · Энергия и плиты", "Этап 2 · Цехи и роботы", "Этап 3 · Наука, уран, космос"];

function read(file) {
  return fs.readFileSync(path.join(ROOT, file), "utf8");
}

// Достаёт литерал `const name = [...]` / `{...}` из файла-IIFE (DOM-код не выполняется).
function extractLiteral(source, name) {
  const start = source.indexOf("const " + name + " = ");
  if (start < 0) return undefined;
  let i = source.indexOf("=", start) + 1;
  while (/\s/.test(source[i])) i++;
  const open = source[i];
  const close = open === "[" ? "]" : "}";
  let depth = 0, quote = null;
  for (let j = i; j < source.length; j++) {
    const ch = source[j];
    if (quote) {
      if (ch === "\\") j++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === open) depth++;
    else if (ch === close && --depth === 0) return vm.runInNewContext("(" + source.slice(i, j + 1) + ")");
  }
  return undefined;
}

function load() {
  const context = vm.createContext({});
  for (const [file, names] of DATA_FILES) {
    // const в скрипте vm не попадает на глобальный объект — экспортируем явно.
    vm.runInContext(read(file) + "\n;" + names.map(n => "this." + n + " = " + n + ";").join(""), context, { filename: file });
  }
  // fleetCount объявлен функцией и уже есть в контексте.
  const d = {
    root: ROOT,
    factoryPlan: context.factoryPlan,
    factoryResources: context.factoryResources,
    factoryFlows: context.factoryFlows.map(([from, to, family, label, kind]) => ({ from, to, family, label, kind: kind || "rail" })),
    fleetPlan: context.fleetPlan,
    catalog: context.factorioCatalog,
    itemDistricts: context.itemDistricts,
    itemsByDistrictLink: context.itemsByDistrictLink,
    fleetCargoItems: context.fleetCargoItems,
    catalogAliases: context.catalogAliases,
    buildPlan: context.buildPlan,
    metallurgyPlan: context.metallurgyPlan,
    railLabPlans: context.railLabPlans,
    phaseNames: PHASE_NAMES
  };

  const spaceSrc = read("space-plan.js");
  d.space = { planets: extractLiteral(spaceSrc, "planets") || [], modules: extractLiteral(spaceSrc, "modules") || {} };
  const plannerSrc = read("planner.js");
  d.map = {
    phases: extractLiteral(plannerSrc, "phases") || [],
    junctions: extractLiteral(plannerSrc, "junctions") || {},
    rings: extractLiteral(plannerSrc, "rings") || [],
    stationNames: extractLiteral(plannerSrc, "stationNames") || {},
    terrainLabels: extractLiteral(plannerSrc, "terrainLabels") || []
  };
  const corridorsSrc = plannerSrc.slice(plannerSrc.indexOf("const corridors = "));
  d.map.corridors = (extractLiteral(corridorsSrc, "corridors") || []).map(([from, to, phase]) => ({ from, to, phase }));

  // Индексы каталога
  d.items = new Map(d.catalog.items.map(item => [item.id, item]));
  d.producedBy = new Map();
  d.usedBy = new Map();
  for (const recipe of d.catalog.recipes) {
    for (const [id] of recipe.outputs) push(d.producedBy, id, recipe);
    for (const [id] of recipe.inputs) push(d.usedBy, id, recipe);
  }
  d.fleetById = new Map(d.fleetPlan.map(s => [s.id, s]));
  return d;
}

function push(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
}

// Тот же расчёт, что fleetCount() в fleet-plan.js: ceil(rate * minutes / batch), минимум 1.
function trainCount(rate, minutes, batch) {
  return rate > 0 && minutes > 0 && batch > 0 ? Math.max(1, Math.ceil(rate * minutes / batch)) : 0;
}

function lineId(id) {
  return String(id).replace(/^[ЛлLl]/, "").padStart(2, "0");
}

const normalize = s => String(s ?? "").toLowerCase().replace(/ё/g, "е").replace(/[«»"']/g, "").trim();

module.exports = { load, trainCount, lineId, normalize, ROOT, PHASE_NAMES };
