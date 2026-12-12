#!/usr/bin/env node
"use strict";

// Генерирует справочные статьи kb/ из данных проекта, чтобы база знаний не расходилась с кодом.
// Запуск после любых правок данных:  node mcp/gen-kb.cjs
// Ручные статьи (README, 01, 02, 06, 08, 09) этот скрипт не трогает.

const fs = require("node:fs");
const path = require("node:path");
const { load, trainCount, ROOT, PHASE_NAMES } = require("./data.cjs");
const { validate } = require("./server.cjs");

const d = load();
const KB = path.join(ROOT, "kb");
fs.mkdirSync(KB, { recursive: true });

const name = id => d.items.get(id)?.name || d.catalog.other[id] || ({ electricity: "Электричество", research: "Исследования", heat: "Тепло" })[id] || id;
const title = id => d.factoryPlan[id]?.title || id;
const n = v => typeof v === "number" ? v.toLocaleString("ru-RU", { maximumFractionDigits: 1 }) : v;
const cell = s => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const header = (t, src) => "<!-- СГЕНЕРИРОВАНО mcp/gen-kb.cjs из " + src + ". Не редактируй вручную — правь данные и перезапусти генератор. -->\n\n# " + t + "\n\n";
const write = (file, text) => { fs.writeFileSync(path.join(KB, file), text.trimEnd() + "\n"); console.log("kb/" + file); };
const pairs = list => (list || []).map(([i, r]) => name(i) + " `" + i + "` " + n(r) + "/мин").join("; ");

// ── 03 Районы ──
{
  let md = header("Районы фабрики", "district-plan.js, item-routes.js, build-plan.js");
  md += "Всего районов: **" + Object.keys(d.factoryPlan).length + "**. Координаты — на холсте общей карты 1720×1190. Этап 1–3 — очередь стройки (0 в UI = «Вся сеть»).\n\n";
  md += "| id | Название | Тип | Этап | Семья | Станция в игре | Энергия |\n|---|---|---|---|---|---|---|\n";
  for (const [id, x] of Object.entries(d.factoryPlan))
    md += "| `" + id + "` | " + cell(x.title) + " | " + x.kind + " | " + x.phase + " | " + x.family + " | " + cell(d.map.stationNames[id] || "—") + " | " + cell(d.buildPlan[id]?.power || "—") + " |\n";
  md += "\n## Семьи ресурсов (цвета карты)\n\n" + Object.entries(d.factoryResources).map(([k, v]) => "- `" + k + "` — " + v.label + " (" + v.color + ")").join("\n") + "\n";
  for (const [id, x] of Object.entries(d.factoryPlan)) {
    md += "\n---\n\n## " + x.title + " · `" + id + "`\n\n";
    md += "**" + x.kind + "** · " + x.short + " · " + PHASE_NAMES[x.phase] + " · семья `" + x.family + "`\n\n";
    md += "- **Приходит:** " + x.incoming.join(" ") + "\n";
    md += "- **Оборудование:**\n" + x.equipment.map(e => "  - " + e).join("\n") + "\n";
    md += "- **Уходит:** " + x.outgoing.join(" ") + "\n";
    md += "- **Контрольная точка:** " + x.checkpoint + "\n";
    const it = d.itemDistricts[id] || {};
    if (it.makes) md += "- **Производит:** " + it.makes.map(i => name(i) + " `" + i + "`").join(", ") + "\n";
    if (it.uses) md += "- **Использует:** " + it.uses.map(i => name(i) + " `" + i + "`").join(", ") + "\n";
    const fin = d.factoryFlows.filter(f => f.to === id), fout = d.factoryFlows.filter(f => f.from === id);
    if (fin.length) md += "- **Потоки внутрь:** " + fin.map(f => title(f.from) + " → «" + f.label + "»" + (f.kind !== "rail" ? " (" + f.kind + ")" : "")).join("; ") + "\n";
    if (fout.length) md += "- **Потоки наружу:** " + fout.map(f => "«" + f.label + "» → " + title(f.to) + (f.kind !== "rail" ? " (" + f.kind + ")" : "")).join("; ") + "\n";
    const lin = d.fleetPlan.filter(s => s.to === id), lout = d.fleetPlan.filter(s => s.from === id);
    if (lin.length) md += "- **Поезда внутрь:** " + lin.map(s => "Л" + s.id + " " + s.cargo + " " + n(s.rate) + "/мин из «" + title(s.from) + "»").join("; ") + "\n";
    if (lout.length) md += "- **Поезда наружу:** " + lout.map(s => "Л" + s.id + " " + s.cargo + " " + n(s.rate) + "/мин в «" + title(s.to) + "»").join("; ") + "\n";
    md += "\nПодробная застройка — [05-build-plan.md](05-build-plan.md#" + id + ").\n";
  }
  write("03-districts.md", md);
}

