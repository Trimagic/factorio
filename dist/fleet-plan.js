"use strict";

// Demand is balanced for 30 packs/min of red, green, blue, purple and yellow science (Factorio 2.0, no productivity).
// Train: 1 locomotive + 3 cargo wagons. Round-trip times are initial examples, not measurements of a save.
const fleetPlan = [
  { id: "01", phase: 1, cargo: "Железная руда", from: "ore", to: "metal", payload: 6000, rate: 5367, minutes: 5, labelAt: "ore",
    note: "5 367 руды/мин → железные плиты: 2 624 уходит на 525 стали, 2 741 плита — микросхемам, обороне, науке, стройскладу и остальным. 179 электробуров и 5 поездов. «Дальнее железо» — запасная шахта под то же имя станции." },
  { id: "02", phase: 2, cargo: "Медная руда", from: "copper", to: "metal", payload: 6000, rate: 3420, minutes: 5, labelAt: "copper",
    note: "3 420 медных плит/мин: 2 477 на кабель и аккумуляторы, 820 на конструкции малой плотности, остальное науке, обороне, верфи и стройскладу. 114 электробуров и 4 поезда." },
  { id: "03", phase: 2, cargo: "Уголь", from: "bulk", to: "oil", payload: 6000, rate: 336, minutes: 7, labelAt: "bulk",
    note: "336 угля/мин на НПЗ: 331 на пластик и 5,5 на взрывчатку. Остальной уголь — ТЭС (Л27), гранатам (Л28) и заправке." },
  { id: "04", phase: 2, cargo: "Камень", from: "bulk", to: "metal", payload: 6000, rate: 846.4, minutes: 6, labelAt: "metal",
    note: "200 камня/мин на кирпич для электропечей и 150 на рельсы. Рельсы собираются на стройскладе, поэтому добавь там отдельный приём «Камень −» со своим лимитом." },
  { id: "05", phase: 2, cargo: "Сырая нефть", from: "oilfield", to: "oil", payload: 100000, rate: 9250, minutes: 8, labelAt: "oilfield", fluid: true,
    note: "9 250 нефти/мин на 8 НПЗ при продвинутой переработке: пластик 662, сера 101, кислота 810, ракетное топливо 10. На этапе 2 хватает 6 800 и 6 НПЗ." },
  { id: "06", phase: 2, cargo: "Железные пластины", from: "metal", to: "circuits", payload: 12000, rate: 1362, minutes: 6, labelAt: "circuits",
    note: "900 зелёных схем/мин берут 900 железных плит. Электронику ставь рядом с плавкой: тогда эту линию заменяет лента. Научный центр получает плиты своим поездом Л23 с той же погрузки. Механику, НПЗ и дальние цехи добавляй отдельными приёмными остановками под один и тот же груз." },
  { id: "07", phase: 2, cargo: "Медные пластины", from: "metal", to: "circuits", payload: 12000, rate: 2477, minutes: 6, labelAt: "circuits",
    note: "1 720 медных плит/мин уходят на 3 440 кабеля. У электроники отдельная разгрузка меди. Механике для конструкций малой плотности нужен отдельный приём на 600 медных плит/мин." },
  { id: "08", phase: 2, cargo: "Пластмассовый брусок", from: "oil", to: "circuits", payload: 12000, rate: 449, minutes: 7, labelAt: "oil",
    note: "370 пластика/мин на 185 красных схем. Ещё 150 пластика/мин нужно механике для конструкций малой плотности. Если цех конструкций малой плотности далеко, его разгрузку пластика можно добавить к тем же поставкам." },
  { id: "09", phase: 2, cargo: "Зелёные схемы", from: "circuits", to: "science", payload: 24000, batch: 4000, rate: 80, minutes: 6, labelAt: "core",
    note: "Зелёная наука берёт 30 схем/мин, механика 20, робототехника 30. Остальные 900 схем расходуются внутри электроники на красные и синие. На карте показана основная разгрузка. Подключи робототехнику, механику и стройсклад по спросу либо снабжай соседние цехи лентами." },
  { id: "10", phase: 2, cargo: "Красные схемы", from: "circuits", to: "science", payload: 24000, batch: 2000, rate: 145, minutes: 6, labelAt: "north",
    note: "Всё в научный центр: 45 красных схем/мин на синюю науку и ещё 100 на электропечи и модули для фиолетовой. До третьего этапа хватает 45/мин. Робототехника берёт свою часть у станции электроники." },
  { id: "11", phase: 3, cargo: "Серная кислота", from: "oil", to: "uranium", payload: 100000, batch: 25000, rate: 45, minutes: 9, labelAt: "east", fluid: true,
    note: "45 кислоты/мин на 3 урановых бура (1 кислота на руду). Партию бери частичную: расход маленький." },
  { id: "12", phase: 3, cargo: "Сталь", from: "metal", to: "mechanics", payload: 12000, batch: 4000, rate: 127, minutes: 6, labelAt: "mechanics",
    note: "Всего 523 стали/мин: стройскладу 196 (рельсы, опоры, вагоны, здания), механике 127, научному центру 108, верфи 36 (Л30), снабжению форпостов 25, роботам 21, арсеналу 10. Основной дальний получатель — механика." },
  { id: "13", phase: 3, cargo: "Урановая руда", from: "uranium", to: "fuelcells", payload: 6000, batch: 1000, rate: 45, minutes: 9, labelAt: "uranium" },
  { id: "14", phase: 3, cargo: "Синие схемы", from: "circuits", to: "science", payload: 24000, batch: 1000, rate: 20, minutes: 6, labelAt: "science",
    note: "20 синих схем/мин на 30 жёлтых пакетов. Одна ракета отдельно берёт 500 синих схем. Сначала жёлтая наука. Космопорт получает отдельный приём, когда запускаешь серийные ракеты." },
  { id: "15", phase: 3, cargo: "Каркасы роботов", from: "robots", to: "science", payload: 6000, batch: 500, rate: 10, minutes: 6, labelAt: "robots", onDemand: true,
    note: "Возить по заказу или короткой лентой при близком размещении. Цель для 30 жёлтых пакетов в минуту — 10 каркасов в минуту без бонусов." },
  { id: "16", phase: 3, cargo: "Конструкции малой плотности", from: "mechanics", to: "science", payload: 12000, batch: 1000, rate: 30, minutes: 7, labelAt: "bend",
    note: "30 конструкций/мин на 30 жёлтых пакетов. Одна ракета отдельно берёт 500. После запуска космопорта добавь разгрузку для ракет. Отдельно следи за медью, пластиком и сталью." },
  { id: "19", phase: 3, cargo: "Ракетное топливо", from: "oil", to: "launch", payload: 2400, batch: 500, rate: 10, minutes: 9, labelAt: "launch",
    note: "10 ракетного топлива/мин: 1 ракета за 5 минут (в Space Age деталь ракеты = 1 синяя схема + 1 конструкция + 1 топливо, 50 деталей на ракету)." },
  { id: "20", phase: 3, cargo: "Стройгрузы для колоний", from: "build", to: "robocargo", batch: 400, rate: 25, minutes: 8, labelAt: "build", onDemand: true,
    note: "Смешанный сервисный рейс. 400 предметов — пример полезной партии, фактическое число зависит от состава груза и фильтров слотов. Дальше дроны относят экспорт к шахте." },
  { id: "21", phase: 3, cargo: "Космическая и планетарная наука", from: "robocargo", to: "science", batch: 600, rate: 30, minutes: 8, labelAt: "robocargo", onDemand: true,
    note: "30 космических пакетов/мин с орбиты для лабораторий. Скоропортящуюся науку других планет отправляй без долгого ожидания." },
  { id: "22", phase: 3, cargo: "Топливные ячейки АЭС", from: "fuelcells", to: "power", batch: 50, rate: 2, minutes: 5, labelAt: "power", onDemand: true,
    note: "На таком расстоянии сначала подойдет лента или локальная робосеть. Если АЭС далеко, используй сервисный рейс; отработанные ячейки вези обратно отдельными фильтрованными слотами и выгружай в отдельный буфер." },
  { id: "28", phase: 2, cargo: "Уголь для гранат", from: "bulk", to: "science", payload: 6000, rate: 150, minutes: 7, labelAt: "science",
    note: "150 угля/мин на 15 гранат для серой науки. Один поезд, ходит редко: 6 000 угля хватает на 40 минут. Можно цеплять вагон угля к поезду Л23." },
  { id: "29", phase: 2, cargo: "Взрывчатка и пластик", from: "oil", to: "arsenal", payload: 6000, batch: 1000, rate: 19, minutes: 9, labelAt: "arsenal", onDemand: true,
    note: "11 взрывчатки и 8 пластика в минуту: снаряды для танка, ракеты и мины. Один вагон на 1 000 штук хватает почти на час; цепляй его к поезду снабжения." },
  { id: "30", phase: 3, cargo: "Сталь и медь для верфи", from: "metal", to: "launch", payload: 12000, batch: 2000, rate: 61, minutes: 9, labelAt: "launch", onDemand: true,
    note: "36 стали, 19 меди и 6,3 зелёных схем в минуту на покрытие платформы, солнечные панели и оборудование. Ходит, пока строится платформа: около 4 часов." },
  { id: "27", phase: 1, cargo: "Уголь", from: "bulk", to: "steam", payload: 6000, rate: 2160, minutes: 5, labelAt: "steam",
    note: "2 160 угля/мин на 80 бойлеров ТЭС (4 блока по 36 МВт, 144 МВт). 3 поезда. Самый первый поезд базы вместе с железной рудой: без него нет электричества. Четвёртый блок нужен уже на этапе 2." },
  { id: "23", phase: 2, cargo: "Железные пластины", from: "metal", to: "science", payload: 12000, batch: 4000, rate: 200, minutes: 6, labelAt: "west",
    note: "Красной науке 60 железа/мин на шестерни, зелёной около 135 на манипуляторы и ленты. Погрузка та же, что у Л06: «Железные плиты +». В научном центре своя разгрузка «Железные плиты −»." },
  { id: "24", phase: 2, cargo: "Медные пластины", from: "metal", to: "science", payload: 12000, batch: 2000, rate: 30, minutes: 6, labelAt: "metal",
    note: "30 медных плит/мин на 30 красных пакетов. Груз маленький: можно возить неполной партией или ставить вагон меди в состав Л23 с фильтрами слотов." },
  { id: "25", phase: 2, cargo: "Сера", from: "oil", to: "science", payload: 6000, batch: 1000, rate: 15, minutes: 9, labelAt: "upperEast",
    note: "15 серы/мин на 30 синих пакетов. Сера от НПЗ идёт только в научный центр, поэтому хватает одного поезда с небольшой партией." },
  { id: "26", phase: 2, cargo: "Обычные двигатели", from: "mechanics", to: "science", payload: 6000, batch: 1000, rate: 30, minutes: 7, labelAt: "mechanics",
    note: "30 двигателей/мин на 30 синих пакетов. Не путай с электродвигателями для робототехники: у них отдельная погрузка." }
];

const fleetInputs = new Map(fleetPlan.map(service => [service.id, {
  rate: service.rate, minutes: service.minutes, batch: service.batch ?? service.payload
}]));

function fleetCount(service, values = fleetInputs.get(service.id)) {
  return values.rate > 0 && values.minutes > 0 && values.batch > 0
    ? Math.max(1, Math.ceil(values.rate * values.minutes / values.batch)) : 0;
}
