"use strict";

const itemCatalog = (() => {
  const items = new Map(factorioCatalog.items.map(item => [item.id, item]));
  const producedBy = new Map();
  const usedBy = new Map();
  const planItems = new Set();
  const byItemRoute = new Map();
  const byItemLine = new Map();
  for (const recipe of factorioCatalog.recipes) {
    for (const [ingredient] of recipe.inputs) {
      if (!usedBy.has(ingredient)) usedBy.set(ingredient, []);
      usedBy.get(ingredient).push(recipe);
    }
    for (const [product] of recipe.outputs) {
      if (!producedBy.has(product)) producedBy.set(product, []);
      producedBy.get(product).push(recipe);
    }
  }
  for (const district of Object.values(itemDistricts)) {
    for (const id of [...(district.makes || []), ...(district.uses || [])]) planItems.add(id);
  }
  for (const flow of factoryFlows) {
    const [from, to] = flow;
    for (const id of itemsByDistrictLink[from + ":" + to] || []) {
      if (!byItemRoute.has(id)) byItemRoute.set(id, []);
      byItemRoute.get(id).push(flow);
      planItems.add(id);
    }
  }
  for (const service of fleetPlan) {
    const id = fleetCargoItems[service.id];
    if (!id) continue;
    if (!byItemLine.has(id)) byItemLine.set(id, []);
    byItemLine.get(id).push(service);
    planItems.add(id);
  }

  function icon(id) {
    const item = items.get(id);
    const badge = document.createElement("span");
    badge.className = "item-icon";
    badge.setAttribute("aria-hidden", "true");
    const fallback = document.createElement("span");
    fallback.textContent = item?.fluid ? "◈" : "◆";
    badge.append(fallback);
    if (item?.icon) {
      const picture = document.createElement("img");
      picture.alt = "";
      picture.referrerPolicy = "no-referrer";
      picture.decoding = "async";
      picture.loading = "lazy";
      picture.addEventListener("load", () => badge.classList.add("loaded"), { once: true });
      picture.addEventListener("error", () => picture.remove(), { once: true });
      picture.src = item.icon;
      badge.append(picture);
    }
    return badge;
  }

  return {
    items, producedBy, usedBy, planItems, icon,
    name: id => items.get(id)?.name || factorioCatalog.other[id] || id,
    routes: id => byItemRoute.get(id) || [],
    lines: id => byItemLine.get(id) || []
  };
})();

