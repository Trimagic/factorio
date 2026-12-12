# Рельсовая фабрика · Factorio planner

Статический сайт-планировщик базы Factorio 2.0 + Space Age (HTML/CSS/vanilla JS, без сборки и npm). Интерфейс и ответы — на русском.

## Где знания

- **База знаний:** `kb/README.md` — карта знаний и оглавление. Статьи 03, 04, 05, 07, 10 генерируются (`node mcp/gen-kb.cjs`), не правь их руками.
- **MCP-сервер `factorio-planner`** (`.mcp.json` → `mcp/server.cjs`): для вопросов о районах, поездах, предметах, расчётах используй его инструменты (`project_overview`, `get_district`, `list_train_lines`, `calc_trains`, `get_item`, `calc_production`, `furnace_calc`, `power_summary`, `search_project`, `validate_data`), а не пересказ из памяти.

## Команды

- Локальный просмотр: `node preview.cjs` → http://127.0.0.1:8765 (launch-конфиг `factorio-plan`).
- Проверка MCP: `node mcp/selftest.cjs`.
- Пересобрать справочник kb: `node mcp/gen-kb.cjs`.

## Правила правок

- Данные: `district-plan.js`, `fleet-plan.js`, `item-routes.js`, `build-plan.js`, `metallurgy-plan.js`, `rail-lab-plan.js`; топология сети — константы в начале `planner.js`. Порядок действий — `kb/08-howto-change.md`.
- `item-data.js` сгенерирован `generate-catalog.cjs` — не редактировать вручную.
- Новый файл сайта → добавить в `assets` в `preview.cjs`, подключить на странице, скопировать в `dist/`.
- После правок данных: `validate_data` (или `node mcp/gen-kb.cjs`) и синхронизация `dist/`.
- Расходы — в минуту; без модулей; поезд 1–3.
