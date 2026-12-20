"use strict";

// Подробная застройка каждого района: здания, рецепты и потоки в минуту.
// Сборочный автомат 2 (скорость 0,75), электропечь (2), химзавод и НПЗ (1), электробур 30 руды/мин. Без модулей.
// inputs: что приезжает; blocks: группы зданий; outputs: что уезжает. Пары [предмет, в минуту].
const buildPlan = {
  ore: {
    power: "≈16 МВт",
    inputs: [],
    blocks: [
      { title: "Буры на залежи", machine: "electric-mining-drill", count: 179, makes: [["iron-ore", 5367]], note: "30 руды/мин с бура, ленты к погрузке" },
      { title: "Погрузка «Железная руда +»", machine: "train-stop", count: 2, uses: [["iron-ore", 5367]], makes: [["iron-ore", 5367]], note: "два кармана, по 6 манипуляторов на вагон, сундуки-буфер" }
    ],
    outputs: [
      { station: "Железная руда +", items: [["iron-ore", 5367]], to: "Плавка · Л01, 5 поездов" }
    ],
    order: ["Сначала 40–50 буров и один карман погрузки: этого хватает на первый поезд.","Добавляй буры рядами, пока погрузка не перестанет ждать руду.","Второй карман — когда поезда начнут стоять в очереди."]
  },
  iron2: {
    power: "≈6 МВт",
    inputs: [],
    blocks: [
      { title: "Буры на дальней залежи", machine: "electric-mining-drill", count: 67, makes: [["iron-ore", 2000]], note: "резерв, когда первая шахта истощается" },
      { title: "Погрузка «Железная руда +»", machine: "train-stop", count: 1, uses: [["iron-ore", 2000]], makes: [["iron-ore", 2000]], note: "то же имя станции — поезда Л01 едут сюда сами" }
    ],
    outputs: [
      { station: "Железная руда +", items: [["iron-ore", 2000]], to: "Плавка · те же поезда Л01" }
    ],
    order: ["Ставь заранее, пока первая шахта ещё работает.","Лимит поездов 1–2, по заполнению сундуков."]
  },
  copper: {
    power: "≈10 МВт",
    inputs: [],
    blocks: [
      { title: "Буры на залежи", machine: "electric-mining-drill", count: 114, makes: [["copper-ore", 3420]], note: "30 руды/мин с бура" },
      { title: "Погрузка «Медная руда +»", machine: "train-stop", count: 1, uses: [["copper-ore", 3420]], makes: [["copper-ore", 3420]], note: "один карман, второй — по очереди поездов" }
    ],
    outputs: [
      { station: "Медная руда +", items: [["copper-ore", 3420]], to: "Плавка · Л02, 4 поезда" }
    ],
    order: ["Буры и погрузка сразу на полную: медь — второй по объёму груз.","Следи за выработкой залежи: медь нужна микросхемам постоянно."]
  },
  bulk: {
    power: "≈8 МВт",
    inputs: [],
    blocks: [
      { title: "Угольные буры", machine: "electric-mining-drill", count: 92, makes: [["coal", 2760]], note: "ТЭС 2 160, НПЗ 336,8, гранаты 150, заправка 110" },
      { title: "Каменные буры", machine: "electric-mining-drill", count: 36, makes: [["stone", 1080]], note: "две залежи: «Добыча камень 1» и «2»" },
      { title: "Погрузка угля", machine: "train-stop", count: 2, uses: [["coal", 2756.8]], makes: [["coal", 2756.8]], note: "«Уголь +»: два кармана, один груз" },
      { title: "Погрузка камня", machine: "train-stop", count: 2, uses: [["stone", 1052.2]], makes: [["stone", 1052.2]], note: "«Камень +» на каждой залежи" }
    ],
    outputs: [
      { station: "Уголь +", items: [["coal", 2160]], to: "ТЭС · Л27, 3 поезда" },
      { station: "Уголь +", items: [["coal", 336.8]], to: "НПЗ 336,8 (пластик, взрывчатка) · Л03" },
      { station: "Уголь +", items: [["coal", 150]], to: "Научный центр (гранаты) · Л28" },
      { station: "Камень +", items: [["stone", 1052.2]], to: "Плавка 846,4 · Л04, стройсклад 205.8" },
      { station: "Уголь +", items: [["coal", 110]], to: "Заправка · по запросу" }
    ],
    order: ["Уголь для ТЭС — самое первое: без него нет электричества.","Камень — когда пошли электропечи и рельсы."]
  },
  steam: {
    power: "даёт 144 МВт",
    inputs: [
      { station: "Уголь −", item: "coal", rate: 2160, via: "Л27 из «Камня и угля»" }
    ],
    blocks: [
      { title: "Прибрежные насосы", machine: "offshore-pump", count: 4, makes: [["water", 28800]], note: "по одному на блок; 4-й блок — к этапу 2" },
      { title: "Бойлеры", machine: "boiler", count: 80, uses: [["coal", 2160], ["water", 28800]], makes: [["steam", 288000]], note: "4 ряда по 20, уголь лентой вдоль ряда" },
      { title: "Паровые двигатели", machine: "steam-engine", count: 160, uses: [["steam", 288000]], makes: [["electricity", 144]], note: "по 2 на бойлер, 900 кВт каждый" }
    ],
    outputs: [
      { station: "Общая сеть", items: [["electricity", 144]], to: "Все районы · МВт" }
    ],
    order: ["Первый блок (1 насос, 20 бойлеров, 40 двигателей) — до всего остального.","Сундуки-буфер угля на 15–20 минут у разгрузки.","Блоки 2–3 — к первому этапу, 4-й — к началу второго: нагрузка второго этапа около 125 МВт.","На третьем этапе нагрузка около 135 МВт, АЭС даёт ещё 40 МВт запаса."]
  },
  metal: {
    power: "≈57 МВт",
    inputs: [
      { station: "Железная руда −", item: "iron-ore", rate: 5367, via: "Л01" },
      { station: "Медная руда −", item: "copper-ore", rate: 3420, via: "Л02" },
      { station: "Камень −", item: "stone", rate: 846.4, via: "Л04" },
      { station: "Прибрежный насос", item: "water", rate: 150, via: "1 насос — на бетон" }
    ],
    blocks: [
      { title: "Железо", machine: "electric-furnace", count: 144, uses: [["iron-ore", 5365.4]], makes: [["iron-plate", 5365.4]], note: "ряды по 10 печей, 375 плит/мин с ряда" },
      { title: "Сталь", machine: "electric-furnace", count: 70, uses: [["iron-plate", 2624]], makes: [["steel-plate", 524.8]], note: "5 железа → 1 сталь, 16 сек" },
      { title: "Медь", machine: "electric-furnace", count: 92, uses: [["copper-ore", 3420]], makes: [["copper-plate", 3420]], note: "отдельная линия и разгрузка" },
      { title: "Кирпич", machine: "electric-furnace", count: 12, uses: [["stone", 846.4]], makes: [["stone-brick", 423.2]], note: "2 камня → 1 кирпич" },
      { title: "Бетон", machine: "assembling-machine-2", count: 1, uses: [["stone-brick", 7.5], ["iron-ore", 1.5], ["water", 150]], makes: [["concrete", 15]], note: "у буфера кирпича: 5 кирпичей + 1 руда + 100 воды → 10 бетона за 10 сек, до 45/мин с автомата; руда — отводом с разгрузки Л01" }
    ],
    outputs: [
      { station: "Железные плиты +", items: [["iron-plate", 2741.4]], to: "Микросхемы 1 363, оборона 428, стройсклад 388,4, наука 335, механика 181,2, роботы 18, НПЗ 16,4, арсенал 10,7, уран 0,3" },
      { station: "Медные плиты +", items: [["copper-plate", 3420]], to: "Микросхемы 2 479, механика 820, наука 45, оборона 42, верфь 18,8, стройсклад 10,2" },
      { station: "Сталь +", items: [["steel-plate", 524.8]], to: "стройсклад 197,5, механика 127,3, наука 108, верфь 36, оборона 25, роботы 21, арсенал 10" },
      { station: "Кирпич +", items: [["stone-brick", 415.7]], to: "наука 250, оборона 160, стройсклад 5,7" },
      { station: "Бетон +", items: [["concrete", 15]], to: "Стройсклад: железобетон 10, ядерное 3,2, дороги 1,8 · по запросу партией" }
    ],
    order: ["Железо: первые 2 ряда по 10 печей у разгрузки Л01.","Медь — такой же блок у разгрузки Л02.","Сталь отдельным рядом из железных плит, кирпич — 11 печей в конце.","Выходы — в буфер перед погрузкой, микросхемам — прямой лентой."]
  },
  fuel: {
    power: "≈1 МВт",
    inputs: [
      { station: "Уголь −", item: "coal", rate: 110, via: "угольный поезд по запросу, со станции «Уголь +»" }
    ],
    blocks: [
      { title: "Заправочные карманы", machine: "train-stop", count: 2, uses: [["coal", 90]], makes: [["coal", 90]], note: "уголь манипулятором в каждый локомотив, сундук-буфер" },
      { title: "Аварийная котельная", machine: "boiler", count: 2, uses: [["coal", 20]], makes: [["electricity", 1.8]], note: "2 бойлера + 4 паровых двигателя: насосы и манипуляторы при блэкауте" }
    ],
    outputs: [
      { station: "Локомотивы", items: [["coal", 90]], to: "Все поезда · прерывание «мало топлива»" },
      { station: "Аварийная сеть", items: [["electricity", 1.8]], to: "Насосы и манипуляторы при блэкауте" }
    ],
    order: ["Один карман сразу — у разгрузки на плавке.","Прерывание расписания «топлива меньше N» у всех поездов.","Котельная резерва отдельной сетью, через выключатель."]
  },
  build: {
    power: "≈7 МВт",
    inputs: [
      { station: "Железо −", item: "iron-plate", rate: 388.4, via: "с плавки" },
      { station: "Сталь −", item: "steel-plate", rate: 197.5, via: "Л12" },
      { station: "Камень −", item: "stone", rate: 205.8, via: "Л04" },
      { station: "Медь −", item: "copper-plate", rate: 10.2, via: "с плавки" },
      { station: "Жидкости −", item: "lubricant", rate: 23.6, via: "вторая цистерна в том же рейсе с НПЗ" },
      { station: "Схемы −", item: "electronic-circuit", rate: 26.2, via: "Л09" },
      { station: "Схемы −", item: "advanced-circuit", rate: 5.8, via: "Л10, вагон по запросу" },
      { station: "Двигатели −", item: "engine-unit", rate: 2.1, via: "из механики, по запросу" },
      { station: "Схемы −", item: "battery", rate: 0.4, via: "Л10, тот же вагон по запросу" },
      { station: "Кирпич −", item: "stone-brick", rate: 5.7, via: "с плавки" },
      { station: "Бетон −", item: "concrete", rate: 15, via: "с плавки, по запросу партией" },
      { station: "Жидкости −", item: "water", rate: 50, via: "цистерна с НПЗ по запросу" },
      { station: "Схемы −", item: "processing-unit", rate: 0.4, via: "по запросу" },
      { station: "Двигатели −", item: "electric-engine-unit", rate: 0.4, via: "из механики, по запросу" }
    ],
    blocks: [
      { title: "Железные пруты", machine: "assembling-machine-2", count: 1, uses: [["iron-plate", 88.85]], makes: [["iron-stick", 177.7]], note: "рельсам 155, опорам и станциям 19, железобетону 4; автомат загружен почти полностью (180/мин)" },
      { title: "Рельсы", machine: "assembling-machine-2", count: 2, uses: [["stone", 155], ["steel-plate", 155], ["iron-stick", 155]], makes: [["rail", 310]], note: "300 фиолетовой науке, 10 на расширение сети" },
      { title: "Опоры, подстанции, накопители", machine: "assembling-machine-2", count: 4, uses: [["iron-stick", 18], ["steel-plate", 11.33], ["copper-cable", 9.8], ["advanced-circuit", 0.67], ["battery", 0.42], ["iron-plate", 0.17]], makes: [["medium-electric-pole", 2.5], ["big-electric-pole", 1], ["substation", 0.13], ["accumulator", 0.08]], note: "средние опоры вместо малых: малым нужно дерево; 50 накопителей за 10 часов — на старт Фульгоры (молнии) и резерв" },
      { title: "Шестерни, трубы, кабель", machine: "assembling-machine-2", count: 3, uses: [["iron-plate", 222.58], ["copper-plate", 6.75]], makes: [["iron-gear-wheel", 102.11], ["pipe", 9.01], ["copper-cable", 13.5]], note: "общие полуфабрикаты для всех цехов склада" },
      { title: "Ленты и манипуляторы", machine: "assembling-machine-2", count: 13, uses: [["iron-plate", 36.82], ["iron-gear-wheel", 85.37], ["electronic-circuit", 11.55], ["advanced-circuit", 0.37], ["lubricant", 23.6]], makes: [["transport-belt", 30], ["underground-belt", 1], ["splitter", 0.25], ["inserter", 2.5], ["long-handed-inserter", 0.5], ["fast-inserter", 0.67], ["bulk-inserter", 0.17], ["fast-transport-belt", 5], ["fast-underground-belt", 0.5], ["fast-splitter", 0.13], ["express-transport-belt", 1], ["express-underground-belt", 0.1], ["express-splitter", 0.02]], note: "по автомату на предмет; красные ленты — для потоков больше 15/с (медь в микросхемы, разгрузка руды); 20 жёлтых лент/мин — на робохаб" },
      { title: "Трубы, помпы, резервуары", machine: "assembling-machine-2", count: 3, uses: [["pipe", 2.57], ["iron-plate", 2.58], ["engine-unit", 0.07], ["steel-plate", 0.4]], makes: [["pipe-to-ground", 0.5], ["pump", 0.07], ["storage-tank", 0.07]], note: "трубы берёт из общего блока" },
      { title: "Станции, светофоры, составы", machine: "assembling-machine-2", count: 7, uses: [["electronic-circuit", 3.58], ["iron-plate", 17.37], ["iron-stick", 0.7], ["steel-plate", 10.08], ["engine-unit", 2], ["iron-gear-wheel", 3.33], ["pipe", 0.53]], makes: [["train-stop", 0.12], ["rail-signal", 1.33], ["rail-chain-signal", 0.67], ["locomotive", 0.1], ["cargo-wagon", 0.27], ["fluid-wagon", 0.07]], note: "60 локомотивов, 160 вагонов, 40 цистерн за 10 часов — на ~50 поездов и запас" },
      { title: "Здания производства", machine: "assembling-machine-2", count: 13, uses: [["steel-plate", 7.18], ["electronic-circuit", 6.38], ["iron-gear-wheel", 12.48], ["iron-plate", 15.28], ["advanced-circuit", 2.75], ["stone-brick", 5.63], ["pipe", 2.95], ["stone", 0.71]], makes: [["assembling-machine-2", 0.47], ["electric-mining-drill", 0.83], ["electric-furnace", 0.55], ["chemical-plant", 0.04], ["oil-refinery", 0.01], ["pumpjack", 0.07], ["lab", 0.04], ["offshore-pump", 0.01], ["boiler", 0.14], ["steam-engine", 0.27]], note: "сборщик 1 — промежуточный для сборщика 2; печь из камня — для бойлеров" },
      { title: "Комбинаторы, лампы, дисплеи", machine: "assembling-machine-2", count: 7, uses: [["copper-cable", 3.7], ["electronic-circuit", 2.63], ["iron-plate", 0.6], ["advanced-circuit", 0.04], ["decider-combinator", 0.1]], makes: [["arithmetic-combinator", 0.08], ["decider-combinator", 0.27], ["constant-combinator", 0.17], ["small-lamp", 0.33], ["selector-combinator", 0.02], ["power-switch", 0.02], ["display-panel", 0.17]], note: "провода в 2.0 не нужны; 0,1 решающего комбинатора/мин уходит в селекторные" },
      { title: "Сундуки", machine: "assembling-machine-2", count: 7, uses: [["iron-plate", 4], ["steel-plate", 8], ["electronic-circuit", 2], ["advanced-circuit", 0.67]], makes: [["iron-chest", 0.5], ["steel-chest", 0.33], ["passive-provider-chest", 0.25], ["requester-chest", 0.25], ["storage-chest", 0.1], ["buffer-chest", 0.03], ["active-provider-chest", 0.03]], note: "логистические сундуки — после робототехники" },
      { title: "Засыпка", machine: "assembling-machine-2", count: 1, uses: [["stone", 50]], makes: [["landfill", 1]], note: "50 камня → 1 засыпка; бетон теперь делает «Плавка и сталь» и привозит поездом" },
      { title: "Ядерное и ракетное", machine: "assembling-machine-2", count: 7, uses: [["concrete", 3.17], ["steel-plate", 3.44], ["advanced-circuit", 1.17], ["iron-gear-wheel", 0.92], ["copper-plate", 3.42], ["pipe", 0.47], ["processing-unit", 0.35], ["electric-engine-unit", 0.33]], makes: [["centrifuge", 0.01], ["nuclear-reactor", 0.01], ["heat-exchanger", 0.01], ["steam-turbine", 0.01], ["heat-pipe", 0.07], ["rocket-silo", 0.01], ["cargo-landing-pad", 0.01]], note: "реактор, центрифуги, теплотрубы, шахта ракеты, грузовая посадочная площадка" },
      { title: "Железобетон", machine: "assembling-machine-2", count: 1, uses: [["concrete", 10], ["iron-stick", 4], ["steel-plate", 0.5], ["water", 50]], makes: [["refined-concrete", 5]], note: "15 сек на 10 штук, до 30/мин с автомата; 3 000 за 10 часов: 2 600 на надземные рельсы, 400 на полы станций" },
      { title: "Надземные рельсы", machine: "assembling-machine-2", count: 2, uses: [["refined-concrete", 4.33], ["rail", 0.13], ["steel-plate", 1.5]], makes: [["rail-ramp", 0.02], ["rail-support", 0.13]], note: "Space Age: 10 пандусов и 80 опор за 10 часов — на 4–5 эстакад над кольцом; по автомату на предмет" }
    ],
    outputs: [
      { station: "Рельсы +", items: [["rail", 300]], to: "Научный центр (фиолетовая наука)" },
      { station: "Рельсы на стройку", items: [["rail", 9.87]], to: "Склад стройки" },
      { station: "Стройгрузы +", items: [["transport-belt", 20]], to: "Робохаб · Л20 по запросу" },
      { station: "Склад: ленты и манипуляторы", items: [["transport-belt", 10], ["underground-belt", 1], ["splitter", 0.25], ["inserter", 2.5], ["long-handed-inserter", 0.5], ["fast-inserter", 0.67], ["bulk-inserter", 0.17], ["fast-transport-belt", 5], ["fast-underground-belt", 0.5], ["fast-splitter", 0.13], ["express-transport-belt", 1], ["express-underground-belt", 0.1], ["express-splitter", 0.02]], to: "Сундуки с лимитом, роботы разносят" },
      { station: "Склад: трубы, помпы, резервуары", items: [["pipe", 2.49], ["pipe-to-ground", 0.5], ["pump", 0.07], ["storage-tank", 0.07]], to: "Сундуки с лимитом, роботы разносят" },
      { station: "Склад: опоры и подстанции", items: [["medium-electric-pole", 2.5], ["big-electric-pole", 1], ["substation", 0.13], ["accumulator", 0.08]], to: "Сундуки с лимитом, роботы разносят" },
      { station: "Склад: станции, светофоры, составы", items: [["train-stop", 0.12], ["rail-signal", 1.33], ["rail-chain-signal", 0.67], ["locomotive", 0.1], ["cargo-wagon", 0.27], ["fluid-wagon", 0.07]], to: "Сундуки с лимитом, роботы разносят" },
      { station: "Склад: сундуки", items: [["iron-chest", 0.5], ["steel-chest", 0.33], ["passive-provider-chest", 0.25], ["requester-chest", 0.25], ["storage-chest", 0.1], ["buffer-chest", 0.03], ["active-provider-chest", 0.03]], to: "Сундуки с лимитом, роботы разносят" },
      { station: "Склад: здания производства", items: [["assembling-machine-2", 0.47], ["electric-mining-drill", 0.83], ["electric-furnace", 0.55], ["chemical-plant", 0.04], ["oil-refinery", 0.01], ["pumpjack", 0.07], ["lab", 0.04], ["offshore-pump", 0.01], ["boiler", 0.14], ["steam-engine", 0.27]], to: "Сундуки с лимитом, роботы разносят" },
      { station: "Склад: ядерное и ракетное", items: [["centrifuge", 0.01], ["nuclear-reactor", 0.01], ["heat-exchanger", 0.01], ["steam-turbine", 0.01], ["heat-pipe", 0.07], ["rocket-silo", 0.01], ["cargo-landing-pad", 0.01]], to: "Сундуки с лимитом, роботы разносят" },
      { station: "Склад: комбинаторы и лампы", items: [["arithmetic-combinator", 0.08], ["decider-combinator", 0.17], ["constant-combinator", 0.17], ["small-lamp", 0.33], ["selector-combinator", 0.02], ["power-switch", 0.02], ["display-panel", 0.17]], to: "Сундуки с лимитом, роботы разносят" },
      { station: "Склад: бетон и засыпка", items: [["concrete", 1.83], ["landfill", 1]], to: "Дороги и засыпка воды" },
      { station: "Склад: надземные рельсы", items: [["rail-ramp", 0.02], ["rail-support", 0.13], ["refined-concrete", 0.67]], to: "Эстакады над кольцом и полы станций · роботы" }
    ],
    order: ["Рельсы и светофоры — первыми: от них зависит расширение сети.","Потом ленты, манипуляторы, опоры и сборщики: ими строятся все районы.","Каждый автомат кладёт в сундук с лимитом (например 100 штук) и простаивает, когда сундук полон.","Логистические сундуки и робопорты — когда пойдут роботы; дальше роботы разносят всё по базе.","Ядерное и ракетное — только к третьему этапу.","Железобетон и надземные рельсы — когда понадобятся эстакады (Space Age, исследование «Надземные рельсы»)."]
  },
  circuits: {
    power: "≈15 МВт",
    inputs: [
      { station: "Железо", item: "iron-plate", rate: 1363.2, via: "лента от плавки" },
      { station: "Медь", item: "copper-plate", rate: 2479, via: "лента от плавки" },
      { station: "Пластик −", item: "plastic-bar", rate: 449.6, via: "Л08" },
      { station: "Кислота −", item: "sulfuric-acid", rate: 773, via: "цистерна с НПЗ" }
    ],
    blocks: [
      { title: "Медный кабель", machine: "assembling-machine-2", count: 28, uses: [["copper-plate", 2448.2]], makes: [["copper-cable", 4896.4]], note: "в ячейках зелёных и у красных" },
      { title: "Зелёные схемы", machine: "assembling-machine-2", count: 15, uses: [["iron-plate", 1332.4], ["copper-cable", 3997.2]], makes: [["electronic-circuit", 1332.4]], note: "ячейки «3 кабеля + 2 схемы», 8 ячеек" },
      { title: "Красные схемы", machine: "assembling-machine-2", count: 30, uses: [["electronic-circuit", 449.6], ["plastic-bar", 449.6], ["copper-cable", 899.2]], makes: [["advanced-circuit", 224.8]], note: "6 сек, 7,5/мин с автомата" },
      { title: "Синие схемы (процессоры)", machine: "assembling-machine-2", count: 7, uses: [["electronic-circuit", 628], ["advanced-circuit", 62.8], ["sulfuric-acid", 157]], makes: [["processing-unit", 31.4]], note: "10 сек, 4,5/мин с автомата" },
      { title: "Аккумуляторы", machine: "chemical-plant", count: 3, uses: [["sulfuric-acid", 616], ["iron-plate", 30.8], ["copper-plate", 30.8]], makes: [["battery", 30.8]], note: "химзавод, 4 сек" }
    ],
    outputs: [
      { station: "Зелёные +", items: [["electronic-circuit", 210.5]], to: "Наука 80, оборона 79, механика 26, стройсклад 25.5 · Л09" },
      { station: "Красные +", items: [["advanced-circuit", 151], ["battery", 0.4]], to: "Научный центр 145 · Л10, стройсклад 5,8 и 0,4 аккумулятора, оборона 0,3" },
      { station: "Синие +", items: [["processing-unit", 31.4]], to: "Научный центр 20 · Л14, космопорт 10,3, стройсклад 0.4, оборона 0,7" },
      { station: "Робототехника +", items: [["electronic-circuit", 38], ["advanced-circuit", 11], ["battery", 30.4]], to: "Дроны и каркасы · один поезд; 6,4 аккумулятора — обороне" },
      { station: "Зелёные на верфь", items: [["electronic-circuit", 6.3]], to: "Космопорт · вагон в Л30" }
    ],
    order: ["Зелёные: 7 ячеек — нужны всем сразу.","Красные — как только пошёл пластик.","Аккумуляторы — когда нужны роботы.","Процессоры: 5 автоматов перед синей наукой, ещё 2 — перед ракетой."]
  },
  robots: {
    power: "≈2 МВт",
    inputs: [
      { station: "Электродвигатели −", item: "electric-engine-unit", rate: 12, via: "из механики" },
      { station: "Схемы и аккумуляторы −", item: "battery", rate: 24, via: "поезд «Робототехника +»" },
      { station: "Схемы и аккумуляторы −", item: "electronic-circuit", rate: 38, via: "тот же поезд" },
      { station: "Схемы и аккумуляторы −", item: "advanced-circuit", rate: 11, via: "тот же поезд" },
      { station: "Сталь и железо −", item: "steel-plate", rate: 21, via: "Л12" },
      { station: "Сталь и железо −", item: "iron-plate", rate: 18, via: "с плавки" }
    ],
    blocks: [
      { title: "Каркасы дронов", machine: "assembling-machine-2", count: 6, uses: [["electric-engine-unit", 12], ["battery", 24], ["steel-plate", 12], ["electronic-circuit", 36]], makes: [["flying-robot-frame", 12]], note: "20 сек, 2,25/мин с автомата" },
      { title: "Шестерни", machine: "assembling-machine-2", count: 1, uses: [["iron-plate", 18]], makes: [["iron-gear-wheel", 9]], note: "для дронстанций" },
      { title: "Строительные дроны", machine: "assembling-machine-2", count: 1, uses: [["flying-robot-frame", 1], ["electronic-circuit", 2]], makes: [["construction-robot", 1]], note: "по запросу" },
      { title: "Транспортные дроны", machine: "assembling-machine-2", count: 1, uses: [["flying-robot-frame", 1], ["advanced-circuit", 2]], makes: [["logistic-robot", 1]], note: "по запросу; 600 за 10 часов" },
      { title: "Дронстанции и сундуки", machine: "assembling-machine-2", count: 1, uses: [["steel-plate", 9], ["iron-gear-wheel", 9], ["advanced-circuit", 9]], makes: [["roboport", 0.2]], note: "по запросу" }
    ],
    outputs: [
      { station: "Каркасы +", items: [["flying-robot-frame", 10]], to: "Научный центр (жёлтая наука) · Л15" },
      { station: "Дроны +", items: [["construction-robot", 1], ["logistic-robot", 1], ["roboport", 0.2]], to: "Стройсклад, робохаб · по запросу" }
    ],
    order: ["Каркасы — к началу жёлтой науки.","Строительные дроны — как только открыто исследование.","Количество дронов ограничивай запасом в сети."]
  },
  science: {
    power: "≈8 МВт",
    inputs: [
      { station: "Железо −", item: "iron-plate", rate: 335, via: "Л23" },
      { station: "Медь −", item: "copper-plate", rate: 45, via: "Л24" },
      { station: "Уголь −", item: "coal", rate: 150, via: "Л28" },
      { station: "Зелёные −", item: "electronic-circuit", rate: 80, via: "Л09" },
      { station: "Красные −", item: "advanced-circuit", rate: 145, via: "Л10" },
      { station: "Сера −", item: "sulfur", rate: 15, via: "Л25" },
      { station: "Двигатели −", item: "engine-unit", rate: 30, via: "Л26" },
      { station: "Рельсы −", item: "rail", rate: 300, via: "со стройсклада" },
      { station: "Сталь и кирпич −", item: "steel-plate", rate: 108, via: "Л12" },
      { station: "Сталь и кирпич −", item: "stone-brick", rate: 250, via: "с плавки" },
      { station: "Синие −", item: "processing-unit", rate: 20, via: "Л14" },
      { station: "Каркасы −", item: "flying-robot-frame", rate: 10, via: "Л15" },
      { station: "Конструкции −", item: "low-density-structure", rate: 30, via: "Л16" },
      { station: "Косм. наука −", item: "space-science-pack", rate: 30, via: "Л21" }
    ],
    blocks: [
      { title: "Шестерни", machine: "assembling-machine-2", count: 1, uses: [["iron-plate", 150]], makes: [["iron-gear-wheel", 75]], note: "красная наука 30, манипуляторы 30, ленты 15" },
      { title: "Манипуляторы и ленты", machine: "assembling-machine-2", count: 2, uses: [["electronic-circuit", 30], ["iron-gear-wheel", 45], ["iron-plate", 50]], makes: [["inserter", 30], ["transport-belt", 30]], note: "по 1 автомату" },
      { title: "Красные пакеты", machine: "assembling-machine-2", count: 4, uses: [["copper-plate", 30], ["iron-gear-wheel", 30]], makes: [["automation-science-pack", 30]], note: "5 сек" },
      { title: "Зелёные пакеты", machine: "assembling-machine-2", count: 4, uses: [["inserter", 30], ["transport-belt", 30]], makes: [["logistic-science-pack", 30]], note: "6 сек" },
      { title: "Синие пакеты", machine: "assembling-machine-2", count: 8, uses: [["engine-unit", 30], ["advanced-circuit", 45], ["sulfur", 15]], makes: [["chemical-science-pack", 30]], note: "24 сек на 2 пакета" },
      { title: "Электропечи и модули", machine: "assembling-machine-2", count: 6, uses: [["steel-plate", 100], ["stone-brick", 100], ["advanced-circuit", 100], ["electronic-circuit", 50]], makes: [["electric-furnace", 10], ["productivity-module", 10]], note: "2 автомата печей, 4 модулей" },
      { title: "Фиолетовые пакеты", machine: "assembling-machine-2", count: 5, uses: [["electric-furnace", 10], ["productivity-module", 10], ["rail", 300]], makes: [["production-science-pack", 30]], note: "21 сек на 3 пакета" },
      { title: "Жёлтые пакеты", machine: "assembling-machine-2", count: 5, uses: [["low-density-structure", 30], ["processing-unit", 20], ["flying-robot-frame", 10]], makes: [["utility-science-pack", 30]], note: "21 сек на 3 пакета" },
      { title: "Магазины с патронами", machine: "assembling-machine-2", count: 1, uses: [["iron-plate", 60]], makes: [["firearm-magazine", 15]], note: "для бронебойных, 1 сек" },
      { title: "Бронебойные магазины", machine: "assembling-machine-2", count: 1, uses: [["firearm-magazine", 15], ["steel-plate", 8], ["copper-plate", 15]], makes: [["piercing-rounds-magazine", 15]], note: "2 магазина + сталь + 2 меди → 2, 6 сек" },
      { title: "Гранаты", machine: "assembling-machine-2", count: 3, uses: [["iron-plate", 75], ["coal", 150]], makes: [["grenade", 15]], note: "5 железа + 10 угля, 8 сек" },
      { title: "Стены", machine: "assembling-machine-2", count: 1, uses: [["stone-brick", 150]], makes: [["stone-wall", 30]], note: "5 кирпичей → 1 стена" },
      { title: "Серые (военные) пакеты", machine: "assembling-machine-2", count: 4, uses: [["piercing-rounds-magazine", 15], ["grenade", 15], ["stone-wall", 30]], makes: [["military-science-pack", 30]], note: "10 сек на 2 пакета" },
      { title: "Лаборатории", machine: "lab", count: 24, uses: [["automation-science-pack", 30], ["logistic-science-pack", 30], ["military-science-pack", 30], ["chemical-science-pack", 30], ["production-science-pack", 30], ["utility-science-pack", 30], ["space-science-pack", 30]], makes: [["research", 30]], note: "7 видов пакетов по 30/мин; число лабораторий зависит от исследования. Пакеты подаются цепочкой манипуляторов" }
    ],
    outputs: [
      { station: "Исследования", items: [["research", 30]], to: "30 пакетов каждого цвета в минуту" }
    ],
    order: ["Красные и зелёные пакеты — как только пришли плиты и зелёные схемы.","Серые — когда пошли сталь, кирпич и уголь Л28: свои магазины, гранаты и стены, не из обороны.","Синие — после серы и двигателей.","Фиолетовые и жёлтые — на третьем этапе.","Если лаборатории стоят, смотри, буфер какого цвета пуст."]
  },
  oilfield: {
    power: "≈3 МВт",
    inputs: [],
    blocks: [
      { title: "Насосные станции", machine: "pumpjack", count: 41, makes: [["crude-oil", 9250]], note: "число зависит от выхода месторождения; на этапе 2 нужно 6 800" },
      { title: "Резервуары", machine: "storage-tank", count: 3, uses: [["crude-oil", 9250]], makes: [["crude-oil", 9250]], note: "буфер на один рейс" },
      { title: "Погрузка «Сырая нефть +»", machine: "pump", count: 4, uses: [["crude-oil", 9250]], makes: [["crude-oil", 9250]], note: "по 2 помпы на цистерну" }
    ],
    outputs: [
      { station: "Сырая нефть +", items: [["crude-oil", 9250]], to: "НПЗ · Л05" }
    ],
    order: ["Качалки и резервуар сразу; помпы у станции.","Если резервуар пустой, а цистерны ждут — добавь качалки или второе поле."]
  },
  oil: {
    power: "≈9 МВт",
    inputs: [
      { station: "Нефть −", item: "crude-oil", rate: 9250, via: "Л05" },
      { station: "Уголь −", item: "coal", rate: 336.8, via: "Л03" },
      { station: "Железо −", item: "iron-plate", rate: 16.4, via: "вагон в угольном поезде" },
      { station: "Прибрежный насос", item: "water", rate: 14104, via: "1 насос" }
    ],
    blocks: [
      { title: "НПЗ", machine: "oil-refinery", count: 8, uses: [["crude-oil", 9250], ["water", 4625]], makes: [["heavy-oil", 2313], ["light-oil", 4163], ["petroleum-gas", 5088]], note: "продвинутая переработка нефти; на этапе 2 хватает 6, ещё 2 — к ракете" },
      { title: "Смазочная жидкость", machine: "chemical-plant", count: 1, uses: [["heavy-oil", 218.6]], makes: [["lubricant", 218.6]], note: "мазут сюда идёт первым" },
      { title: "Мазут → дизтопливо", machine: "chemical-plant", count: 2, uses: [["heavy-oil", 2094], ["water", 1570]], makes: [["light-oil", 1570]], note: "помпа «мазут > 20 000»" },
      { title: "Твёрдое топливо", machine: "chemical-plant", count: 2, uses: [["light-oil", 1000]], makes: [["solid-fuel", 100]], note: "для ракетного топлива, этап 3" },
      { title: "Ракетное топливо", machine: "assembling-machine-2", count: 4, uses: [["solid-fuel", 100], ["light-oil", 100]], makes: [["rocket-fuel", 10]], note: "15 сек; дизтопливо трубой в сборщик" },
      { title: "Дизтопливо → газ", machine: "chemical-plant", count: 6, uses: [["light-oil", 4633], ["water", 4633]], makes: [["petroleum-gas", 3089]], note: "помпа «дизтопливо > 20 000»" },
      { title: "Пластмассовый брусок", machine: "chemical-plant", count: 6, uses: [["petroleum-gas", 6626], ["coal", 331.3]], makes: [["plastic-bar", 662.6]], note: "1 сек, 2 бруска" },
      { title: "Сера", machine: "chemical-plant", count: 1, uses: [["petroleum-gas", 1534.5], ["water", 1534.5]], makes: [["sulfur", 102.3]], note: "81,8 на кислоту, 5.5 на взрывчатку, 15 наружу" },
      { title: "Серная кислота", machine: "chemical-plant", count: 1, uses: [["sulfur", 81.8], ["iron-plate", 16.36], ["water", 1636]], makes: [["sulfuric-acid", 818]], note: "в цистерну" },
      { title: "Взрывчатка", machine: "chemical-plant", count: 1, uses: [["sulfur", 5.5], ["coal", 5.5], ["water", 55]], makes: [["explosives", 11]], note: "4 сек на 2 штуки; для снарядов, ракет и мин" }
    ],
    outputs: [
      { station: "Пластик +", items: [["plastic-bar", 654.6]], to: "Микросхемы 449.6 · Л08, механика 205" },
      { station: "Кислота +", items: [["sulfuric-acid", 818]], to: "Микросхемы 773 · цистерна, уран 45 · Л11" },
      { station: "Смазка +", items: [["lubricant", 195]], to: "Механика · цистерна" },
      { station: "Сера +", items: [["sulfur", 15]], to: "Научный центр · Л25" },
      { station: "Ракетное топливо +", items: [["rocket-fuel", 10]], to: "Космопорт · Л19" },
      { station: "Взрывчатка +", items: [["explosives", 11], ["plastic-bar", 8]], to: "Арсенал · Л29" },
      { station: "Вода и смазка +", items: [["water", 50], ["lubricant", 23.6]], to: "Стройсклад (железобетон, синие ленты) · 2 цистерны одним рейсом по запросу" }
    ],
    order: ["6 НПЗ, резервуары мазута, дизтоплива и газа — этап 1–2.","Пластик и сера с кислотой — сразу.","Переработки мазута и дизтоплива — с помпами по уровню резервуаров.","Этап 3: ещё 2 НПЗ, 1 химзавод на пластик, твёрдое и ракетное топливо."]
  },
  mechanics: {
    power: "≈3 МВт",
    inputs: [
      { station: "Сталь −", item: "steel-plate", rate: 127.3, via: "Л12" },
      { station: "Плиты −", item: "iron-plate", rate: 181.2, via: "с плавки" },
      { station: "Плиты −", item: "copper-plate", rate: 820, via: "с плавки" },
      { station: "Пластик −", item: "plastic-bar", rate: 205, via: "с НПЗ" },
      { station: "Смазка −", item: "lubricant", rate: 195, via: "цистерна с НПЗ" },
      { station: "Зелёные −", item: "electronic-circuit", rate: 26, via: "Л09" }
    ],
    blocks: [
      { title: "Шестерни и трубы", machine: "assembling-machine-2", count: 2, uses: [["iron-plate", 181.2]], makes: [["iron-gear-wheel", 45.3], ["pipe", 90.6]], note: "по 1 автомату" },
      { title: "Твердотопливные двигатели", machine: "assembling-machine-2", count: 11, uses: [["steel-plate", 45.3], ["iron-gear-wheel", 45.3], ["pipe", 90.6]], makes: [["engine-unit", 45.3]], note: "10 сек, 4,5/мин с автомата" },
      { title: "Электродвигатели", machine: "assembling-machine-2", count: 3, uses: [["engine-unit", 13], ["electronic-circuit", 26], ["lubricant", 195]], makes: [["electric-engine-unit", 13]], note: "смазка трубой" },
      { title: "Конструкции малой плотности", machine: "assembling-machine-2", count: 14, uses: [["steel-plate", 82], ["copper-plate", 820], ["plastic-bar", 205]], makes: [["low-density-structure", 41]], note: "15 сек, 3/мин с автомата" }
    ],
    outputs: [
      { station: "Двигатели +", items: [["engine-unit", 32.3]], to: "Научный центр 30 · Л26, стройсклад 2.1, оборона 0,2" },
      { station: "Электродвигатели +", items: [["electric-engine-unit", 13]], to: "Дроны 12, стройсклад 0,4, верфь 0,4, оборона 0,2" },
      { station: "Конструкции +", items: [["low-density-structure", 41]], to: "Научный центр 30 · Л16, космопорт 10,8, оборона 0,2" }
    ],
    order: ["Двигатели — к синей науке.","Электродвигатели — когда пошла смазка.","Конструкции — к жёлтой науке; для них отдельный поток меди."]
  },
  military: {
    power: "≈2 МВт",
    inputs: [
      { station: "Плиты −", item: "iron-plate", rate: 428, via: "с плавки" },
      { station: "Плиты −", item: "copper-plate", rate: 42, via: "с плавки" },
      { station: "Плиты −", item: "steel-plate", rate: 25, via: "Л12" },
      { station: "Плиты −", item: "stone-brick", rate: 160, via: "с плавки" },
      { station: "Схемы −", item: "electronic-circuit", rate: 79, via: "Л09" },
      { station: "Схемы −", item: "battery", rate: 6, via: "вагон в поезде «Робототехника +»" },
      { station: "Склад −", item: "uranium-238", rate: 2, via: "из «Уранового топлива», по запросу" },
      { station: "Склад −", item: "land-mine", rate: 4, via: "из «Арсенала» по соседству" }
    ],
    blocks: [
      { title: "Шестерни", machine: "assembling-machine-2", count: 1, uses: [["iron-plate", 170]], makes: [["iron-gear-wheel", 85]], note: "турели, ремкомплекты, радары" },
      { title: "Магазины с патронами", machine: "assembling-machine-2", count: 2, uses: [["iron-plate", 208]], makes: [["firearm-magazine", 52]], note: "30 наружу, 22 на бронебойные" },
      { title: "Бронебойные магазины", machine: "assembling-machine-2", count: 2, uses: [["firearm-magazine", 22], ["steel-plate", 11], ["copper-plate", 22]], makes: [["piercing-rounds-magazine", 22]], note: "6 сек на 2 магазина; 2 в урановые" },
      { title: "Урановые магазины", machine: "assembling-machine-2", count: 1, uses: [["piercing-rounds-magazine", 2], ["uranium-238", 2]], makes: [["uranium-rounds-magazine", 2]], note: "для турелей на опасных форпостах" },
      { title: "Стены и ворота", machine: "assembling-machine-2", count: 2, uses: [["stone-brick", 160], ["steel-plate", 4], ["electronic-circuit", 4]], makes: [["stone-wall", 30], ["gate", 2]], note: "по 1 автомату" },
      { title: "Пулемётные турели", machine: "assembling-machine-2", count: 1, uses: [["iron-gear-wheel", 20], ["copper-plate", 20], ["iron-plate", 40]], makes: [["gun-turret", 2]], note: "8 сек" },
      { title: "Лазерные турели", machine: "assembling-machine-2", count: 1, uses: [["steel-plate", 10], ["electronic-circuit", 10], ["battery", 6]], makes: [["laser-turret", 0.5]], note: "20 сек; 300 турелей за 10 часов" },
      { title: "Ремкомплекты и радары", machine: "assembling-machine-2", count: 2, uses: [["electronic-circuit", 65], ["iron-gear-wheel", 65], ["iron-plate", 10]], makes: [["repair-pack", 30], ["radar", 1]], note: "по 1 автомату" }
    ],
    outputs: [
      { station: "Снабжение +", items: [["firearm-magazine", 30], ["piercing-rounds-magazine", 20], ["uranium-rounds-magazine", 2], ["stone-wall", 30], ["gate", 2], ["gun-turret", 2], ["laser-turret", 0.5], ["land-mine", 4], ["repair-pack", 30], ["radar", 1]], to: "Форпосты · вагон патронов, вагон стен, вагон остального" }
    ],
    order: ["1. Магазины, стены и ремкомплекты — сразу.","2. Бронебойные, когда есть сталь.","3. Лазерные турели после исследования и аккумуляторов.","4. Урановые магазины — когда заработает центрифуга.","Мины приходят из «Арсенала» по соседству и уезжают тем же поездом снабжения."]
  },
  arsenal: {
    power: "≈1 МВт",
    inputs: [
      { station: "Взрывчатка −", item: "explosives", rate: 11, via: "Л29" },
      { station: "Взрывчатка −", item: "plastic-bar", rate: 8, via: "Л29" },
      { station: "Металл −", item: "steel-plate", rate: 10, via: "Л12" },
      { station: "Металл −", item: "iron-plate", rate: 10.7, via: "вагон в Л12" },
      { station: "Склад −", item: "uranium-238", rate: 1, via: "из «Уранового топлива», по запросу" },
      { station: "Склад −", item: "battery", rate: 0.4, via: "по запросу" },
      { station: "Склад −", item: "advanced-circuit", rate: 0.3, via: "по запросу" },
      { station: "Склад −", item: "processing-unit", rate: 0.7, via: "по запросу" },
      { station: "Склад −", item: "low-density-structure", rate: 0.2, via: "по запросу" },
      { station: "Склад −", item: "electric-engine-unit", rate: 0.2, via: "по запросу" },
      { station: "Склад −", item: "engine-unit", rate: 0.2, via: "по запросу" }
    ],
    blocks: [
      { title: "Пушечные снаряды", machine: "assembling-machine-2", count: 1, uses: [["steel-plate", 8], ["plastic-bar", 8], ["explosives", 4]], makes: [["cannon-shell", 4]], note: "для танка; 1 в урановые" },
      { title: "Урановые снаряды", machine: "assembling-machine-2", count: 1, uses: [["cannon-shell", 1], ["uranium-238", 1]], makes: [["uranium-cannon-shell", 1]], note: "12 сек" },
      { title: "Ракеты", machine: "assembling-machine-2", count: 1, uses: [["explosives", 5], ["iron-plate", 10]], makes: [["rocket", 5]], note: "для ракетомёта" },
      { title: "Мины", machine: "assembling-machine-2", count: 1, uses: [["steel-plate", 1], ["explosives", 2]], makes: [["land-mine", 4]], note: "4 мины за крафт; уходят на форпосты" },
      { title: "Техника и снаряжение", machine: "assembling-machine-2", count: 2, uses: [["steel-plate", 1], ["advanced-circuit", 0.3], ["processing-unit", 0.7], ["low-density-structure", 0.2], ["electric-engine-unit", 0.2], ["engine-unit", 0.2], ["battery", 0.4], ["iron-plate", 0.7]], makes: [], note: "разово: 2 танка, машина, ракетомёт, пистолет-пулемёт; модульная и силовая броня, экзоскелеты, личный робопорт, щиты, батареи, ночное зрение, личный лазер; переносной реактор (4 ячейки бери на АЭС). Шестерни — сам" }
    ],
    outputs: [
      { station: "Арсенал", items: [["cannon-shell", 3], ["uranium-cannon-shell", 1], ["rocket", 5]], to: "Сундук для игрока и танка" },
      { station: "Мины +", items: [["land-mine", 4]], to: "Снабжение форпостов, по соседству" }
    ],
    order: ["Сначала поезд со взрывчаткой (Л29) и пушечные снаряды — к исследованию танка.","Ракеты и мины — когда пойдёт взрывчатка.","Снаряжение собирай по одной штуке, по мере исследований: силовой броне нужны синие схемы и электродвигатели.","Урановые снаряды — когда заработает центрифуга."]
  },
  launch: {
    power: "≈6 МВт",
    inputs: [
      { station: "Конструкции −", item: "low-density-structure", rate: 10.8, via: "из механики, поезд по запросу" },
      { station: "Ракетное топливо −", item: "rocket-fuel", rate: 10, via: "Л19" },
      { station: "Синие −", item: "processing-unit", rate: 10.3, via: "из микросхем, поезд по запросу" },
      { station: "Сталь и медь −", item: "steel-plate", rate: 36, via: "Л30" },
      { station: "Сталь и медь −", item: "copper-plate", rate: 18.8, via: "Л30" },
      { station: "Сталь и медь −", item: "electronic-circuit", rate: 6.3, via: "вагон зелёных в Л30" },
      { station: "Синие −", item: "electric-engine-unit", rate: 0.4, via: "из механики, по запросу" }
    ],
    blocks: [
      { title: "Буферы компонентов", machine: "passive-provider-chest", count: 3, uses: [["low-density-structure", 10], ["rocket-fuel", 10], ["processing-unit", 10]], makes: [["low-density-structure", 10], ["rocket-fuel", 10], ["processing-unit", 10]], note: "по 100 штук каждого — запас на 2 ракеты" },
      { title: "Ракетная шахта", machine: "rocket-silo", count: 1, uses: [["low-density-structure", 10], ["rocket-fuel", 10], ["processing-unit", 10]], makes: [["rocket-part", 10]], note: "Space Age: деталь = 1 синяя + 1 конструкция + 1 топливо, 50 деталей на ракету" },
      { title: "Верфь: медный кабель", machine: "assembling-machine-2", count: 1, uses: [["copper-plate", 16.7]], makes: [["copper-cable", 33.4]], note: "для покрытия платформы" },
      { title: "Верфь: покрытие платформы", machine: "assembling-machine-2", count: 1, uses: [["steel-plate", 33.4], ["copper-cable", 33.4]], makes: [["space-platform-foundation", 1.67]], note: "400 плиток на первую платформу за 4 часа; 60 уходят в стартовый набор" },
      { title: "Верфь: стартовый набор", machine: "assembling-machine-2", count: 1, uses: [["space-platform-foundation", 0.25], ["steel-plate", 0.08], ["processing-unit", 0.08]], makes: [["space-platform-starter-pack", 0.004]], note: "1 набор: 60 плиток, 20 стали, 20 синих; ракета выводит его на орбиту" },
      { title: "Верфь: сборщики, дробилки, двигатели, отсеки", machine: "assembling-machine-2", count: 1, uses: [["low-density-structure", 0.83], ["electric-engine-unit", 0.39], ["processing-unit", 0.17], ["steel-plate", 0.42]], makes: [["asteroid-collector", 0.013], ["crusher", 0.025], ["thruster", 0.008], ["cargo-bay", 0.004]], note: "на платформу за 4 часа: 3 сборщика астероидов, 6 дробилок, 2 двигателя, 1 грузовой отсек" },
      { title: "Верфь: солнечные панели", machine: "assembling-machine-2", count: 1, uses: [["steel-plate", 2.1], ["electronic-circuit", 6.3], ["copper-plate", 2.1]], makes: [["solar-panel", 0.42]], note: "100 панелей ≈ 6 МВт на орбите; ночи там нет — аккумуляторы не нужны" }
    ],
    outputs: [
      { station: "Орбита", items: [["rocket-part", 10], ["space-platform-foundation", 1.42], ["solar-panel", 0.42], ["space-platform-starter-pack", 0.004], ["asteroid-collector", 0.013], ["crusher", 0.025], ["thruster", 0.008], ["cargo-bay", 0.004]], to: "1 ракета за 5 минут; первые ~20 ракет везут платформу" }
    ],
    order: ["Сначала накопи по 100 каждого компонента ракеты.","Верфь рядом с шахтой: всё готовое — в сундуки запросов платформы.","Сборщики науки, печи, ленты и манипуляторы для платформы берутся со стройсклада.","Грузовая посадочная площадка рядом, импорт в отдельный буфер.","Нужно чаще — добавь синие схемы, конструкции и топливо: на каждую ракету в 5 минут ещё по 10 в минуту."]
  },
  robocargo: {
    power: "≈3 МВт",
    inputs: [
      { station: "Дроны −", item: "construction-robot", rate: 1, via: "из «Дронов»" },
      { station: "Грузовая площадка", item: "space-science-pack", rate: 30, via: "с орбиты" },
      { station: "Стройгрузы −", item: "transport-belt", rate: 20, via: "Л20" }
    ],
    blocks: [
      { title: "Дронстанции", machine: "roboport", count: 16, uses: [["construction-robot", 1]], makes: [], note: "зона покрывает склад, площадку и шахту" },
      { title: "Разгрузка в сундуки", machine: "passive-provider-chest", count: 12, uses: [["transport-belt", 20]], makes: [["transport-belt", 20]], note: "из вагонов в пассивные сундуки" },
      { title: "Погрузка из сундуков", machine: "requester-chest", count: 12, uses: [["space-science-pack", 30]], makes: [["space-science-pack", 30]], note: "импорт с площадки → вагоны" }
    ],
    outputs: [
      { station: "Экспорт к шахте", items: [["transport-belt", 20]], to: "Ракетная шахта · дроны" },
      { station: "Наука +", items: [["space-science-pack", 30]], to: "Научный центр · Л21" }
    ],
    order: ["Дронстанции и зарядки рядом с разгрузкой.","Экспорт и импорт — в разных буферах."]
  },
  uranium: {
    power: "≈2 МВт",
    inputs: [
      { station: "Серная кислота −", item: "sulfuric-acid", rate: 45, via: "Л11" }
    ],
    blocks: [
      { title: "Буры с кислотой", machine: "electric-mining-drill", count: 3, uses: [["sulfuric-acid", 45]], makes: [["uranium-ore", 45]], note: "15 руды/мин с бура, 1 кислота на руду" },
      { title: "Погрузка «Урановая руда +»", machine: "train-stop", count: 1, uses: [["uranium-ore", 45]], makes: [["uranium-ore", 45]], note: "отдельная станция, не смешивать с железом" }
    ],
    outputs: [
      { station: "Урановая руда +", items: [["uranium-ore", 45]], to: "Урановое топливо · Л13" }
    ],
    order: ["Резервуар кислоты, помпа, 3 бура.","Руда и кислота — разные пути.","Второй реактор — ставь ещё буры: руды нужно ~45/мин на реактор."]
  },
  fuelcells: {
    power: "≈2 МВт",
    inputs: [
      { station: "Урановая руда −", item: "uranium-ore", rate: 45, via: "Л13" },
      { station: "Железо −", item: "iron-plate", rate: 0.3, via: "вагон с плитами по запросу" },
      { station: "Отработанные −", item: "depleted-uranium-fuel-cell", rate: 0.3, via: "Л22 обратным рейсом" }
    ],
    blocks: [
      { title: "Переработка урана", machine: "centrifuge", count: 1, uses: [["uranium-ore", 45]], makes: [["uranium-238", 4.47], ["uranium-235", 0.032]], note: "0,7% выпадает U‑235: на один реактор хватает без коварекса" },
      { title: "Топливные ячейки", machine: "assembling-machine-2", count: 1, uses: [["uranium-238", 0.57], ["uranium-235", 0.03], ["iron-plate", 0.3]], makes: [["uranium-fuel-cell", 0.3]], note: "1 U‑235 + 19 U‑238 + 10 железа → 10 ячеек; работает пачками" },
      { title: "Переработка отработанных ячеек", machine: "centrifuge", count: 1, uses: [["depleted-uranium-fuel-cell", 0.3]], makes: [["uranium-238", 0.18]], note: "5 ячеек → 3 U‑238 за 60 сек; почти всё время простаивает" }
    ],
    outputs: [
      { station: "Ячейки +", items: [["uranium-fuel-cell", 0.3]], to: "АЭС · Л22 по запросу" },
      { station: "Уран для обороны", items: [["uranium-238", 3]], to: "Снабжение форпостов 2 (урановые магазины), арсенал 1 (урановые снаряды), по запросу" },
      { station: "Склад урана", items: [["uranium-238", 1.08], ["uranium-235", 0.002]], to: "Сундук: позже на коварекс" }
    ],
    order: ["Центрифуга и сборщик ячеек.","Коварекс — только если будет больше одного реактора.","Отработанные ячейки — обратно отдельными слотами."]
  },
  power: {
    power: "даёт ≈40 МВт",
    inputs: [
      { station: "Ячейки −", item: "uranium-fuel-cell", rate: 0.3, via: "Л22" },
      { station: "Прибрежный насос", item: "water", rate: 6500, via: "1 насос" }
    ],
    blocks: [
      { title: "Ядерный реактор", machine: "nuclear-reactor", count: 1, uses: [["uranium-fuel-cell", 0.3]], makes: [["heat", 40], ["depleted-uranium-fuel-cell", 0.3]], note: "1 ячейка на 200 сек" },
      { title: "Теплообменники", machine: "heat-exchanger", count: 4, uses: [["heat", 40], ["water", 6500]], makes: [["steam", 6500]], note: "по 10 МВт" },
      { title: "Паровые турбины", machine: "steam-turbine", count: 7, uses: [["steam", 6500]], makes: [["electricity", 40]], note: "5,8 МВт каждая" },
      { title: "Теплотрубы", machine: "heat-pipe", count: 40, uses: [], makes: [], note: "от реактора к теплообменникам; со стройсклада" }
    ],
    outputs: [
      { station: "Общая сеть", items: [["electricity", 40]], to: "В сеть вместе с ТЭС · МВт" },
      { station: "Отработанные +", items: [["depleted-uranium-fuel-cell", 0.3]], to: "Урановое топливо · Л22 обратно" }
    ],
    order: ["Запас ячеек до запуска.","Ровная площадка под соседние реакторы."]
  }
};
