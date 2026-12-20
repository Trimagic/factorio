<!-- СГЕНЕРИРОВАНО mcp/gen-kb.cjs из validate_data (mcp/server.cjs). Не редактируй вручную — правь данные и перезапусти генератор. -->

# Известные расхождения в данных

Результат автоматической проверки: ошибок **0**, предупреждений **5**, заметок **19**.

- `error` — битая ссылка (район/предмет не существует), ломает карту.
- `warn` — вероятная опечатка/рассинхрон текста и цифр.
- `info` — сознательные упрощения (общая погрузка для нескольких линий, малые попутные грузы).

## warn

- Л02: в заметке 4 поезд(а), а формула ceil(rate·minutes/batch) даёт 3
- Л27: в заметке 3 поезд(а), а формула ceil(rate·minutes/batch) даёт 2
- itemsByDistrictLink[military:science] есть, а потока в factoryFlows нет
- dist/build-yard.css отличается от исходника — пересобери dist
- dist/build-yard.html отличается от исходника — пересобери dist

## info

- Номер линии Л17 пропущен
- Номер линии Л18 пропущен
- buildPlan.build: вход steel-plate через Л12, а линия идёт в mechanics
- buildPlan.build: вход stone через Л04, а линия идёт в metal
- buildPlan.build: вход electronic-circuit через Л09, а линия идёт в science
- buildPlan.robots: вход steel-plate через Л12, а линия идёт в mechanics
- buildPlan.science: iron-plate 335/мин ≠ fleetPlan Л23 200/мин
- buildPlan.science: copper-plate 45/мин ≠ fleetPlan Л24 30/мин
- buildPlan.science: вход steel-plate через Л12, а линия идёт в mechanics
- buildPlan.mechanics: вход electronic-circuit через Л09, а линия идёт в science
- buildPlan.military: вход steel-plate через Л12, а линия идёт в mechanics
- buildPlan.military: вход electronic-circuit через Л09, а линия идёт в science
- buildPlan.arsenal: explosives 11/мин ≠ fleetPlan Л29 19/мин
- buildPlan.arsenal: plastic-bar 8/мин ≠ fleetPlan Л29 19/мин
- buildPlan.arsenal: вход steel-plate через Л12, а линия идёт в mechanics
- buildPlan.launch: steel-plate 36/мин ≠ fleetPlan Л30 61/мин
- buildPlan.launch: copper-plate 18.8/мин ≠ fleetPlan Л30 61/мин
- buildPlan.robocargo: transport-belt 20/мин ≠ fleetPlan Л20 25/мин
- buildPlan.power: uranium-fuel-cell 0.3/мин ≠ fleetPlan Л22 2/мин

Перепроверка: MCP-инструмент `validate_data` или `node mcp/gen-kb.cjs`.