// ── 04 Линии ──
{
  let md = header("Ж/д линии и поезда", "fleet-plan.js, item-routes.js (fleetCargoItems)");
  md += "Стандарт состава **1–3**: 1 локомотив + 3 вагона. `payload` — полный груз состава, `batch` — партия рейса (если меньше полного). " +
    "Поездов = `max(1, ceil(rate × minutes / batch))` — функция `fleetCount()` в fleet-plan.js. Время оборота — примерное, не замер сохранения.\n\n" +
    "Цель плана: 30 пакетов/мин каждой науки (красная, зелёная, серая, синяя, фиолетовая, жёлтая), Factorio 2.0, без продуктивности.\n\n";
  md += "| Линия | Этап | Груз | Предмет | Откуда → Куда | /мин | Оборот, мин | Партия | Поездов | Особое |\n|---|---|---|---|---|---|---|---|---|---|\n";
  const sorted = [...d.fleetPlan].sort((a, b) => Number(a.id) - Number(b.id));
  let total = 0;
  for (const s of sorted) {
    const batch = s.batch ?? s.payload, t = trainCount(s.rate, s.minutes, batch);
    total += t;
    md += "| Л" + s.id + " | " + s.phase + " | " + cell(s.cargo) + " | `" + (d.fleetCargoItems[s.id] || "") + "` | " + title(s.from) + " → " + title(s.to) +
      " | " + n(s.rate) + " | " + s.minutes + " | " + n(batch) + " | " + t + " | " + [s.fluid && "жидкость", s.onDemand && "по запросу"].filter(Boolean).join(", ") + " |\n";
  }
  md += "\n**Итого поездов по формуле: " + total + "** (номера Л17 и Л18 не используются).\n\n## Заметки по линиям\n\n";
  for (const s of sorted) if (s.note) md += "- **Л" + s.id + " · " + s.cargo + ":** " + s.note + "\n";
  md += "\n## Станции металлургии (имена в игре)\n\n" + d.metallurgyPlan.installation.stops.map(([l, st, w]) => "- **" + l + "** " + st + " — " + w).join("\n") + "\n";
  write("04-train-lines.md", md);
}

// ── 05 Застройка ──
{
  let md = header("План застройки районов", "build-plan.js");
  md += "Допущения: сборочный автомат 2 (скорость 0,75), электропечь (2), химзавод и НПЗ (1), электробур 30 руды/мин, без модулей. Все величины — в минуту.\n";
  for (const [id, b] of Object.entries(d.buildPlan)) {
    md += "\n---\n\n## " + title(id) + " <a id=\"" + id + "\"></a>\n\n`" + id + "` · энергия: **" + b.power + "**\n\n";
    if (b.inputs.length) md += "**Входы:**\n\n" + b.inputs.map(i => "- " + name(i.item) + " `" + i.item + "` " + n(i.rate) + "/мин — станция «" + i.station + "»" + (i.via ? " · " + i.via : "")).join("\n") + "\n\n";
    md += "| Блок | Машина | Кол-во | Потребляет | Производит | Примечание |\n|---|---|---|---|---|---|\n";
    for (const bl of b.blocks) md += "| " + cell(bl.title) + " | " + name(bl.machine) + " `" + bl.machine + "` | " + bl.count + " | " + cell(pairs(bl.uses)) + " | " + cell(pairs(bl.makes)) + " | " + cell(bl.note) + " |\n";
    md += "\n**Выходы:**\n\n" + b.outputs.map(o => "- «" + o.station + "»: " + pairs(o.items) + " → " + o.to).join("\n") + "\n";
    if (b.order?.length) md += "\n**Порядок стройки:**\n\n" + b.order.map((o, i) => (i + 1) + ". " + o).join("\n") + "\n";
  }
  write("05-build-plan.md", md);
}

