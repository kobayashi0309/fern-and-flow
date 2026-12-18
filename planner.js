// The layout planner canvas: a front-view tank outline where the visitor
// drags catalog items into a draft layout. The draft itself lives on
// App.page (script.js), shared with the assistant's layout actions: either
// side can change it, and this module re-renders whenever it changes.
//
// The canvas is generic — items, zones and styles all come from the page's
// data — so the same planner serves another trade's catalog unchanged.
import { App } from "./script.js";

const VIEW_W = 100;
const VIEW_H = 62;
const SUBSTRATE_Y = 0.78 * VIEW_H;
const STORAGE_KEY = "fern-and-flow-layout";

const plannerRoot = document.querySelector("#planner");
if (plannerRoot && App.page) {
  const svg = document.querySelector("#planner-canvas");
  const palette = document.querySelector("#planner-palette");
  const status = document.querySelector("#planner-status");
  const reasonsBox = document.querySelector("#planner-reasons");
  let selected = -1;
  let drag = null;

  const colorFor = (id) => {
    if (id.includes("stone")) return "#8d99a6";
    if (id.includes("wood")) return "#9a6b4f";
    if (id.includes("substrate")) return "#c9a86a";
    return "#4c9a6c";
  };
  const labelFor = (id) => {
    const item = App.CATALOG.find((entry) => entry.id === id);
    return item ? item.name.replace(/ \(.*\)$/, "") : id;
  };

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(App.page.layoutState().placements));
    } catch (_) { /* storage may be unavailable; the draft still lives in the page */ }
  }

  function render() {
    const { placements } = App.page.layoutState();
    svg.innerHTML = "";
    const ns = "http://www.w3.org/2000/svg";
    const water = document.createElementNS(ns, "rect");
    water.setAttribute("x", 1); water.setAttribute("y", 1);
    water.setAttribute("width", VIEW_W - 2); water.setAttribute("height", VIEW_H - 2);
    water.setAttribute("class", "tank-water");
    svg.append(water);
    const substrate = document.createElementNS(ns, "path");
    substrate.setAttribute("d", `M 1 ${SUBSTRATE_Y + 3} L ${VIEW_W - 1} ${SUBSTRATE_Y - 2} L ${VIEW_W - 1} ${VIEW_H - 1} L 1 ${VIEW_H - 1} Z`);
    substrate.setAttribute("class", "tank-substrate");
    svg.append(substrate);
    // Composition guides: rule-of-thirds lines.
    for (const f of [1 / 3, 2 / 3]) {
      for (const vertical of [true, false]) {
        const line = document.createElementNS(ns, "line");
        if (vertical) {
          line.setAttribute("x1", f * VIEW_W); line.setAttribute("x2", f * VIEW_W);
          line.setAttribute("y1", 1); line.setAttribute("y2", VIEW_H - 1);
        } else {
          line.setAttribute("y1", f * VIEW_H); line.setAttribute("y2", f * VIEW_H);
          line.setAttribute("x1", 1); line.setAttribute("x2", VIEW_W - 1);
        }
        line.setAttribute("class", "tank-guide");
        svg.append(line);
      }
    }
    const sorted = placements.map((p, i) => ({ ...p, index: i })).sort((a, b) => a.layer - b.layer);
    for (const p of sorted) {
      const g = document.createElementNS(ns, "g");
      g.setAttribute("transform", `translate(${p.x * VIEW_W} ${p.y * VIEW_H})`);
      g.setAttribute("class", "piece" + (p.index === selected ? " selected" : ""));
      g.dataset.index = String(p.index);
      const w = 15 * p.scale;
      const h = 9 * p.scale;
      const shape = document.createElementNS(ns, "rect");
      shape.setAttribute("x", -w / 2); shape.setAttribute("y", -h / 2);
      shape.setAttribute("width", w); shape.setAttribute("height", h);
      shape.setAttribute("rx", 2.5);
      shape.setAttribute("fill", colorFor(p.id));
      const text = document.createElementNS(ns, "text");
      text.setAttribute("y", 1.4);
      text.setAttribute("class", "piece-label");
      text.textContent = labelFor(p.id);
      g.append(shape, text);
      svg.append(g);
    }
    status.textContent = placements.length === 0
      ? "The draft is empty. Pick an item below to place it, or ask the assistant to propose a layout."
      : `${placements.length} item${placements.length === 1 ? "" : "s"} in the draft. Drag to move; select an item to resize or remove it.`;
    document.querySelector("#planner-remove").disabled = selected < 0;
    document.querySelector("#planner-scale").disabled = selected < 0;
  }

  function commit(placements) {
    const result = App.page.setLayout(placements);
    if (!result.ok) status.textContent = result.reason;
  }

  function toView(event) {
    const rect = svg.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  svg.addEventListener("pointerdown", (event) => {
    const g = event.target.closest(".piece");
    if (!g) { selected = -1; render(); return; }
    selected = Number(g.dataset.index);
    const { placements } = App.page.layoutState();
    const p = placements[selected];
    const at = toView(event);
    drag = { dx: p.x * VIEW_W - at.x, dy: p.y * VIEW_H - at.y };
    svg.setPointerCapture(event.pointerId);
    render();
  });
  svg.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const at = toView(event);
    const { placements } = App.page.layoutState();
    const p = placements[selected];
    p.x = Math.min(0.98, Math.max(0.02, (at.x + drag.dx) / VIEW_W));
    p.y = Math.min(0.98, Math.max(0.02, (at.y + drag.dy) / VIEW_H));
    // Move visually without committing on every pointer move.
    App.page.layout[selected] = p;
    render();
  });
  svg.addEventListener("pointerup", () => {
    if (!drag) return;
    drag = null;
    commit(App.page.layoutState().placements);
  });

  for (const item of App.CATALOG) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.name;
    button.addEventListener("click", () => {
      const { placements } = App.page.layoutState();
      placements.push({ id: item.id, x: 0.25 + 0.5 * Math.random(), y: 0.55, scale: 1, layer: 1 });
      selected = placements.length - 1;
      commit(placements);
    });
    palette.append(button);
  }

  document.querySelector("#planner-remove").addEventListener("click", () => {
    if (selected < 0) return;
    const { placements } = App.page.layoutState();
    placements.splice(selected, 1);
    selected = -1;
    commit(placements);
  });
  document.querySelector("#planner-scale").addEventListener("input", (event) => {
    if (selected < 0) return;
    const { placements } = App.page.layoutState();
    placements[selected].scale = Number(event.target.value);
    commit(placements);
  });
  document.querySelector("#planner-clear").addEventListener("click", () => {
    selected = -1;
    commit([]);
  });
  document.querySelector("#planner-propose").addEventListener("click", () => {
    const style = document.querySelector("#planner-style").value;
    const proposal = App.page.suggestLayout(style);
    reasonsBox.innerHTML = "";
    if (!proposal.ok) {
      status.textContent = proposal.reason;
      return;
    }
    const heading = document.createElement("p");
    heading.textContent = `${proposal.label}: ${proposal.rule}`;
    reasonsBox.append(heading);
    const list = document.createElement("ul");
    for (const entry of proposal.reasons) {
      const li = document.createElement("li");
      li.textContent = `${labelFor(entry.id)} — ${entry.reason}`;
      list.append(li);
    }
    reasonsBox.append(list);
    const apply = document.createElement("button");
    apply.type = "button";
    apply.textContent = "Put this proposal on the canvas";
    apply.addEventListener("click", () => commit(proposal.placements));
    reasonsBox.append(apply);
    status.textContent = "Proposal ready below — it is not on the canvas until you apply it.";
  });
  document.querySelector("#planner-cart").addEventListener("click", () => {
    const { placements } = App.page.layoutState();
    const counts = new Map();
    for (const p of placements) counts.set(p.id, (counts.get(p.id) || 0) + 1);
    if (counts.size === 0) { status.textContent = "The draft is empty."; return; }
    const items = [...counts.entries()].map(([id, quantity]) => ({ id, quantity }));
    const check = App.page.setQuantities(items.map(({ id, quantity }) => ({ id, quantity: (App.page.cartState().items.find((l) => l.id === id)?.quantity || 0) + quantity })));
    status.textContent = check.ok ? "Added the layout's items to your cart below." : check.reason;
  });

  document.addEventListener("layout-changed", () => { save(); render(); });

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(saved) && saved.length > 0 && App.page.layoutState().placements.length === 0) {
      App.page.setLayout(saved);
    }
  } catch (_) { /* a corrupt saved draft is simply ignored */ }
  render();
}
