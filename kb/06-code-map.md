# Карта кода

Все скрипты — `"use strict"`, логика страниц обёрнута в IIFE `(() => { … })()` (districts.js — в блок `{ … }`), общаются через глобальные константы данных и `CustomEvent` на `window`. Рисование — `<canvas>` 2D (карты) и SVG (build.js). Примерный объём: ~7,5 тыс. строк, из них 1,5 тыс. — сгенерированный каталог.

## Файлы

| Файл | Строк | Роль |
|---|---|---|
| index.html | 258 | Главная страница: шапка, вкладки видов, карта, ящик района, диспетчерская, каталог, космос, «Кому что везти», диагностика |
| style.css | 378 | Общие стили (тёмная тема, шрифт Inter); подключается всеми страницами |
| planner.js | 1057 | Общая карта: рельеф, коридоры, станции, карточки районов, стрелки потоков, маршруты поездов, режимы карты, ящик района, диспетчерская, зум/панорама, localStorage |
| rail-plan.js | 356 | Виды «Первый рейс» и «Т-образный узел»: схемы путей и сигналов с пошаговыми точками |
| space-plan.js | 62 | Вид «Космос и робохабы»: выбор планеты, модули платформы |
| item-catalog.js | 257 | Каталог предметов: поиск (с алиасами), карточка предмета, рецепты, кнопки районов |
| item-data.js | 1480 | **Сгенерирован** generate-catalog.cjs: `factorioCatalog` |
| item-routes.js | 102 | Связь предметов с районами/рёбрами/линиями, алиасы поиска |
| district-plan.js | 145 | Районы, семьи, потоки |
| fleet-plan.js | 70 | Линии поездов и `fleetCount()` |
| districts.html/.js/.css | 49/71/42 | Страница-сводка районов (таблица с якорями `#d-<id>`) |
| build.html/.js/.css, build-plan.js | 39/411/115/462 | Застройка: граф блоков (SVG), выбор района через `location.hash` |
| build-yard.html/.js/.css | — | Планировка стройсклада (SVG в клетках): раскладка `lines` (пути и их ресурсы), `rowsPlan` (цеха по рядам), `outSide` (куда кладутся полуфабрикаты) в начале build-yard.js, расходы из `buildPlan.build` |
| metallurgy.html/.js/.css | 192/346/110 | Металлургия: карта района, кнопки товаров, этапы, калькулятор печей |
| metallurgy-yard.js | 292 | Схема двора станций (разгрузка/погрузка) с сигналами |
| metallurgy-plan.js | 170 | Данные металлургии |
| rail-lab.html/.js/.css | 110/338/74 | Симулятор: UI, инструменты сигналов, анимация поездов |
| rail-lab-model.js | 226 | Класс `RailLab`: граф путей, блоки, проверка конфликтов, шаг симуляции |
| rail-lab-plan.js | 100 | Сценарии симулятора |
| preview.cjs | 71 | Локальный HTTP-сервер 127.0.0.1:8765 с белым списком файлов |
| generate-catalog.cjs | 192 | Генератор item-data.js из FactorioLab (base20.json, space20.json) + локаль игры + иконки wiki |
| dist/ | — | Копия сайта для деплоя (Cloudflare Pages, `.wrangler/`) |
| mcp/ | — | MCP-сервер и генератор базы знаний (этот набор) |

## planner.js — ключевые функции

| Функция | Что делает |
|---|---|
| `restore()` / `save()` | читает/пишет localStorage (`factorio-rail-plan-terrain-v6`) |
| `isActive(level)` | район/ребро видно на текущем этапе (`phase === 0 \|\| level <= phase`) |
| `makeTerrain()` | вода, подписи сторон света |
| `routeEdges(from, to, maxPhase)` | поиск пути по графу коридоров (с учётом этапа) |
| `drawDirected`, `drawFlow`, `servicePath` | стрелки потоков и пути линий |
| `drawItemRoutes()` | слой «Предметы» — где едет выбранный предмет |
| `drawFleet()` | слой «Все поезда» — линии `fleetPlan` |
| `placeFlowLabels()` | раскладка подписей без пересечений |
| `drawStations()` | значки станций у развязок |
| `drawMap()` | полная перерисовка canvas |
| `renderDrawer`, `openDrawer`, `closeDrawer`, `showDistrict`, `showItem` | боковой ящик района/предмета |
| `selectService`, `renderFleet` | диспетчерская: выбор линии, редактирование rate/minutes/batch |
| `render()` | общий рендер: карточки, панели, этап |
| `moveView`, `fit`, `zoom`, `focusMap`, `finishDrag`, `resize` | панорама, масштаб, перетаскивание карточек |

## События между модулями (window)

| Событие | Кто шлёт | Кто слушает | Смысл |
|---|---|---|---|
| `planner:district` | rail-plan.js, space-plan.js | planner.js | открыть район на общей карте (`detail` = id) |
| `planner:show-map` | — | planner.js | вернуться к общей карте |
| `planner:item-selected` | item-catalog.js | planner.js | выбран предмет в каталоге |
| `planner:item-district` | item-catalog.js | planner.js | клик по району в карточке предмета |
| `planner:catalog-state` | planner.js | item-catalog.js | синхронизация выбранного предмета |

## Другие страницы

- **build.js:** `layoutNodes(plan)` раскладывает блоки по глубине цепочки, `renderNode`, `wire` — провода-потоки между портами (`port`, `laneX`), `show(id)` — отрисовка района, `focus` — подсветка, `fmt` — формат чисел с «МВт». Район из `location.hash`, обновление по `hashchange`.
- **metallurgy.js:** `drawTerrain`, `drawFoundations`, `drawMap`, `goodButton`, `render`, `calculate` (калькулятор печей: `60 / seconds × speed` продукции с печи).
- **metallurgy-yard.js:** `rail`, `signal`, `drawMainSignals`, `paintPlatform`, `draw`, `setStation`, `showGroup`.
- **rail-lab.js:** `paint`, `drawTrain`, `trainList`, `render`, `step`/`start`/`pause`, `addTrain`, `createSignalButtons`, `loadScene`, `selectTool` (инструменты chain/regular/erase).
- **rail-lab-model.js (`RailLab`):** `buildBlocks()`, `edit(key, type)`, `add(train)`, `resetTrains()`, `spans`, `conflict`, `traffic`, `gateKey`, `wrongDirection`, `lookahead`, `inspect(train)` (почему поезд стоит), `step()`, `lamp()` (цвет сигнала).
- **districts.js:** порядок районов `order`, `chips`, `trainRow`, рендер таблицы со ссылками `#d-<id>`.
- **item-catalog.js:** индексы `producedBy`, `usedBy`, `byItemRoute`, `byItemLine`; `normalize`, `chooseItem`, `renderSearch` (релевантность), `recipeCard`, `renderItem`.

## Соглашения

- Расходы всегда **в минуту**; числа форматируются `Intl.NumberFormat("ru")`.
- id районов и предметов — латиница (`metal`, `iron-plate`); тексты — русские.
- Станции: «X +» — погрузка (поставщик), «X −» — разгрузка (потребитель). Одноимённые станции позволяют поездам самим выбирать свободную.
- Новые статические файлы нужно добавить в `assets` в preview.cjs и в `<script>`/`<link>` нужной страницы, затем скопировать в `dist/`.