(() => {
  const $ = id => document.getElementById(id);
  const pageSize = 16;
  const sort = new Intl.Collator("ru", { numeric: true });
  const number = new Intl.NumberFormat("ru", { maximumFractionDigits: 4 });
  const normalize = value => value.toLocaleLowerCase("ru").replaceAll("ё", "е").replace(/[-_]/g, " ").trim();
  const items = [...itemCatalog.items.values()].map(item => ({ ...item, query: normalize([
    item.id, item.name, item.en, ...(catalogAliases[item.id] || [])
  ].join(" ")) }));
  items.sort((a, b) => sort.compare(a.name, b.name));
  let page = 0;
  let activeId = "iron-plate";

  function chooseItem(id) {
    activeId = id;
    const item = itemCatalog.items.get(id);
    if (!item.base && $("catalog-edition").value === "base") $("catalog-edition").value = "space";
    window.dispatchEvent(new CustomEvent("planner:item-selected", { detail: id }));
  }

  function renderSearch() {
    const query = normalize($("catalog-search").value);
    const words = query.split(/\s+/).filter(Boolean);
    const edition = $("catalog-edition").value;
    const group = $("catalog-group").value;
    const onlyMap = $("catalog-on-map").checked;
    const filtered = items.filter(item => (edition === "space" || item.base) && (!group || item.group === group) &&
      (!onlyMap || itemCatalog.planItems.has(item.id)) && words.every(word => item.query.includes(word)));
    if (query) {
      const relevance = item => normalize(item.name) === query || normalize(item.id) === query ? 0
        : normalize(item.name).startsWith(query) ? 1 : (catalogAliases[item.id] || []).some(alias => normalize(alias) === query) ? 2 : 3;
      filtered.sort((a, b) => relevance(a) - relevance(b));
    } else {
      filtered.sort((a, b) => Number(itemCatalog.planItems.has(b.id)) - Number(itemCatalog.planItems.has(a.id)));
    }
    const pages = Math.ceil(filtered.length / pageSize);
    page = Math.max(0, Math.min(page, pages - 1));
    const results = document.createDocumentFragment();
    for (const item of filtered.slice(page * pageSize, (page + 1) * pageSize)) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "catalog-option";
      button.append(itemCatalog.icon(item.id), item.name);
      button.setAttribute("aria-pressed", String(item.id === activeId));
      button.addEventListener("click", () => {
        chooseItem(item.id);
        $("catalog-results").querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
      });
      results.append(button);
    }
    $("catalog-results").replaceChildren(results);
    $("catalog-count").textContent = filtered.length ? number.format(filtered.length) + " найдено · " + (page + 1) + " / " + pages
      : "Предметы не найдены";
    $("catalog-prev").disabled = page === 0;
    $("catalog-next").disabled = page >= pages - 1;
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function districtButton(id, suffix = "") {
    const button = element("button", null, "connection");
    button.type = "button";
    button.append(itemCatalog.icon(itemDistricts[id]?.icon), factoryPlan[id].title + suffix);
    button.addEventListener("click", () => window.dispatchEvent(new CustomEvent("planner:item-district", { detail: id })));
    return button;
  }

  function recipeTerms(entries) {
    const group = element("span", null, "recipe-terms");
    for (const [id, quantity] of entries) {
      const item = itemCatalog.items.get(id);
      const term = element(item ? "button" : "span", null, "recipe-term");
      if (item) {
        term.type = "button";
        term.append(itemCatalog.icon(id));
        term.addEventListener("click", () => {
          chooseItem(id);
          $("item-title").focus({ preventScroll: true });
        });
      }
      term.append(itemCatalog.name(id) + " × " + number.format(quantity));
      group.append(term);
    }
    return group;
  }

  function recipeCard(recipe) {
    const card = element("article", null, "recipe-card");
    card.append(element("h4", recipe.name));
    const machineNames = [...new Set(recipe.machines.map(itemCatalog.name))];
    const method = recipe.kind === "mining" ? "Добыча" : recipe.kind === "recycling" ? "Переработка" : "";
    const metadata = [method, machineNames.join(", "), recipe.locations.join(", "),
      recipe.seconds > 0 ? number.format(recipe.seconds) + " с" : ""].filter(Boolean).join(" · ");
    if (metadata) card.append(element("p", metadata, "recipe-meta"));
    const formula = element("div", null, "recipe-formula");
    if (recipe.inputs.length) formula.append(recipeTerms(recipe.inputs), element("span", "→", "recipe-arrow"));
    formula.append(recipeTerms(recipe.outputs));
    card.append(formula);
    return card;
  }

  function fillRecipes(target, recipes, limit, emptyText, title) {
    const edition = $("catalog-edition").value;
    const matching = recipes.filter(recipe => recipe.edition === "both" || recipe.edition === edition);
    const standard = matching.filter(recipe => recipe.kind !== "recycling");
    standard.sort((a, b) => Number(b.id === activeId) - Number(a.id === activeId) || sort.compare(a.name, b.name));
    const extra = standard.slice(limit);
    const recycled = matching.filter(recipe => recipe.kind === "recycling");
    const elements = standard.slice(0, limit).map(recipeCard);
    if (!matching.length) elements.push(element("p", emptyText, "catalog-empty"));
    for (const [label, rows] of [[title, extra], ["Переработка в утилизаторе", recycled]]) {
      if (!rows.length) continue;
      const details = element("details", null, "recipe-more");
      details.append(element("summary", label + " · " + rows.length));
      details.addEventListener("toggle", () => {
        if (details.open && details.children.length === 1) details.append(...rows.map(recipeCard));
      });
      elements.push(details);
    }
    $(target).replaceChildren(...elements);
  }

  function renderItem() {
    const item = itemCatalog.items.get(activeId);
    const edition = $("catalog-edition").value;
    $("item-large-icon").replaceChildren(itemCatalog.icon(item.id));
    $("item-kind").textContent = factorioCatalog.groups[item.group] || "Предмет";
    $("item-title").textContent = item.name;
    $("item-meta").textContent = item.en + " · " + (edition === "space" ? "Space Age " + factorioCatalog.versions.space : "Factorio " + factorioCatalog.versions.base) +
      (item.fluid ? " · жидкость" : item.stack ? " · стопка " + number.format(item.stack) : "");
    $("item-wiki").href = item.wiki;
    const routes = itemCatalog.routes(activeId);
    for (const [target, field, empty] of [
      ["item-produces", "makes", "На этой схеме место производства не задано."],
      ["item-needs", "uses", "На этой схеме потребитель не задан."]
    ]) {
      const districts = Object.entries(itemDistricts).filter(([, district]) => district[field]?.includes(activeId));
      $(target).replaceChildren(...(districts.length ? districts.map(([id]) => districtButton(id)) : [element("p", empty, "catalog-empty")]));
    }
    const links = routes.map(([source, destination, , , mode]) => {
      const line = itemCatalog.lines(activeId).find(service => service.from === source && service.to === destination);
      const modeLabel = mode === "drone" ? "Дроны" : mode === "local" ? "Ленты" : line ? "Л" + line.id : "Железная дорога";
      const node = element("li");
      node.append(element("strong", modeLabel), " " + factoryPlan[source].title + " → " + factoryPlan[destination].title);
      return node;
    });
    const list = element("ul", null, "item-transport-list");
    list.append(...links);
    $("item-transports").replaceChildren(links.length ? list : element("p",
      "На карте отдельный маршрут для этого предмета не запланирован.", "catalog-empty"));
    fillRecipes("item-recipes", itemCatalog.producedBy.get(activeId) || [], 4,
      item.access || "Рецепта получения в выбранной версии нет в каталоге.", "Другие способы получения");
    fillRecipes("item-uses", itemCatalog.usedBy.get(activeId) || [], 5,
      "В каталоге выбранной версии нет рецептов с этим ингредиентом.", "Ещё рецепты");
  }

  for (const [id, name] of [["", "Все категории"], ...Object.entries(factorioCatalog.groups)]) $("catalog-group").add(new Option(name, id));
  $("catalog-search").addEventListener("input", () => { page = 0; renderSearch(); });
  $("catalog-group").addEventListener("change", () => { page = 0; renderSearch(); });
  $("catalog-on-map").addEventListener("change", () => { page = 0; renderSearch(); });
  $("catalog-edition").addEventListener("change", () => {
    page = 0;
    if ($("catalog-edition").value === "base" && !itemCatalog.items.get(activeId).base) chooseItem("iron-plate");
    else { renderSearch(); renderItem(); }
  });
  $("catalog-prev").addEventListener("click", () => { page -= 1; renderSearch(); });
  $("catalog-next").addEventListener("click", () => { page += 1; renderSearch(); });
  $("catalog-search").addEventListener("keydown", event => {
    if (event.key === "Enter") $("catalog-results").querySelector("button")?.click();
  });
  $("jump-item").addEventListener("click", () => {
    $("item-inspector").scrollIntoView({ block: "start" });
    $("item-title").focus({ preventScroll: true });
  });
  window.addEventListener("planner:catalog-state", event => {
    const { visible, item } = event.detail;
    $("catalog-picker").hidden = !visible;
    $("item-inspector").hidden = !visible;
    if (!visible) return;
    activeId = item;
    renderSearch();
    renderItem();
  });
})();
