# MCP-сервер `factorio-planner`

Отвечает AI-агенту (Claude Code, Claude Desktop, Cursor и др.) на вопросы о проекте «Рельсовая фабрика». Читает те же JS-файлы данных, что и сайт, поэтому ответы всегда совпадают с текущим планом. Чистый Node.js ≥ 18, без `npm install`.

## Файлы

| Файл | Назначение |
|---|---|
| `server.cjs` | MCP-сервер (stdio, JSON-RPC 2.0): инструменты, ресурсы `kb://`, промпты |
| `data.cjs` | Загрузка данных из district-plan.js, fleet-plan.js, item-data.js и др. в изолированном `vm` |
| `gen-kb.cjs` | Генерирует статьи `kb/03, 04, 05, 07, 10` из данных |
| `selftest.cjs` | Проверка сервера через реальный stdio-обмен |

## Подключение

**Claude Code** — в проекте уже есть `.mcp.json`; при открытии папки Claude Code предложит включить сервер `factorio-planner`. Либо вручную:

```powershell
claude mcp add factorio-planner -- node mcp/server.cjs
```

**Claude Desktop** — `%APPDATA%\Claude\claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "factorio-planner": {
      "command": "node",
      "args": ["<ПУТЬ_К_ПРОЕКТУ>\\mcp\\server.cjs"]
    }
  }
}
```

**Cursor / другие** — тот же блок `command` + `args` с абсолютным путём.

## Инструменты

| Инструмент | Для чего |
|---|---|
| `project_overview` | Сводка проекта, страницы, цели, счётчики |
| `list_districts` | Районы (фильтр по этапу) |
| `get_district` | Полная карточка района: потоки, поезда, здания, порядок стройки (id или русское название) |
| `list_train_lines` / `get_train_line` | Линии Л01…Л30 с расчётом поездов |
| `calc_trains` | Сколько поездов: свои числа или числа линии с переопределением |
| `find_item` / `get_item` / `get_recipe` | Каталог: поиск по ру/en/алиасам, рецепты, где делается/используется/едет |
| `calc_production` | Цепочка: машины и сырьё в минуту для заданного выпуска |
| `furnace_calc` | Электропечи для железа/меди/стали/кирпича |
| `power_summary` | Энергобаланс по районам |
| `get_metallurgy` | Металлургия: узлы, двор, сигналы, установка |
| `get_rail_network` | Кольца, коридоры, имена станций, тексты этапов |
| `get_rail_lab` | Сценарии симулятора и правильные ответы |
| `get_space_plan` | Планеты Space Age и модули платформы |
| `search_project` | Полнотекстовый поиск по коду и kb (файл:строка) |
| `read_kb` | Статья базы знаний |
| `validate_data` | Проверка согласованности данных и `dist/` |
| `reload_data` | Перечитать данные после правок |

**Ресурсы:** `kb://README.md`, `kb://01-overview.md` … — все статьи `kb/`.
**Промпты:** `ask_planner` (вопрос о фабрике), `change_plan` (спланировать правку данных).

## Проверка

```powershell
node mcp/selftest.cjs
```

```powershell
node mcp/gen-kb.cjs
```

Сервер пишет в stdout только JSON-RPC; ошибки инструментов возвращаются как `isError: true` с текстом на русском.
