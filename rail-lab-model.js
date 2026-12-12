"use strict";

class RailLab {
  constructor(plan) {
    this.plan = plan;
    this.edges = new Map();
    this.incident = new Map(Object.keys(plan.points).map(node => [node, []]));
    this.routes = plan.routes.map(route => {
      const nodes = route.path.split(" ");
      const distances = [0];
      const edges = nodes.slice(0, -1).map((from, i) => {
        const to = nodes[i + 1];
        const id = [from, to].sort().join(":");
        if (!this.edges.has(id)) {
          const [x, y] = plan.points[from];
          const [tx, ty] = plan.points[to];
          const edge = { id, from, to, length: Math.hypot(tx - x, ty - y) };
          this.edges.set(id, edge);
          this.incident.get(from).push(edge);
          this.incident.get(to).push(edge);
        }
        const edge = this.edges.get(id);
        distances.push(distances.at(-1) + edge.length);
        return edge;
      });
      return { ...route, nodes, distances, edges, length: distances.at(-1) };
    });
    this.slots = plan.slots.map((slot, index) => {
      const otherEdge = this.incident.get(slot.node).find(edge => edge.from !== slot.toward && edge.to !== slot.toward);
      const other = otherEdge.from === slot.node ? otherEdge.to : otherEdge.from;
      return { ...slot, other, index };
    });
    this.gates = new Map(this.slots.flatMap(slot => [[slot.node + ">" + slot.toward, slot], [slot.node + ">" + slot.other, slot]]));
    this.signals = { ...plan.good };
    this.trains = [];
    this.frames = 0;
    this.nextId = 1;
    this.crash = false;
    this.buildBlocks();
    plan.trains.forEach(train => this.add(train));
  }

  buildBlocks() {
    const parents = new Map([...this.edges.keys()].map(id => [id, id]));
    const root = id => {
      while (id !== parents.get(id)) id = parents.get(id);
      return id;
    };
    for (const [node, edges] of this.incident) {
      const slot = this.slots.find(item => item.node === node);
      if (slot && (this.signals[node + ">" + slot.toward] || this.signals[node + ">" + slot.other])) continue;
      for (const edge of edges.slice(1)) parents.set(root(edge.id), root(edges[0].id));
    }
    const names = new Map();
    for (const edge of this.edges.values()) {
      const key = root(edge.id);
      if (!names.has(key)) names.set(key, names.size + 1);
      edge.block = names.get(key);
    }
    this.trains.forEach(train => { train.reservation = null; });
  }

  edit(key, type) {
    if (type) this.signals[key] = type;
    else delete this.signals[key];
    this.buildBlocks();
    if (!this.crash) this.refresh();
  }

  add({ route, progress = 0, wagons = 2, parked = false, delay = 0 }) {
    const path = this.routes[route];
    const length = (wagons + 1) * 28;
    const start = Math.min(path.length, Math.max(length + 4, path.length * progress));
    const train = { route, path, length, start, pos: start, wagons, parked, delay, id: this.nextId, reservation: null };
    if (path.length < length) return false;
    if (this.trains.length >= 8 || this.conflict(train, start)) return false;
    this.nextId++;
    this.trains.push(train);
    this.refresh();
    return true;
  }

  resetTrains() {
    this.frames = 0;
    this.crash = false;
    for (const train of this.trains) {
      train.pos = train.start;
      train.reservation = null;
    }
    this.refresh();
    for (const train of this.trains) {
      const overlap = this.conflict(train, train.pos);
      if (!overlap) continue;
      train.status = overlap.status = { code: "crash", text: "На старте поезда №" + train.id + " и №" + overlap.id + " занимают один участок" };
      this.crash = true;
      break;
    }
  }

  spans(train, position = train.pos) {
    const { distances, edges, nodes } = train.path;
    const tail = Math.max(0, position - train.length);
    return edges.flatMap((edge, i) => {
      const lo = Math.max(tail, distances[i]) - distances[i];
      const hi = Math.min(position, distances[i + 1]) - distances[i];
      if (hi - lo < .01) return [];
      return [{ edge, start: nodes[i] === edge.from ? lo : edge.length - hi, end: nodes[i] === edge.from ? hi : edge.length - lo }];
    });
  }

  conflict(train, position) {
    const spans = this.spans(train, position);
    const endpoints = span => [
      span.start < 1 ? span.edge.from : null,
      span.edge.length - span.end < 1 ? span.edge.to : null
    ].filter(Boolean);
    const junctions = new Set(spans.flatMap(endpoints).filter(node => this.incident.get(node).length > 2));
    return this.trains.find(other => other !== train && this.spans(other).some(span =>
      spans.some(current => current.edge === span.edge && current.start < span.end && span.start < current.end)
      || endpoints(span).some(node => junctions.has(node))));
  }

