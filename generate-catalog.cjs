"use strict";

// Usage: node generate-catalog.cjs <directory containing base20.json and space20.json> <Factorio data directory>
const fs = require("node:fs/promises");
const path = require("node:path");

const categoryNames = {
  logistics: "Логистика", production: "Производство", "intermediate-products": "Компоненты",
  combat: "Оборона", space: "Космос", fluids: "Жидкости", other: "Прочее", power: "Энергия"
};
const extraNames = { power: "Электричество", heat: "Тепло", "steam-165": "Пар (165 °C)", "steam-500": "Пар (500 °C)" };
const iconNames = {
  "empty-barrel": "Barrel", "fission-reactor-equipment": "Portable fission reactor", "stone-wall": "Wall",
  "cargo-landing-pad": "Cargo landing pad", steam: "Steam", "steam-165": "Steam", "steam-500": "Steam",
  "fluoroketone-hot": "Fluoroketone (hot)", "fluoroketone-cold": "Fluoroketone (cold)",
  "fluoroketone-hot-barrel": "Fluoroketone (hot) barrel", "fluoroketone-cold-barrel": "Fluoroketone (cold) barrel"
};
const shortcutItems = [
  ["blueprint", "Blueprint", "Создаётся через панель быстрого доступа и сохраняет схему для строительных роботов."],
  ["blueprint-book", "Blueprint book", "Создаётся через панель быстрого доступа и хранит группы чертежей."],
  ["deconstruction-planner", "Deconstruction planner", "Берётся с панели быстрого доступа. Помечает объекты для строительных роботов."],
  ["upgrade-planner", "Upgrade planner", "Берётся с панели быстрого доступа. Задаёт строительным роботам, какие объекты обновить."],
  ["copy-paste-tool", "Copy and paste tool", "Открывается командой копирования и переносит схему выделенного участка."],
  ["cut-paste-tool", "Cut and paste tool", "Открывается командой вырезания и позволяет перенести схему выделенного участка."],
  ["red-wire", "Red wire", "Доступен из панели быстрого доступа. Соединяет устройства красной логической сетью."],
  ["green-wire", "Green wire", "Доступен из панели быстрого доступа. Соединяет устройства зелёной логической сетью."],
  ["copper-wire", "Copper wire", "Доступен из панели быстрого доступа. Соединяет и разъединяет опоры электросети."],
  ["spidertron-remote", "Spidertron remote", "Инструмент управления паукотроном. Выбери его на панели быстрого доступа."],
  ["artillery-targeting-remote", "Artillery targeting remote", "Инструмент выбора цели артиллерии, доступный после соответствующего исследования."]
];
const isItem = item => item.types?.some(type => type === "item" || type === "fluid");

