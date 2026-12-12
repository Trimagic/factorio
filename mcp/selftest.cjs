#!/usr/bin/env node
"use strict";

// Проверка MCP-сервера через настоящий stdio-обмен: node mcp/selftest.cjs

const { spawn } = require("node:child_process");
const path = require("node:path");

const child = spawn(process.execPath, [path.join(__dirname, "server.cjs")], { stdio: ["pipe", "pipe", "inherit"] });
const pending = new Map();
let buffer = "", nextId = 1;
child.stdout.setEncoding("utf8");
child.stdout.on("data", chunk => {
  buffer += chunk;
  let nl;
  while ((nl = buffer.indexOf("\n")) >= 0) {
    const msg = JSON.parse(buffer.slice(0, nl));
    buffer = buffer.slice(nl + 1);
    pending.get(msg.id)?.(msg);
  }
});
const rpc = (method, params) => new Promise(resolve => {
  const id = nextId++;
  pending.set(id, resolve);
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
});
const call = async (name, args = {}) => {
  const r = await rpc("tools/call", { name, arguments: args });
  if (r.error || r.result.isError) throw new Error(name + ": " + (r.error?.message || r.result.content[0].text));
  const text = r.result.content[0].text;
  try { return JSON.parse(text); } catch { return text; }
};

(async () => {
  let failed = 0;
  const check = (label, ok) => { console.log((ok ? "ok   " : "FAIL ") + label); if (!ok) failed++; };
  const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "selftest", version: "1" } });
  check("initialize", init.result?.serverInfo?.name === "factorio-planner");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  const list = await rpc("tools/list", {});
  check("tools/list: " + list.result.tools.length + " инструментов", list.result.tools.length >= 15);
  check("project_overview", (await call("project_overview")).counts.districts === 21);
  check("get_district «Плавка» → metal", (await call("get_district", { district: "Плавка" })).id === "metal");
  check("get_train_line Л01 → 5 поездов", (await call("get_train_line", { line: "Л01" })).trains === 5);
  check("calc_trains", (await call("calc_trains", { rate_per_min: 1000, round_trip_min: 6, batch: 4000 })).trains === 2);
  check("find_item «зелёная наука»", (await call("find_item", { query: "зелёная наука" }))[0]?.id === "logistic-science-pack");
  check("get_item steel-plate", (await call("get_item", { item: "сталь" })).id === "steel-plate");
  const prod = await call("calc_production", { item: "chemical-science-pack", rate_per_min: 30 });
  check("calc_production синяя наука: " + prod.steps.length + " шагов", prod.steps.length > 5);
  check("furnace_calc 750 железа → 20 печей", (await call("furnace_calc", { item: "iron-plate", rate_per_min: 750 })).furnaces === 20);
  check("power_summary", (await call("power_summary")).production_mw > 0);
  check("get_rail_lab", (await call("get_rail_lab")).length === 4);
  check("get_space_plan fulgora", (await call("get_space_plan", { planet: "Фульгора" })).id === "fulgora");
  check("search_project", (await call("search_project", { query: "fleetCount" })).total > 0);
  check("read_kb", String(await call("read_kb")).includes("Карта знаний"));
  check("validate_data без ошибок", (await call("validate_data")).ok);
  const res = await rpc("resources/list", {});
  check("resources/list: " + res.result.resources.length + " статей", res.result.resources.length >= 10);
  const prompts = await rpc("prompts/get", { name: "ask_planner", arguments: { question: "тест" } });
  check("prompts/get", prompts.result.messages.length === 1);
  const bad = await rpc("tools/call", { name: "get_district", arguments: { district: "несуществующий" } });
  check("ошибка инструмента → isError", bad.result.isError === true);
  child.stdin.end();
  console.log(failed ? failed + " проверок упало" : "Все проверки прошли");
  process.exitCode = failed ? 1 : 0;
})().catch(e => { console.error(e); child.kill(); process.exitCode = 1; });
