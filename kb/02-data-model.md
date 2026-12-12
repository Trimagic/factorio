# Модель данных

Все данные — обычные JS-файлы с `"use strict"` и глобальными `const`, подключаются тегами `<script defer>` в нужном порядке. Нет модулей и импорта: файлы видят константы друг друга через общую глобальную область. Порядок подключения важен (данные → логика).

## district-plan.js

```js
const factoryPlan = {
  <districtId>: {
    x, y,            // центр карточки на холсте 1720×1190
    rail,            // ключ в junctions (planner.js) — где станция на сети
    kind,            // ТИП ЗАГЛАВНЫМИ: "ДОБЫЧА", "МЕТАЛЛУРГИЯ", "НАУКА"…
    title, short,    // название и подзаголовок
    phase,           // 1 | 2 | 3
    family,          // ключ factoryResources → цвет
    incoming: [str], equipment: [str], outgoing: [str], checkpoint: str
  }
};
const factoryResources = { <family>: { label, color } };   // 9 семей: ore, metal, circuits, science, chemistry, crude, stone, fuel, uranium
const factoryFlows = [ [from, to, family, label, kind?] ];  // kind: undefined (ж/д) | "local" (электросеть) | "drone"
```

## fleet-plan.js

```js
const fleetPlan = [{
  id: "01",          // номер линии; в UI показывается как Л01
  phase, cargo,      // этап, русское название груза
  from, to,          // id районов
  payload,           // полный груз состава 1–3
  batch?,            // партия рейса, если не полный состав
  rate,              // расход потребителя, шт/мин
  minutes,           // полный оборот, мин
  labelAt,           // ключ junctions, где рисовать подпись
  fluid?, onDemand?, note?
}];
const fleetInputs = Map<id, {rate, minutes, batch}>;  // редактируется в диспетчерской, сохраняется в localStorage
function fleetCount(service, values)  // max(1, ceil(rate*minutes/batch))
```

## item-routes.js

```js
const itemDistricts = { <districtId>: { icon, makes?: [itemId], uses?: [itemId] } };
const itemsByDistrictLink = { "<from>:<to>": [itemId] };   // какие предметы едут по ребру factoryFlows
const fleetCargoItems = { "<lineId>": itemId };            // главный предмет линии (иконка)
const catalogAliases = { <itemId>: ["народное название"] }; // для поиска в каталоге
```

## build-plan.js

```js
const buildPlan = {
  <districtId>: {
    power: "≈16 МВт" | "даёт 144 МВт",
    inputs:  [{ station, item, rate, via }],              // via: "Л01" или текст
    blocks:  [{ title, machine, count, uses?: [[item, perMin]], makes?: [[item, perMin]], note }],
    outputs: [{ station, items: [[item, perMin]], to }],
    order:   [str]                                        // порядок стройки
  }
};
```

Псевдопредметы в build-plan: `electricity`, `heat`, `research` (их нет в каталоге, build.js рисует их как ⚡, ♨, 🔬).

## item-data.js (сгенерирован)

```js
const factorioCatalog = {
  versions: { base: "2.0.77", space: "2.0.77" },
  groups: { logistics: "Логистика", … },             // 8 групп
  other: { <id>: "Name" },                            // технологии, сущности без предмета
  items:   [{ id, name, en, group, fluid, base, stack, icon, wiki, access? }],  // 316
  recipes: [{ id, name, seconds, inputs: [[id, n]], outputs: [[id, n]],
              machines: [id], locations: ["Вулкан"…], kind: "craft"|"mining"|"recycling",
              edition: "base"|"space"|"both" }]        // 1152
};
```

## metallurgy-plan.js

`metallurgyPlan`: `phases`, `goods` (цвета/иконки 7 товаров), `nodes` (узлы карты района), `rails`, `belts`, `powerLines`, `signals`, `stations` (геометрия canvas 1180×700), `furnace {speed:2, kw:180}`, `firstRouteTarget`, `yard` (двор разгрузки/погрузки и `signalGuide` Ц1/Ц2/Р1/Ц3/Р2), `installation` (signals, station, furnaceRows, furnace, expansion, stops), `outputs` (калькулятор: `target`, `seconds`, `input`, `ratio`).

## rail-lab-plan.js

`railLabPlans.<scenario>` (`yard`, `crossing`, `choice`, `passing`): `title`, `instruction`, `points {node: [x, y, label?]}`, `routes [{name, path: "a b c"}]`, `slots [{node, toward, name}]` — места для сигналов, `good {"a>b": "chain"|"regular"}` — правильный ответ, `trains [{route, progress}]`. Модель — класс `RailLab` в rail-lab-model.js (блоки, конфликты, шаг симуляции).

## Константы внутри IIFE (не глобальные)

- planner.js: `phases` (тексты этапов), `junctions` (координаты развязок и станций), `rings`, `corridors` (`[from, to, phase, bends]`), `stationLayout`, `stationNames` (имена станций в игре), `landmarks`, `labels`, `terrainLabels`.
- rail-plan.js: схемы «Первый рейс» и «Т-образный узел».
- space-plan.js: `planets` (vulcanus, fulgora, gleba, aquilo), `modules` (defense, power, processing, hub, fuel, thruster).

## Ссылочная целостность

```
fleetPlan.from/to          → factoryPlan
factoryFlows[0..1]         → factoryPlan
factoryPlan.rail           → junctions (planner.js)
fleetPlan.labelAt          → junctions
factoryPlan.family         → factoryResources
itemsByDistrictLink key    → factoryFlows (from:to)
все itemId                 → factorioCatalog.items
buildPlan key              → factoryPlan
buildPlan.blocks.machine   → factorioCatalog.items
```

Проверяется MCP-инструментом `validate_data`.
