# Как менять план

После любой правки данных: `reload_data` → `validate_data` (MCP) или `node mcp/gen-kb.cjs`, затем открыть страницы через `node preview.cjs` и скопировать изменённые файлы в `dist/`.

## Добавить район

1. **district-plan.js** — запись в `factoryPlan`: `x, y` на холсте 1720×1190, `rail` (ключ развязки), `kind`, `title`, `short`, `phase`, `family`, `incoming/equipment/outgoing/checkpoint`.
2. **planner.js** — точка в `junctions` (если у района своя станция) и коридор в `corridors`: `["<кольцо>", "<id>", phase, [точки изгиба]]`. При необходимости `stationNames` / `stationLayout`.
3. **district-plan.js** — потоки в `factoryFlows`: `["from", "to", "family", "Подпись груза"]`.
4. **item-routes.js** — `itemDistricts[id] = { icon, makes, uses }` и `itemsByDistrictLink["from:to"]` для каждого нового потока.
5. **build-plan.js** — `buildPlan[id]` с `power`, `inputs`, `blocks`, `outputs`, `order`.
6. **districts.js / build.js** — добавить id в массив `order`, если важен порядок (иначе район попадёт в конец).

## Добавить ж/д линию

1. **fleet-plan.js** — объект в `fleetPlan` со свободным `id` (сейчас свободны 17, 18, 31+), `phase, cargo, from, to, payload, batch?, rate, minutes, labelAt, note`.
2. **item-routes.js** — `fleetCargoItems[id] = "<itemId>"`.
3. Проверить, что ребро `from:to` есть в `factoryFlows` и `itemsByDistrictLink`.
4. Число поездов считается само (`fleetCount`); в `note` его лучше не писать цифрой или сверять с `calc_trains`.
5. Если линия касается металлургии — `metallurgyPlan.yard`/`installation.stops`.

## Поменять цель производства (например, 60 науки/мин вместо 30)

1. `calc_production` для каждого пакета на новую цель → новые расходы по промежуточным продуктам и сырью.
2. Обновить `rate` в `fleetPlan` и `count`/`uses`/`makes` в `buildPlan` пропорционально.
3. Пересчитать поезда (`calc_trains`), буры (30 руды/мин на бур), печи (`furnace_calc`), энергию (`power_summary`).
4. Обновить тексты `note`, `checkpoint`, комментарий в шапке fleet-plan.js и build-plan.js.

## Обновить каталог предметов (новая версия игры)

```powershell
node generate-catalog.cjs <путь к factoriolab/src/data> <путь к Factorio/data>
```

Нужны `base20.json`, `space20.json`, `license.txt` из FactorioLab и локаль `ru` игры. Скрипт обращается к wiki.factorio.com за иконками. Перезаписывает `item-data.js` и `catalog-license.txt`.

## Добавить страницу или файл

- HTML/JS/CSS положить в корень, подключить на странице, добавить в `assets` в **preview.cjs** (иначе 404 и сервер не стартует), добавить ссылку в `<nav>` других страниц, скопировать в `dist/`.

## Добавить сценарий в симулятор

`rail-lab-plan.js` → новый ключ в `railLabPlans` с `points`, `routes`, `slots`, `good`, `trains`; кнопка сценария в rail-lab.html.
