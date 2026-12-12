# Карта знаний · «Рельсовая фабрика» (Factorio)

База знаний проекта для людей и AI-агентов. Проект — статический веб-планировщик базы **Factorio 2.0 / Space Age** на русском языке: районы на кольцевой ж/д сети, поезда, застройка, металлургия, симулятор сигналов, космос.

## Как пользоваться

| Хочу… | Куда смотреть | MCP-инструмент |
|---|---|---|
| понять проект за 5 минут | [01-overview.md](01-overview.md) | `project_overview` |
| узнать, как устроены данные | [02-data-model.md](02-data-model.md) | — |
| всё о районе (что везут, что строить) | [03-districts.md](03-districts.md) | `get_district`, `list_districts` |
| поезда и линии Л01…Л30 | [04-train-lines.md](04-train-lines.md) | `list_train_lines`, `get_train_line`, `calc_trains` |
| здания и расходы в минуту по районам | [05-build-plan.md](05-build-plan.md) | `get_district` → `build`, `power_summary` |
| где какой код и как работает UI | [06-code-map.md](06-code-map.md) | `search_project` |
| ж/д сеть, сигналы, металлургия, космос | [07-network-metallurgy-space.md](07-network-metallurgy-space.md) | `get_rail_network`, `get_metallurgy`, `furnace_calc`, `get_rail_lab`, `get_space_plan` |
| поменять план (новый район/линия/цель) | [08-howto-change.md](08-howto-change.md) | промпт `change_plan`, `validate_data` |
| термины, примеры вопросов агенту | [09-glossary-faq.md](09-glossary-faq.md) | промпт `ask_planner` |
| известные расхождения в цифрах | [10-known-issues.md](10-known-issues.md) | `validate_data` |
| рецепт / цепочка производства | — | `find_item`, `get_item`, `get_recipe`, `calc_production` |
| как подключить MCP-сервер | [../mcp/README.md](../mcp/README.md) | — |

Статьи **03, 04, 05, 07, 10 генерируются** из данных командой `node mcp/gen-kb.cjs` — не правь их руками. Статьи README, 01, 02, 06, 08, 09 — ручные.

## Схема знаний

```mermaid
flowchart LR
  subgraph Данные
    DP[district-plan.js<br/>factoryPlan · factoryResources · factoryFlows]
    FP[fleet-plan.js<br/>fleetPlan · fleetCount]
    IR[item-routes.js<br/>itemDistricts · itemsByDistrictLink · fleetCargoItems · catalogAliases]
    BP[build-plan.js<br/>buildPlan]
    MP[metallurgy-plan.js]
    RL[rail-lab-plan.js]
    ID[item-data.js<br/>factorioCatalog: 316 предметов · 1152 рецепта]
  end
  subgraph Страницы
    IX[index.html<br/>planner · rail-plan · space-plan · item-catalog]
    DS[districts.html]
    BL[build.html]
    ML[metallurgy.html]
    RLH[rail-lab.html]
  end
  GEN[generate-catalog.cjs<br/>FactorioLab + локаль игры] --> ID
  DP --> IX & DS & BL
  FP --> IX & DS & BL & ML
  IR --> IX
  ID --> IX & BL
  BP --> BL
  MP --> ML
  RL --> RLH
  Данные --> MCP[mcp/server.cjs<br/>MCP для AI-агента]
  MCP --> KB[kb/*.md]
```

## Ключевые сущности и связи

- **Район** (`factoryPlan[id]`, 21 шт.) — производственная зона со станцией у кольца. id: `ore, iron2, copper, bulk, steam, metal, fuel, build, circuits, robots, science, oilfield, oil, mechanics, military, arsenal, launch, robocargo, uranium, fuelcells, power`.
- **Поток** (`factoryFlows`) — логическая связь «район → район» с подписью груза и цветом семьи; `kind`: `rail` (по умолчанию), `local` (электросеть), `drone` (роботы).
- **Линия** (`fleetPlan`, Л01…Л30) — конкретный поездной маршрут с расходом/мин, оборотом и партией → число поездов.
- **Предмет** (`factorioCatalog.items`) — id как в игре (`iron-plate`), русское имя, иконка с wiki. Связан с районами (`itemDistricts`), рёбрами (`itemsByDistrictLink`), линиями (`fleetCargoItems`).
- **Блок застройки** (`buildPlan[id].blocks`) — группа одинаковых машин с расходом/выпуском в минуту.
- **Этап** (`phase`): 1 — энергия и плиты (8 районов), 2 — цехи и роботы (7), 3 — наука, уран, космос (6). Кнопка «Вся сеть» (phase 0 в planner.js) показывает всё сразу.