  traffic(except = null) {
    const occupied = new Map();
    const reserved = new Map();
    for (const train of this.trains) {
      if (train === except) continue;
      for (const { edge } of this.spans(train)) occupied.set(edge.block, train.id);
      for (const block of train.reservation?.blocks ?? []) reserved.set(block, train.id);
    }
    return { occupied, reserved };
  }

  gateKey(path, index) {
    return path.nodes[index] + ">" + path.nodes[index + 1];
  }

  wrongDirection(path, index) {
    const slot = this.gates.get(this.gateKey(path, index));
    return slot && !this.signals[this.gateKey(path, index)] && this.signals[slot.node + ">" + path.nodes[index - 1]];
  }

  lookahead(path, index, type) {
    const blocks = new Set([path.edges[index].block]);
    let through = index;
    for (let i = index + 1; type === "chain" && i < path.edges.length; i++) {
      if (this.wrongDirection(path, i)) break;
      const next = this.signals[this.gateKey(path, i)];
      blocks.add(path.edges[i].block);
      through = i;
      if (next === "regular") break;
    }
    return { blocks, through };
  }

  inspect(train) {
    if (train.parked) return { code: "park", text: "На стоянке · занимает блок" };
    if (train.pos >= train.path.length) return { code: "done", text: "Прибыл · состав остаётся на пути" };
    if (this.frames < train.delay) return { code: "wait", text: "Ждёт отправления · шаг " + train.delay };
    const { path } = train;
    for (let i = 1; i < path.edges.length; i++) {
      if (path.distances[i] < train.pos - .01 || !this.wrongDirection(path, i)) continue;
      const slot = this.gates.get(this.gateKey(path, i));
      return { code: "no-path", text: "Нет пути · встречный сигнал у точки «" + slot.name + "»", gate: this.gateKey(path, i) };
    }
    const limit = Math.min(path.length, train.pos + 18);
    for (let i = 1; i < path.edges.length; i++) {
      const distance = path.distances[i];
      if (distance < train.pos - .01 || distance >= limit) continue;
      const key = this.gateKey(path, i);
      const type = this.signals[key];
      if (!type || (train.reservation && i <= train.reservation.through)) continue;
      const { occupied, reserved } = this.traffic(train);
      const demand = this.lookahead(path, i, type);
      for (const block of demand.blocks) {
        const blocker = occupied.get(block) ?? reserved.get(block);
        if (blocker === undefined) continue;
        const reason = occupied.has(block) ? "занят" : "зарезервирован";
        const detail = block !== path.edges[i].block ? "выходной блок" : "следующий блок";
        return { code: "wait", text: "Стоп у " + this.gates.get(key).name + " · " + detail + " Б" + block + " " + reason + " поездом №" + blocker, gate: key, stop: distance };
      }
      return { code: "reserve", text: "Резервирует блоки " + [...demand.blocks].map(block => "Б" + block).join(", "), gate: key, stop: distance, demand };
    }
    return { code: "move", text: "Движется", to: limit };
  }

  refresh() {
    for (const train of this.trains) train.status = this.inspect(train);
  }

  step() {
    if (this.crash) return;
    this.frames++;
    for (const train of this.trains) {
      const status = this.inspect(train);
      const next = status.to ?? status.stop ?? train.pos;
      const hit = next > train.pos && this.conflict(train, next);
      if (hit) {
        train.status = hit.status = { code: "crash", text: "Столкновение · поезда №" + train.id + " и №" + hit.id };
        this.crash = true;
        return;
      }
      train.pos = next;
      if (status.demand) train.reservation = status.demand;
      if (train.reservation && train.pos > train.path.distances[train.reservation.through] + .1) train.reservation = null;
    }
    this.refresh();
  }

  lamp(key, traffic) {
    const type = this.signals[key];
    if (!type) return "empty";
    const [node, toward] = key.split(">");
    const edge = this.incident.get(node).find(item => item.from === toward || item.to === toward);
    const blocked = block => traffic.occupied.has(block) || traffic.reserved.has(block);
    if (traffic.occupied.has(edge.block)) return "red";
    if (traffic.reserved.has(edge.block)) return "yellow";
    if (type === "regular") return "green";
    const choices = this.routes.flatMap(path => path.nodes.flatMap((at, i) =>
      at === node && i > 0 && path.nodes[i + 1] === toward ? [{ path, i }] : []));
    const possible = choices.filter(({ path, i }) => !path.nodes.slice(i + 1, -1).some((_, offset) => this.wrongDirection(path, i + 1 + offset)));
    const free = possible.filter(({ path, i }) => ![...this.lookahead(path, i, type).blocks].some(blocked));
    if (!choices.length) return "green";
    return free.length === 0 ? "red" : free.length < possible.length ? "blue" : "green";
  }
}