// ── 07 Сеть, металлургия, симулятор, космос ──
{
  let md = header("Ж/д сеть, металлургия, симулятор сигналов, космос", "planner.js, metallurgy-plan.js, rail-lab-plan.js, space-plan.js");
  md += "## Этапы стройки (панель «Порядок строительства»)\n\n";
  d.map.phases.forEach(([btn, head, notes], i) => { md += "### " + i + ". " + btn + " — " + head + "\n\n" + notes.map(x => "- " + x).join("\n") + "\n\n"; });
  md += "## Перенос на свою карту\n\n" + d.map.terrainLabels.map(x => "- " + x).join("\n") + "\n\n";
  md += "## Топология общей карты\n\nКольцевые развязки (`rings`): " + d.map.rings.map(r => "`" + r + "`").join(", ") + ".\n\n";
  md += "Коридоры (двухпутка, этап постройки):\n\n" + d.map.corridors.map(c => "- `" + c.from + "` ↔ `" + c.to + "` (этап " + c.phase + ")").join("\n") + "\n\n";
  md += "Имена станций, уже существующих в игре:\n\n" + Object.entries(d.map.stationNames).map(([k, v]) => "- `" + k + "` — «" + v + "»").join("\n") + "\n\n";
  const m = d.metallurgyPlan;
  md += "## Металлургия (metallurgy.html)\n\nЭлектропечь: скорость " + m.furnace.speed + ", " + m.furnace.kw + " кВт. Цель первого рейса: " + JSON.stringify(m.firstRouteTarget) + ".\n\n";
  md += "### Этапы района\n\n" + m.phases.map((p, i) => (i + 1) + ". **" + p.title + "** — " + p.note).join("\n") + "\n\n";
  md += "### Узлы карты района\n\n" + Object.entries(m.nodes).map(([k, v]) => "- **" + v.title + "** `" + k + "` (этап " + v.phase + ", " + v.tag + "): " + v.details.join(" ")).join("\n") + "\n\n";
  md += "### Двор станций\n\n";
  for (const part of [m.yard.unload, m.yard.load]) md += "**" + part.title + "** — " + part.note + "\n\n" + part.stations.map(([l, st, item, note]) => "- Л" + l + " «" + st + "» (`" + item + "`): " + note).join("\n") + "\n\n";
  md += "### Сигналы двора\n\n" + m.yard.signalGuide.map(([c, t, x]) => "- **" + c + " · " + t + "** — " + x).join("\n") + "\n\n";
  for (const [key, label] of [["signals", "Установка сигналов"], ["station", "Станция разгрузки"], ["furnace", "Блок электропечей"], ["expansion", "Расширение"]])
    md += "### " + label + "\n\n" + m.installation[key].map(([t, x]) => "- **" + t + "** — " + x).join("\n") + "\n\n";
  md += "Ряд печей (сверху вниз): " + m.installation.furnaceRows.map(([t]) => t).join(" / ") + "\n\n";
  md += "### Калькулятор выпуска\n\n| Продукт | Цель/мин | Время рецепта, с | Сырьё | Сырья на 1 |\n|---|---|---|---|---|\n" +
    m.outputs.map(o => "| " + name(o.id) + " | " + o.target + " | " + o.seconds + " | " + name(o.input) + " | " + o.ratio + " |").join("\n") + "\n\n";
  md += "## Симулятор сигналов (rail-lab.html)\n\nТипы сигналов: `chain` — проходной (цепной), ставят перед пересечениями/слияниями; `regular` — обычный, после конфликтной зоны, где поезд помещается целиком.\n\n";
  for (const [id, p] of Object.entries(d.railLabPlans))
    md += "### " + p.title + " · `" + id + "`\n\n" + p.instruction + "\n\nМаршруты: " + p.routes.map(r => r.name).join("; ") + ".\n\nПравильный ответ: " +
      Object.entries(p.good).map(([slot, t]) => "`" + slot + "` = " + t).join(", ") + "\n\n";
  md += "## Космос (Space Age)\n\n";
  for (const p of d.space.planets) md += "### " + p.name + " · `" + p.id + "`\n\n- **Везти:** " + p.cargo.join(" ") + "\n- **Экспорт:** " + p.exports.join(" ") + "\n- **Проверить:** " + p.check + "\n\n";
  md += "### Модули платформы\n\n" + Object.entries(d.space.modules).map(([k, v]) => "- **" + k + "** — " + v).join("\n") + "\n";
  write("07-network-metallurgy-space.md", md);
}

// ── 10 Известные расхождения ──
{
  const v = validate();
  let md = header("Известные расхождения в данных", "validate_data (mcp/server.cjs)");
  md += "Результат автоматической проверки: ошибок **" + v.counts.error + "**, предупреждений **" + v.counts.warn + "**, заметок **" + v.counts.info + "**.\n\n" +
    "- `error` — битая ссылка (район/предмет не существует), ломает карту.\n- `warn` — вероятная опечатка/рассинхрон текста и цифр.\n- `info` — сознательные упрощения (общая погрузка для нескольких линий, малые попутные грузы).\n\n";
  for (const level of ["error", "warn", "info"]) {
    const list = v.issues.filter(i => i.level === level);
    if (list.length) md += "## " + level + "\n\n" + list.map(i => "- " + i.msg).join("\n") + "\n\n";
  }
  md += "Перепроверка: MCP-инструмент `validate_data` или `node mcp/gen-kb.cjs`.\n";
  write("10-known-issues.md", md);
}
