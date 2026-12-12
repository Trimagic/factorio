"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const canvas = $("lab-canvas");
  const ctx = canvas.getContext("2d");
  const blockColors = ["#92bde1", "#e7b879", "#b9d591", "#b9a2d9", "#edaa9e", "#8dd1be", "#ddd08c", "#e2aacd"];
  const trainColors = ["#f39b66", "#90c5ff", "#d9d4a0", "#b4e79c", "#d9a7f4", "#fcbd9d", "#8fddd1", "#ef92aa"];
  const toolHints = {
    chain: "Нажми на место у пути. Ромб обозначает проходной светофор. Стрелка показывает направление, в котором он действует.",
    regular: "Нажми на место у пути. Обычный проверяет ближайший блок. Сигнал ставится справа по ходу движения.",
    erase: "Нажми на установленный сигнал, чтобы снять его. Проверь, как соединятся цвета блоков.",
    train: "Нажми на рельс выбранного маршрута. Точка задаёт положение локомотива. «Стоянка» оставляет поезд на месте."
  };
  const signalNames = { chain: "Проходной", regular: "Ж/д", empty: "пустое место" };
  const directions = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];
  let scene = "yard";
  let lab;
  let tool = "chain";
  let clock = null;
  let buttons = new Map();
  const trainCards = new Map();
  function rule(x, y, tx, ty, color, size) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tx, ty);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.stroke();
  }

  function text(value, x, y, color, size = 14, align = "left") {
    ctx.font = "700 " + size + "px Inter, Segoe UI, sans-serif";
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  function pointOn(path, distance) {
    const index = Math.min(path.edges.length - 1, path.distances.findLastIndex(value => value <= distance));
    const [x, y] = lab.plan.points[path.nodes[index]];
    const [tx, ty] = lab.plan.points[path.nodes[index + 1]];
    const factor = (distance - path.distances[index]) / path.edges[index].length;
    return [x + (tx - x) * factor, y + (ty - y) * factor, Math.atan2(ty - y, tx - x)];
  }

  function drawTrain(train) {
    const color = trainColors[(train.id - 1) % trainColors.length];
    for (let i = train.wagons; i >= 0; i--) {
      const position = train.pos - 13 - i * 28;
      if (position < 0) continue;
      const [x, y, angle] = pointOn(train.path, position);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = i ? "#403c35" : color;
      ctx.fillRect(-12, -9, 24, 18);
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.strokeRect(-12, -9, 24, 18);
      if (!i) {
        ctx.fillStyle = "#211f1b";
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(1, -4);
        ctx.lineTo(1, 4);
        ctx.fill();
      }
      ctx.restore();
      if (!i) {
        ctx.fillStyle = "#1f1d1a";
        ctx.fillRect(x - 15, y - 32, 30, 17);
        text("№" + train.id, x, y - 19, color, 12, "center");
      }
    }
  }

  function paint() {
    ctx.fillStyle = "#24221e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let x = 0; x < canvas.width; x += 24) rule(x, 0, x, canvas.height, "#322f29", 1);
    for (let y = 0; y < canvas.height; y += 24) rule(0, y, canvas.width, y, "#322f29", 1);
    const traffic = lab.traffic();
    const colors = $("lab-blocks").checked;
    if (tool === "train") {
      for (const edge of selectedRoute().edges) {
        rule(...lab.plan.points[edge.from].slice(0, 2), ...lab.plan.points[edge.to].slice(0, 2), "#e8c88499", 29);
      }
    }
    for (const edge of lab.edges.values()) {
      const [x, y] = lab.plan.points[edge.from];
      const [tx, ty] = lab.plan.points[edge.to];
      rule(x, y, tx, ty, "#171512", 17);
      rule(x, y, tx, ty, colors ? blockColors[(edge.block - 1) % blockColors.length] : "#afaaa1", 10);
      rule(x, y, tx, ty, traffic.occupied.has(edge.block) ? "#773d35" : traffic.reserved.has(edge.block) ? "#807043" : "#3b3831", 5);
      if (colors && edge.length >= 100) {
        const labelX = (x + tx) / 2 + (Math.abs(tx - x) < 20 ? 18 : 0);
        const labelY = (y + ty) / 2 + (Math.abs(tx - x) < 20 ? 5 : 21);
        text("Б" + edge.block, labelX, labelY, "#c5c0b8", 12, "center");
      }
    }
    for (const [x, y, name] of Object.values(lab.plan.points)) {
      if (!name) continue;
      ctx.fillStyle = "#e3c88a";
      ctx.fillRect(x - 5, y - 11, 10, 5);
      const above = y > 67;
      const align = x > 850 ? "right" : x < 170 ? "left" : "center";
      text(name, x, y + (above ? -36 : 42), "#e9dec2", 16, align);
    }
    for (const train of lab.trains) drawTrain(train);
    for (const [key, button] of buttons) {
      const type = lab.signals[key] ?? "empty";
      const lamp = lab.lamp(key, traffic);
      button.dataset.kind = type;
      button.dataset.lamp = lamp;
      const description = button.dataset.title + " · " + signalNames[type] + (lamp === "empty" ? "" : " · " + ({ red: "красный", green: "зелёный", yellow: "жёлтый", blue: "синий" })[lamp]);
      button.title = description;
      button.setAttribute("aria-label", description);
    }
  }

  function trainList() {
    const active = new Set(lab.trains.map(train => train.id));
    for (const [id, card] of trainCards) {
      if (active.has(id)) continue;
      card.element.remove();
      trainCards.delete(id);
    }
    for (const train of lab.trains) {
      if (!trainCards.has(train.id)) {
        const element = document.createElement("section");
        element.className = "lab-train";
        const title = document.createElement("h4");
        title.textContent = "№" + train.id + " · 1–" + train.wagons;
        title.style.color = trainColors[(train.id - 1) % trainColors.length];
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "Убрать поезд №" + train.id);
        remove.addEventListener("click", () => {
          lab.trains = lab.trains.filter(item => item !== train);
          if (!lab.crash) lab.refresh();
          render();
        });
        const itinerary = document.createElement("p");
        itinerary.textContent = train.path.name;
        const status = document.createElement("p");
        element.append(title, remove, itinerary, status);
        $("lab-trains").append(element);
        trainCards.set(train.id, { element, status });
      }
      const { element, status } = trainCards.get(train.id);
      element.dataset.status = train.status.code;
      status.textContent = train.status.text;
    }
  }

  function render() {
    paint();
    trainList();
    $("lab-frame").textContent = "Шаг " + lab.frames;
    $("lab-run").textContent = clock === null ? "Пуск" : "Пауза";
    $("lab-run").disabled = lab.crash;
    $("lab-step").disabled = lab.crash;
  }

  function feedback(value) {
    $("lab-feedback").textContent = value;
  }

  function pause() {
    if (clock !== null) clearInterval(clock);
    clock = null;
  }

  function step() {
    const previous = lab.trains.map(train => [train.pos, train.reservation]);
    lab.step();
    if (lab.crash) {
      pause();
      feedback("Столкновение. Верни поезда в начало и проверь границы блоков.");
    } else if (lab.trains.every(train => ["done", "park", "no-path"].includes(train.status.code))) {
      pause();
    } else if (clock !== null && lab.trains.every((train, i) => train.pos === previous[i][0] && train.reservation === previous[i][1]
      && !["move", "reserve"].includes(train.status.code) && lab.frames >= train.delay)) {
      pause();
      feedback("Движение остановилось. Причина ожидания указана на карточке каждого поезда.");
    }
    render();
  }

  function start() {
    clock = setInterval(step, Number($("lab-speed").value));
  }

  function selectedRoute() {
    return lab.routes[$("lab-route").selectedIndex];
  }

  function addTrain(progress = 0) {
    pause();
    if (lab.crash) {
      feedback("Верни поезда в начало перед следующим запуском.");
      return;
    }
    const added = lab.add({ route: $("lab-route").selectedIndex, wagons: Number($("lab-wagons").value), parked: $("lab-park").checked, progress });
    feedback(added ? "" : "Нет места для состава или уже поставлено 8 поездов. Выбери другой участок.");
    render();
  }

  function createSignalButtons() {
    buttons = new Map();
    const pointButtons = lab.slots.flatMap(slot => [slot.toward, slot.other].map(end => {
      const [x, y] = lab.plan.points[slot.node];
      const [tx, ty] = lab.plan.points[end];
      const length = Math.hypot(tx - x, ty - y);
      const dx = (tx - x) / length;
      const dy = (ty - y) / length;
      const arrow = directions[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "lab-signal";
      button.style.left = (x - dy * 23) / canvas.width * 100 + "%";
      button.style.top = (y + dx * 23) / canvas.height * 100 + "%";
      button.dataset.title = (slot.index + 1) + " · " + slot.name + " " + arrow;
      const icon = document.createElement("i");
      const caption = document.createElement("span");
      caption.textContent = (slot.index + 1) + arrow;
      button.append(icon, caption);
      const key = slot.node + ">" + end;
      button.addEventListener("click", () => {
        if (tool === "train") {
          feedback("Для поезда нажми на рельс между светофорами.");
          return;
        }
        pause();
        lab.edit(key, tool === "erase" ? null : tool);
        feedback(tool === "erase" ? "Сигнал снят · " + slot.name + " " + arrow : signalNames[tool] + " установлен · " + slot.name + " " + arrow);
        render();
      });
      buttons.set(key, button);
      return button;
    }));
    $("lab-slots").replaceChildren(...pointButtons);
  }

  function loadScene(key) {
    pause();
    scene = key;
    lab = new RailLab(railLabPlans[key]);
    $("lab-instruction").textContent = lab.plan.instruction;
    for (const button of $("lab-scenes").children) button.setAttribute("aria-pressed", String(button.dataset.scene === key));
    $("lab-route").replaceChildren(...lab.routes.map((route, i) => new Option(route.name, i)));
    $("lab-trains").replaceChildren();
    trainCards.clear();
    createSignalButtons();
    feedback("");
    render();
  }

  for (const [key, plan] of Object.entries(railLabPlans)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "phase-button";
    button.dataset.scene = key;
    button.textContent = plan.title;
    button.addEventListener("click", () => loadScene(key));
    $("lab-scenes").append(button);
  }
  function selectTool(value) {
    tool = value;
    $("lab-stage").classList.toggle("placing", tool === "train");
    for (const button of document.querySelectorAll("[data-lab-tool]")) button.setAttribute("aria-pressed", String(button.dataset.labTool === tool));
    $("lab-tool-hint").textContent = toolHints[tool];
    if (lab) render();
  }
  document.querySelectorAll("[data-lab-tool]").forEach(button => button.addEventListener("click", () => selectTool(button.dataset.labTool)));
  document.querySelectorAll("[data-lab-lesson]").forEach(button => button.addEventListener("click", () => {
    loadScene(button.dataset.labLesson);
    $("lab-title").scrollIntoView();
    $("lab-scenes").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }));
  $("lab-run").addEventListener("click", () => {
    if (clock === null) {
      feedback("");
      start();
    } else {
      pause();
    }
    render();
  });
  $("lab-step").addEventListener("click", () => { pause(); feedback(""); step(); });
  $("lab-rewind").addEventListener("click", () => {
    pause();
    lab.resetTrains();
    feedback(lab.crash ? "Стартовые позиции пересеклись. Убери один из этих поездов и снова верни составы в начало." : "");
    render();
  });
  $("lab-speed").addEventListener("change", () => { if (clock !== null) { pause(); start(); } });
  $("lab-add").addEventListener("click", () => addTrain());
  $("lab-preset").addEventListener("click", () => loadScene(scene));
  $("lab-clear").addEventListener("click", () => {
    pause();
    lab.signals = {};
    lab.buildBlocks();
    if (!lab.crash) lab.refresh();
    feedback("Все сигналы сняты. Пуск проверит движение без границ блоков.");
    render();
  });
  $("lab-blocks").addEventListener("change", paint);
  $("lab-route").addEventListener("change", paint);
  canvas.addEventListener("click", event => {
    if (tool !== "train") return;
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) * canvas.width / box.width;
    const y = (event.clientY - box.top) * canvas.height / box.height;
    const path = selectedRoute();
    let best = { offset: 0, gap: Infinity };
    for (const [index, edge] of path.edges.entries()) {
      const [ax, ay] = lab.plan.points[path.nodes[index]];
      const [bx, by] = lab.plan.points[path.nodes[index + 1]];
      const dx = bx - ax;
      const dy = by - ay;
      const fraction = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / edge.length ** 2));
      const gap = Math.hypot(x - ax - dx * fraction, y - ay - dy * fraction);
      if (gap < best.gap) best = { gap, offset: path.distances[index] + edge.length * fraction };
    }
    if (best.gap > 26) {
      feedback("Нажми ближе к подсвеченному маршруту.");
      return;
    }
    addTrain(best.offset / path.length);
  });

  selectTool("chain");
  loadScene(scene);
})();
