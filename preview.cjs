const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const assets = new Map([
  ["/", ["index.html", "text/html"]],
  ["/index.html", ["index.html", "text/html"]],
  ["/style.css", ["style.css", "text/css"]],
  ["/planner.js", ["planner.js", "text/javascript"]],
  ["/district-plan.js", ["district-plan.js", "text/javascript"]],
  ["/fleet-plan.js", ["fleet-plan.js", "text/javascript"]],
  ["/item-data.js", ["item-data.js", "text/javascript"]],
  ["/item-routes.js", ["item-routes.js", "text/javascript"]],
  ["/item-catalog.js", ["item-catalog.js", "text/javascript"]],
  ["/catalog-license.txt", ["catalog-license.txt", "text/plain"]],
  ["/rail-plan.js", ["rail-plan.js", "text/javascript"]],
  ["/space-plan.js", ["space-plan.js", "text/javascript"]],
  ["/metallurgy", ["metallurgy.html", "text/html"]],
  ["/metallurgy.html", ["metallurgy.html", "text/html"]],
  ["/metallurgy.css", ["metallurgy.css", "text/css"]],
  ["/metallurgy-plan.js", ["metallurgy-plan.js", "text/javascript"]],
  ["/metallurgy.js", ["metallurgy.js", "text/javascript"]],
  ["/metallurgy-yard.js", ["metallurgy-yard.js", "text/javascript"]],
  ["/districts", ["districts.html", "text/html"]],
  ["/districts.html", ["districts.html", "text/html"]],
  ["/districts.css", ["districts.css", "text/css"]],
  ["/districts.js", ["districts.js", "text/javascript"]],
  ["/rail-lab", ["rail-lab.html", "text/html"]],
  ["/rail-lab.html", ["rail-lab.html", "text/html"]],
  ["/build.html", ["build.html", "text/html"]],
  ["/build.js", ["build.js", "text/javascript"]],
  ["/build-plan.js", ["build-plan.js", "text/javascript"]],
  ["/build.css", ["build.css", "text/css"]],
  ["/build-yard", ["build-yard.html", "text/html"]],
  ["/build-yard.html", ["build-yard.html", "text/html"]],
  ["/build-yard.js", ["build-yard.js", "text/javascript"]],
  ["/build-yard.css", ["build-yard.css", "text/css"]],
  ["/rail-lab.css", ["rail-lab.css", "text/css"]],
  ["/rail-lab-plan.js", ["rail-lab-plan.js", "text/javascript"]],
  ["/rail-lab-model.js", ["rail-lab-model.js", "text/javascript"]],
  ["/rail-lab.js", ["rail-lab.js", "text/javascript"]]
]);
const port = 8765;
const address = "127.0.0.1";

const server = http.createServer(async (request, response) => {
  const asset = assets.get(request.url);
  if (!asset) {
    response.writeHead(404).end();
    return;
  }
  const [filename, type] = asset;
  try {
    const body = await fs.readFile(path.join(__dirname, filename));
    response.writeHead(200, {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "no-store"
    }).end(body);
  } catch {
    response.writeHead(500).end();
  }
});

server.listen(port, address, async () => {
  const url = "http://" + address + ":" + port;
  try {
    const files = await Promise.all([...assets.keys()].map(route => fetch(url + route)));
    if (files.some(result => !result.ok)) throw new Error("Не удалось загрузить файлы карты.");
    console.log(url);
  } catch (error) {
    console.error(error);
    server.close();
    process.exitCode = 1;
  }
});
