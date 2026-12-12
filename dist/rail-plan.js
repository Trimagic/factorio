"use strict";

(() => {
  const width = 1360;
  const palette = { ink: "#e8e6e2", muted: "#b3ada2", rail: "#847f75", route: "#f6ba70",
    chain: "#80ced4", regular: "#a7cf7e", stop: "#f0ad69", turnout: "#cdc9c1" };
  const el = id => document.getElementById(id);
  const canvas = el("detail-map");
  const context = canvas.getContext("2d");
  const viewButtons = [...document.querySelectorAll(".view-button")];
  const first = {
    height: 627,
    kicker: "ПЕРВАЯ ПОСТАВКА / ЖЕЛЕЗНАЯ РУДА",
    title: "Шахта ↔ разгрузка у базы",
    description: "Два односторонних пути соединены разворотами по краям. Обе станции стоят на боковых ветках. Нажми на номер, чтобы увидеть порядок постройки.",
    paths: [
      "M 139 248 H 1215 C 1338 248 1338 375 1215 375 H 139 C 31 375 31 248 139 248",
      "M 560 248 C 516 248 523 156 467 156 H 251 C 194 156 201 248 142 248",
      "M 747 375 C 797 375 785 499 843 499 H 1067 C 1121 499 1117 375 1170 375"
    ],
    highlighted: [
      "M 560 248 C 516 248 523 156 467 156 H 251 C 194 156 201 248 142 248",
      "M 142 248 C 31 248 31 375 139 375 H 747",
      "M 747 375 C 797 375 785 499 843 499 H 1067 C 1121 499 1117 375 1170 375",
      "M 1170 375 H 1215 C 1338 375 1338 248 1215 248 H 560"
    ],
    arrows: [[736,248,180],[955,248,180],[1265,263,206],[522,212,230],[436,156,180],[231,160,169],[74,309,90],
      [260,375,0],[506,375,0],[696,375,0],[801,440,64],[883,499,0],[1091,488,315],[1211,375,0]],
    signals: [
      ["chain",600,248,180],["regular",519,248,180],["regular",482,156,180],
      ["chain",211,248,180],["chain",227,159,165],["regular",114,251,173],
      ["chain",704,375,0],["regular",790,375,0],["regular",849,499,0],
      ["chain",1124,375,0],["chain",1084,497,-17],["regular",1201,375,0]
    ],
    turnouts: [[560,248],[142,248],[747,375],[1170,375]],
    stops: [[275,156,180],[1056,499,0]],
    trains: [[304,156,180],[1025,499,0]],
    labels: [
      [110,53,"01 · ЖЕЛЕЗНАЯ ШАХТА",palette.route,21],[110,80,"Буры → лента → погрузочные сундуки",palette.muted,15],
      [288,111,"Железная руда +",palette.ink,18],[680,219,"ПУСТОЙ ПОЕЗД К ШАХТЕ",palette.muted,14],
      [182,421,"ПОЛНЫЙ ПОЕЗД К БАЗЕ",palette.route,14],[809,562,"02 · РАЗГРУЗКА И ПЛАВКА",palette.route,21],
      [809,588,"Железная руда − → буфер → печи → пластины",palette.ink,16],
      [469,546,"Резерв под Т-узел",palette.muted,17],[469,569,"Подъезд новых шахт и цехов",palette.muted,14]
    ],
    points: [
      { x: 247, y: 112, label: "Погрузка у шахты", kind: "ОСТАНОВКА · ЖЕЛЕЗНАЯ РУДА +",
        text: "Построй сквозной карман на верхнем пути. Поезд здесь едет справа налево, поэтому остановка и сигналы стоят с северной стороны рельса.",
        tips: ["Останови у станции состав 1–3. По подсказке в игре разметь места всех вагонов и локомотива.", "Буры → ленты → сундуки → манипуляторы → вагоны. Два обычных вагона вмещают 4 000 руды, по 2 000 на каждый.", "Начальный лимит станции — один поезд. Условие отправления — полный груз."] },
      { x: 570, y: 192, label: "Въезд и выход у шахты", kind: "СТРЕЛКИ И СИГНАЛЫ · СЕВЕРНЫЙ ПУТЬ",
        text: "Стрелка получается, когда планировщик рельсов соединяет ветку с магистралью. По ходу движения направо от рельса ставь сигнал перед точкой, где пути расходятся или сходятся.",
        tips: ["На разветвлении справа: цепной перед стрелкой, обычный на прямом пути после неё и обычный на ветке после неё.", "На слиянии слева: по цепному перед стрелкой на каждом подходе, обычный после объединения.", "После обычного сигнала оставь место на весь состав до следующего сигнала или конфликта."] },
      { x: 100, y: 312, label: "Развороты и направления", kind: "МАГИСТРАЛЬ · ДВА ОДНОСТОРОННИХ ПУТИ",
        text: "Сделай по развороту за каждой станцией. Верхний путь ведёт на запад, нижний — на восток. Локомотив всегда остаётся в голове состава.",
        tips: ["Поезд с рудой после шахты огибает западный конец и идёт по нижнему пути.", "Пустой поезд после базы огибает восточный конец и возвращается по верхнему пути.", "Повороты и расстояния на схеме условны. В игре строить их нужно планировщиком рельсов."] },
      { x: 1153, y: 548, label: "Разгрузка и заправка", kind: "ОСТАНОВКА · ЖЕЛЕЗНАЯ РУДА −",
        text: "На нижней ветке поезд едет слева направо. Поставь остановку с южной стороны. Передай руду через сундуки в печи, пластины подай лентой на шину.",
        tips: ["На въезде и выезде повтори схему разветвления и слияния в направлении на восток.", "Подавай топливо манипулятором рядом с локомотивом. В расписании: «Железная руда +» до полного груза, «Железная руда −» до пустого.", "Лимит разгрузки — один поезд. Проверь в автоматическом режиме полный цикл туда и обратно."] },
      { x: 521, y: 481, label: "Куда подвести новые ветки", kind: "РЕЗЕРВ · ЮЖНЫЙ КОРИДОР",
        text: "Оставь площадку под полноценное Т-ответвление между станциями. Оно соединит оба направления магистрали с двумя путями к новым районам.",
        tips: ["Пока площадка свободна, первый состав проезжает по прямой. Пунктир показывает только резерв.", "Отнеси новый узел от станционного съезда минимум на один целый состав между границами конфликтных участков. Если места меньше, рассматривай близкие конфликты как единый узел.", "Открой вкладку «Т-образный узел», чтобы увидеть все входы, выходы и направление сигналов."] }
    ]
  };
  const junction = {
    height: 538,
    kicker: "РАСШИРЕНИЕ СЕТИ / ДВУХПУТНОЕ ОТВЕТВЛЕНИЕ",
    title: "Подключение нового района",
    description: "На схеме весь Т-узел считается одним конфликтным участком. Три цепных сигнала охраняют входы, три обычных стоят на выходах.",
    paths: [
      "M 70 179 H 1290", "M 70 307 H 1290",
      "M 867 179 C 759 179 560 292 560 390 V 502",
      "M 421 307 C 493 307 560 336 560 390",
      "M 683 502 V 390 C 683 295 520 179 438 179",
      "M 683 390 C 683 334 805 307 895 307"
    ],
    arrows: [[1224,179,180],[971,179,180],[327,179,180],[155,179,180],[158,307,0],[321,307,0],[1029,307,0],[1211,307,0],
      [562,485,90],[683,483,270],[763,204,154],[612,299,235],[770,321,339],[513,325,24]],
    signals: [
      ["chain",921,179,180],["chain",369,307,0],["chain",683,420,270],
      ["regular",389,179,180],["regular",947,307,0],["regular",560,430,90]
    ],
    stops: [],
    turnouts: [[867,179],[421,307],[438,179],[895,307],[560,390],[683,390]],
    labels: [
      [72,82,"ЗАПАД",palette.ink,20],[1179,82,"ВОСТОК",palette.ink,20],
      [460,116,"ГРАНИЦЫ КОНФЛИКТНОГО УЧАСТКА",palette.route,15],
      [792,465,"К ШАХТАМ, НЕФТЕПРОМЫСЛАМ И ЦЕХАМ",palette.ink,16],
      [792,488,"Боковые станции — после узла и участка ожидания",palette.muted,14],
      [73,345,"Свободный участок ≥ состав 1–3",palette.muted,14],
      [1047,346,"Свободный участок ≥ состав 1–3",palette.muted,14]
    ],
    points: [
      { x: 945, y: 129, label: "Входы в узел", kind: "ЦЕПНЫЕ СИГНАЛЫ · 3 ВХОДА",
        text: "Поставь цепной сигнал на каждом входящем пути: сверху с востока, снизу с запада и на правом пути вертикальной ветки. Значки на схеме уже смещены на правую сторону по ходу движения.",
        tips: ["Сигнал должен стоять до первой стрелки или пересечения.", "Когда поезд не может покинуть узел по своему маршруту, он ждёт перед входом."] },
      { x: 682, y: 244, label: "Стрелки и пересечения", kind: "КОНФЛИКТНЫЙ УЧАСТОК",
        text: "Соедини магистраль с обоими путями ответвления. Маркеры-окружности показывают места ветвления. Пересечение двух линий само по себе не означает стрелку.",
        tips: ["Для первой версии оставь весь узел одним блоком. Это проще проверить, хотя через узел одновременно проходит только один поезд.", "Возьми сигнал в руку в игре и посмотри цвета блоков. Если позже разделишь узел внутри, ставь там цепные сигналы."] },
      { x: 977, y: 351, label: "Выходы и место для состава", kind: "ОБЫЧНЫЕ СИГНАЛЫ · 3 ВЫХОДА",
        text: "Поставь обычные сигналы на верхнем пути к западу, нижнем пути к востоку и на левом пути вертикальной ветки к югу.",
        tips: ["Между каждым выходным сигналом и следующим сигналом оставь как минимум длину состава 1–3 до следующего конфликта.", "Расположи станционные карманы дальше по ветке. Поезд на станции или в очереди должен целиком помещаться вне магистрали."] },
      { x: 744, y: 466, label: "Подключение нового источника", kind: "ПОДЪЕЗД · ШАХТА, НЕФТЬ ИЛИ ЦЕХ",
        text: "Продли оба пути к новому объекту. Сделай сквозной станционный карман и обеспечь обратный путь по кольцу или развороту.",
        tips: ["У второй железной шахты назови погрузку «Железная руда +», чтобы существующие поезда могли использовать любой доступный источник.", "У нефтяного поля отдельный состав с цистернами и остановка «Сырая нефть +». Железнодорожный стандарт 1–3 сохраняется."] }
    ]
  };

  const inventory = Object.entries(factoryPlan).map(([id, district]) => ({
    id, district, columns: [district.incoming, district.equipment, district.outgoing]
  }));

  const expansions = [
    ["Новая шахта железа", "Погрузка «Железная руда +», тот же поезд 1–3, разгрузка у металлургии. Когда появится несколько поставщиков, выставляй лимит 1 только при запасе на весь состав — 4 000 руды, по 2 000 для каждого вагона."],
    ["Новые медь, уголь и камень", "Каждому грузу свои остановки «+» и «−». Медь веди к отдельному ряду печей, уголь — к химии и топливу, камень — к цеху рельсов и кирпича. Одинаковые имена давай только точкам с одним и тем же грузом и назначением."],
    ["Второе нефтяное поле", "Качалки → резервуары → помпы → состав с двумя цистернами → резервуары нефтехимии. Погрузка снова называется «Сырая нефть +». Открывай разгрузку только при наличии места под весь груз. При продвинутой переработке расходуй мазут на смазочную жидкость, дизельное топливо — на твёрдое топливо, а избыток перерабатывай дальше: мазут в дизельное топливо, дизельное топливо в газ. Заполненный резервуар мазута, дизельного топлива или газа останавливает переработку."]
  ];

  let currentView = "network";
  let enlarged = false;
  const diagrams = { first, junction };

  function line(pathData, color, size, dash = []) {
    context.strokeStyle = color;
    context.lineWidth = size;
    context.setLineDash(dash);
    context.stroke(new Path2D(pathData));
    context.setLineDash([]);
  }

  function drawDiagram(diagram) {
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * density;
    canvas.height = diagram.height * density;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.fillStyle = "#26241f";
    context.fillRect(0, 0, width, diagram.height);
    for (let x = 0; x < width; x += 20) {
      context.fillStyle = x % 100 ? "#aca69a17" : "#aca69a29";
      context.fillRect(x, 0, 1, diagram.height);
    }
    for (let y = 0; y < diagram.height; y += 20) {
      context.fillStyle = y % 100 ? "#aca69a17" : "#aca69a29";
      context.fillRect(0, y, width, 1);
    }
    if (diagram === first) {
      context.fillStyle = "#e7bb6510";
      context.fillRect(103, 37, 404, 157);
      context.fillRect(816, 463, 356, 138);
      line("M 490 388 V 520 M 551 388 V 520", "#a39c8f", 3, [8, 8]);
      line("M 1069 526 H 1198 V 580 H 1260", palette.route, 2, [4, 6]);
      direction(1257, 580, 0);
      text(1198, 605, "На шину базы", palette.route, 14);
    } else {
      context.fillStyle = "#d4b87b0f";
      context.fillRect(372, 139, 576, 287);
      context.setLineDash([6, 8]);
      context.strokeStyle = "#d4b87b66";
      context.strokeRect(372, 139, 576, 287);
      context.setLineDash([]);
    }
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const path of diagram.paths) line(path, "#171613", 13);
    for (const path of diagram.paths) {
      line(path, palette.rail, 8);
      line(path, "#322f29", 4);
      line(path, "#969084", 3, [1, 9]);
    }
    for (const path of diagram.highlighted || []) line(path, "#cf9c5e", 2);
    for (const [x, y, angle] of diagram.arrows) direction(x, y, angle);
    for (const [x, y] of diagram.turnouts) {
      context.fillStyle = "#26241f";
      context.strokeStyle = palette.turnout;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x, y, 5, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    }
    for (const [kind, x, y, angle] of diagram.signals) symbol(kind, x, y, angle);
    for (const [x, y, angle] of diagram.stops) symbol("stop", x, y, angle);
    for (const [x, y, angle] of diagram.trains || []) train(x, y, angle);
    for (const label of diagram.labels) text(...label);
  }

  function text(x, y, label, color, fontSize) {
    context.fillStyle = color;
    context.font = "700 " + fontSize + "px Inter, Segoe UI, sans-serif";
    context.fillText(label, x, y);
  }

  function direction(x, y, angle) {
    context.save();
    context.translate(x, y);
    context.rotate(angle * Math.PI / 180);
    context.fillStyle = palette.route;
    context.beginPath();
    context.moveTo(9, 0);
    context.lineTo(-7, -5);
    context.lineTo(-4, 0);
    context.lineTo(-7, 5);
    context.fill();
    context.restore();
  }

  function symbol(kind, x, y, angle) {
    context.save();
    context.translate(x, y);
    context.rotate(angle * Math.PI / 180);
    context.strokeStyle = palette[kind];
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(0, 5);
    context.lineTo(0, 17);
    context.stroke();
    context.fillStyle = palette[kind];
    if (kind === "stop") {
      context.fillRect(-10, 15, 20, 10);
    } else if (kind === "chain") {
      context.translate(0, 19);
      context.rotate(Math.PI / 4);
      context.fillRect(-4.5, -4.5, 9, 9);
    } else {
      context.beginPath();
      context.arc(0, 19, 5, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function train(x, y, angle) {
    context.save();
    context.translate(x, y);
    context.rotate(angle * Math.PI / 180);
    for (const [index, carX] of [0, -38, -76].entries()) {
      context.fillStyle = index ? "#423e36" : "#b47d47";
      context.strokeStyle = index ? "#bbb6ac" : "#ffd299";
      context.lineWidth = 1.5;
      context.fillRect(carX - 16, -7, 32, 14);
      context.strokeRect(carX - 16, -7, 32, 14);
    }
    context.restore();
  }

  function makeButton(textContent, className, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = textContent;
    button.className = className;
    if (label) button.setAttribute("aria-label", label);
    return button;
  }

  function showPoint(index) {
    const point = diagrams[currentView].points[index];
    el("point-kind").textContent = point.kind;
    el("point-title").textContent = point.label;
    const explanation = document.createElement("p");
    explanation.textContent = point.text;
    const tips = document.createElement("ul");
    for (const statement of point.tips) {
      const item = document.createElement("li");
      item.textContent = statement;
      tips.append(item);
    }
    el("point-text").replaceChildren(explanation, tips);
    for (const id of ["detail-markers", "detail-steps"]) {
      [...el(id).children].forEach((button, position) => button.setAttribute("aria-pressed", String(position === index)));
    }
  }

  function showView(name) {
    currentView = name;
    const diagram = diagrams[name];
    for (const button of viewButtons) button.setAttribute("aria-pressed", String(button.dataset.view === name));
    el("network-view").hidden = name !== "network";
    el("detail-view").hidden = !diagram;
    el("space-view").hidden = name !== "space";
    if (name === "network") {
      el("viewport").dispatchEvent(new Event("planner:show-map"));
      return;
    }
    if (!diagram) return;
    el("detail-kicker").textContent = diagram.kicker;
    el("detail-title").textContent = diagram.title;
    el("detail-description").textContent = diagram.description;
    el("detail-markers").replaceChildren();
    el("detail-steps").replaceChildren();
    for (const [index, point] of diagram.points.entries()) {
      const marker = makeButton(String(index + 1), "diagram-marker", point.label);
      marker.title = point.label;
      marker.style.left = 100 * point.x / width + "%";
      marker.style.top = 100 * point.y / diagram.height + "%";
      marker.addEventListener("click", () => showPoint(index));
      el("detail-markers").append(marker);
      const step = makeButton("", "step-button");
      const number = document.createElement("b");
      number.textContent = String(index + 1);
      step.append(number, point.label);
      step.addEventListener("click", () => showPoint(index));
      el("detail-steps").append(step);
    }
    drawDiagram(diagram);
    showPoint(0);
  }

  for (const button of viewButtons) button.addEventListener("click", () => showView(button.dataset.view));
  el("detail-size").addEventListener("click", () => {
    enlarged = !enlarged;
    el("detail-stage").classList.toggle("enlarged", enlarged);
    el("detail-size").textContent = enlarged ? "Уместить схему" : "Увеличить схему";
    el("detail-size").setAttribute("aria-pressed", String(enlarged));
  });
  window.addEventListener("resize", () => {
    if (diagrams[currentView]) drawDiagram(diagrams[currentView]);
  });

  const rows = inventory.map(({ id, district, columns }) => {
    const row = document.createElement("tr");
    const heading = document.createElement("th");
    heading.scope = "row";
    const jump = makeButton(district.title, "table-district");
    jump.addEventListener("click", () => {
      showView("network");
      window.dispatchEvent(new CustomEvent("planner:district", { detail: id }));
    });
    heading.append(jump);
    row.append(heading);
    for (const items of columns) {
      const cell = document.createElement("td");
      const list = document.createElement("ul");
      for (const value of items) {
        const item = document.createElement("li");
        item.textContent = value;
        list.append(item);
      }
      cell.append(list);
      row.append(cell);
    }
    el("supply-table").append(row);
    return { row, target: [district.title, district.kind, district.short, ...columns.flat()].join(" ").toLowerCase().replaceAll("ё", "е") };
  });
  el("supply-search").addEventListener("input", event => {
    const words = event.target.value.toLowerCase().replaceAll("ё", "е").trim().split(/\s+/);
    for (const { row, target } of rows) row.hidden = !words.every(word => target.includes(word));
    el("supply-empty").hidden = rows.some(({ row }) => !row.hidden);
  });
  for (const [title, body] of expansions) {
    const card = document.createElement("article");
    const heading = document.createElement("h3");
    const description = document.createElement("p");
    heading.textContent = title;
    description.textContent = body;
    card.append(heading, description);
    el("expansion").append(card);
  }
})();