async function loadLocale(folder) {
  const sections = {};
  for (const mod of ["base", "space-age", "quality", "elevated-rails"]) {
    const directory = path.join(folder, mod, "locale", "ru");
    const files = await fs.readdir(directory).catch(error => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
    for (const filename of files.filter(file => file.endsWith(".cfg"))) {
      let section;
      const source = await fs.readFile(path.join(directory, filename), "utf8");
      for (const line of source.split(/\r?\n/)) {
        const heading = line.match(/^\[([a-z-]+)\]$/);
        if (heading) section = sections[heading[1]] ??= {};
        const separator = line.indexOf("=");
        if (section && separator > 0) section[line.slice(0, separator)] = line.slice(separator + 1);
      }
    }
  }
  return sections;
}

function wikiPage(title) {
  return title[0].toUpperCase() + title.slice(1);
}

async function wikiMetadata(parameters) {
  const response = await fetch("https://wiki.factorio.com/api.php?" + new URLSearchParams({
    action: "query", format: "json", formatversion: "2", redirects: "1", ...parameters
  }), { headers: { "User-Agent": "FactorioRailPlanner/1.0 (read-only wiki icon metadata)" }, signal: AbortSignal.timeout(18000) });
  if (!response.ok) throw new Error("Factorio Wiki returned HTTP " + response.status);
  const data = await response.json();
  if (!data.query) throw new Error("Invalid Factorio Wiki API reply");
  return data.query;
}

function canonicalNames(query) {
  return new Map([...(query.normalized || []), ...(query.redirects || [])].map(entry => [entry.from, entry.to]));
}

function canonicalName(names, title) {
  const visited = new Set();
  while (names.has(title) && !visited.has(title)) {
    visited.add(title);
    title = names.get(title);
  }
  return title;
}

function safeIcon(url) {
  return typeof url === "string" && url.startsWith("https://wiki.factorio.com/images/") ? url : undefined;
}

async function batches(items, operation) {
  for (let index = 0; index < items.length; index += 38) {
    await operation(items.slice(index, index + 38));
  }
}

async function resolveIcons(items) {
  await batches(items, async group => {
    const titles = group.map(item => "File:" + wikiPage(iconNames[item.id] || item.en) + ".png");
    const query = await wikiMetadata({ titles: titles.join("|"), prop: "imageinfo", iiprop: "url" });
    const names = canonicalNames(query);
    const pages = new Map(query.pages.map(page => [page.title, page]));
    for (const [index, item] of group.entries()) {
      const page = pages.get(canonicalName(names, titles[index]));
      item.icon = safeIcon(page?.imageinfo?.[0]?.url);
    }
  });
  await batches(items.filter(item => !item.icon), async group => {
    const titles = group.map(item => wikiPage(item.en));
    const query = await wikiMetadata({ titles: titles.join("|"), prop: "pageimages", piprop: "original", pilicense: "any", pilimit: "38" });
    const names = canonicalNames(query);
    const pages = new Map(query.pages.map(page => [page.title, page]));
    for (const [index, item] of group.entries()) {
      const page = pages.get(canonicalName(names, titles[index]));
      const image = page?.original;
      if (image && image.width <= 128 && image.height <= 128) item.icon = safeIcon(image.source);
    }
  }).catch(error => console.warn("Optional page-image lookup:", error.message));
}

async function main() {
  const [input, gameData] = process.argv.slice(2);
  if (!input || !gameData) throw new Error("Specify the dataset and Factorio data directories.");
  const load = filename => fs.readFile(path.join(input, filename), "utf8").then(JSON.parse);
  const [base, space, locale] = await Promise.all([load("base20.json"), load("space20.json"), loadLocale(gameData)]);
  const localized = (id, sections) => {
    for (const section of sections) {
      const value = locale[section]?.[id];
      if (value && !value.includes("__")) return value;
    }
    return extraNames[id];
  };
  const baseItems = new Set(base.items.filter(isItem).map(item => item.id));
  const items = new Map();
  for (const item of [...base.items, ...space.items].filter(isItem)) {
    items.set(item.id, {
      id: item.id, name: localized(item.id, ["item-name", "fluid-name", "entity-name", "equipment-name"]) || item.name,
      en: item.name, group: item.category || "other", fluid: item.types.includes("fluid"),
      base: baseItems.has(item.id), stack: item.stack || undefined
    });
  }
  for (const item of items.values()) {
    if (item.name === item.en && item.id.endsWith("-barrel")) {
      const fluid = items.get(item.id.slice(0, -7));
      if (fluid) item.name = "Бочка · " + fluid.name;
    }
  }
  for (const [id, en, access] of shortcutItems) {
    if (!items.has(id)) items.set(id, { id, name: localized(id, ["item-name"]) || en, en, group: "logistics", base: true, access });
  }
  await resolveIcons([...items.values()]);

  const recipes = new Map();
  const other = {};
  const locations = { nauvis: "Наувис", space: "Космос", vulcanus: "Вулкан", fulgora: "Фульгора", gleba: "Глеба", aquilo: "Аквило" };
  for (const [edition, source] of [["base", base], ["space", space]]) {
    const sourceNames = new Map(source.items.map(item => [item.id, item.name]));
    for (const recipe of source.recipes) {
      const inputs = Object.entries(recipe.in || {});
      const outputs = Object.entries(recipe.out || {});
      if (![...inputs, ...outputs].some(([id]) => items.has(id))) continue;
      const machines = recipe.producers || [];
      for (const id of [...inputs.map(([id]) => id), ...outputs.map(([id]) => id), ...machines]) {
        if (!items.has(id)) other[id] = localized(id, ["entity-name", "item-name"]) || sourceNames.get(id) || id;
      }
      const normalized = {
        id: recipe.id, name: localized(recipe.id, ["recipe-name"]) ||
          (sourceNames.get(recipe.id) === recipe.name ? items.get(recipe.id)?.name : undefined) || recipe.name,
        seconds: recipe.time, inputs, outputs, machines,
        locations: (recipe.locations || []).map(id => locations[id] || id),
        kind: recipe.flags?.includes("recycling") ? "recycling" : recipe.flags?.includes("mining") ? "mining" : "craft"
      };
      const key = JSON.stringify(normalized);
      const existing = recipes.get(key);
      if (existing) existing.edition = "both";
      else recipes.set(key, { ...normalized, edition });
    }
  }
  const publishedItems = [...items.values()].map(item => ({
    ...item, wiki: "https://wiki.factorio.com/" + encodeURIComponent(wikiPage(iconNames[item.id] || item.en).replaceAll(" ", "_"))
  }));
  const sections = [
    "  versions: " + JSON.stringify({ base: base.version.base, space: space.version["space-age"] }),
    "  groups: " + JSON.stringify(categoryNames),
    "  other: " + JSON.stringify(other),
    "  items: [\n" + publishedItems.map(item => "    " + JSON.stringify(item)).join(",\n") + "\n  ]",
    "  recipes: [\n" + [...recipes.values()].map(recipe => "    " + JSON.stringify(recipe)).join(",\n") + "\n  ]"
  ];
  await fs.writeFile("item-data.js", '"use strict";\n\n// Generated by generate-catalog.cjs from FactorioLab data. Icons are served by Factorio Wiki.\nconst factorioCatalog = {\n' +
    sections.join(",\n") + "\n};\n");
  await fs.copyFile(path.join(input, "license.txt"), "catalog-license.txt");
  console.log(publishedItems.length + " items and fluids, " + recipes.size + " recipes, " +
    publishedItems.filter(item => item.icon).length + " verified icon sources.");
  console.log("English fallback:", publishedItems.filter(item => item.name === item.en).map(item => item.id).join(", "));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
