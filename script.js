// Fern & Flow Aquascaping's page: the catalog, the cart, the checkout form and the
// demo order. The page's own buttons and form, and the assistant (site-actions.js and
// site.js), call the same methods on App.page, so both follow one set of rules.
//
// The specialist layer is data-driven: the knowledge pool and layout styles live in
// knowledge-data.js (this shop's trade data), and the engine that reads them lives in
// specialist.js (trade-agnostic). Swapping the data turns the same engine into another
// trade's specialist.
import { CLAIMS, LAYOUT_STYLES, SETUP } from "./knowledge-data.js";
import { careGuide, checkCompatibility, suggestLayout } from "./specialist.js";

/**
 * Runs the Fern & Flow page and keeps its state in page memory.
 *
 * One instance, App.page, exists per page. Its operations check their whole input
 * first, refuse by returning {ok: false, reason, field} and change nothing then. Focus
 * moves and form resets stay in the page's own handlers, so the assistant never moves
 * focus or erases what the visitor typed.
 */
export class App {
  /**
   * The catalog. Prices are integer cents. This is the data the assistant reads.
   */
  static CATALOG = [
    {
      id: "anubias-nana-petite",
      name: "Anubias Nana Petite",
      price: 850,
      details: "Epiphyte plant with thick, dark green leaves on a short rhizome. Tie or glue it to wood or stone; burying the rhizome makes it rot.",
      labels: "Low light · No CO2 needed · Easy",
      placement: "Foreground to midground, on hardscape",
    },
    {
      id: "java-fern",
      name: "Java Fern",
      price: 700,
      details: "Hardy fern with long, textured leaves. Grows from a rhizome tied to hardscape and tolerates dim tanks and a wide range of water conditions.",
      labels: "Low light · No CO2 needed · Easy",
      placement: "Midground, on hardscape",
    },
    {
      id: "bucephalandra-wavy-green",
      name: "Bucephalandra 'Wavy Green'",
      price: 1200,
      details: "Slow-growing epiphyte with wavy, deep green leaves. Colors deepen under moderate light; growth stays slow even in good conditions.",
      labels: "Low to medium light · No CO2 needed · Easy",
      placement: "Foreground to midground, on hardscape",
    },
    {
      id: "amazon-sword",
      name: "Amazon Sword",
      price: 950,
      details: "Large rosette plant with broad leaves. A heavy root feeder that does best in a nutrient-rich substrate with room to spread.",
      labels: "Medium light · CO2 optional · Easy",
      placement: "Background",
    },
    {
      id: "rotala-rotundifolia",
      name: "Rotala Rotundifolia",
      price: 550,
      details: "Fast-growing stem plant, sold as a bunch of 5 stems. Turns pink toward the light under stronger lighting; trim and replant the tops.",
      labels: "Medium light · CO2 optional · Easy",
      placement: "Background",
    },
    {
      id: "dwarf-hairgrass",
      name: "Dwarf Hairgrass",
      price: 650,
      details: "Fine, grass-like plant sold as one tissue-culture cup. Spreads by runners into a carpet, and spreads much faster with CO2 injection.",
      labels: "High light · CO2 recommended · Moderate",
      placement: "Foreground carpet",
    },
    {
      id: "monte-carlo",
      name: "Monte Carlo",
      price: 750,
      details: "Small-leaved carpeting plant sold as one tissue-culture cup. Easier than dwarf baby tears; creeps over substrate and low stones.",
      labels: "Medium to high light · CO2 recommended · Moderate",
      placement: "Foreground carpet",
    },
    {
      id: "seiryu-stone",
      name: "Seiryu Stone (1 kg)",
      price: 1400,
      details: "Blue-grey limestone with white veins, sold by weight in mixed pieces. Raises pH and KH slightly, so it suits hard-water tanks better than soft-water shrimp tanks.",
      labels: "Hardscape · Raises pH slightly",
      placement: "Feature stone and iwagumi layouts",
    },
    {
      id: "spider-wood",
      name: "Spider Wood (medium piece)",
      price: 1800,
      details: "Branchy driftwood, roughly 20-30 cm. May float until waterlogged, and can leach tannins that tint the water tea-brown for a few weeks.",
      labels: "Hardscape · May float at first",
      placement: "Centerpiece wood",
    },
    {
      id: "aquasoil-substrate",
      name: "Aquasoil Substrate (3 L bag)",
      price: 2400,
      details: "Nutrient-rich baked soil granules for planted tanks. Lowers pH slightly and releases ammonia for the first weeks, so cycle the tank before adding livestock.",
      labels: "Substrate · Lowers pH slightly",
      placement: "Base layer, 3-5 cm deep",
    },
  ];

  /**
   * Facts that only the page's HTML holds, by topic, with the id of the element that
   * holds each one.
   */
  static FACTS = {
    demo: "demo-note",
    catalogAndShipping: "catalog-note",
    plantCare: "care-note",
    delivery: "delivery-option",
    orderTimes: "order-time-note",
    addressAndPhone: "visit-note",
    openingHours: "opening-hours",
    agenticWeb: "web-note",
  };

  /**
   * An order time today, as the page's time field gives it: HH:MM on a 24-hour clock.
   */
  static TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

  /**
   * The page object that the page, site-actions.js and site.js share. Set once below.
   */
  static page = null;

  /**
   * A fixed clock for tests, as a date-time string such as "2026-11-13T18:30:00", or
   * null for the real clock.
   */
  static fixedNow = null;

  /**
   * Find the page's elements and start with an empty cart.
   */
  constructor() {
    // Cart: catalog id -> quantity, in the order the items were first added.
    this.cart = new Map();
    // Goes up on every cart change, so an order never uses a cart the visitor did not see.
    this.version = 0;
    this.latestOrder = null;
    // The layout planner's draft: placements of catalog items on the tank's
    // front view, as {id, x, y, scale, layer} with x/y fractions of the view.
    // The planner UI (planner.js) and the assistant share this one draft.
    this.layout = [];
    this.layoutVersion = 0;
    this.form = document.querySelector("#checkout-form");
    this.nameField = document.querySelector("#customer-name");
    this.fulfillment = document.querySelector("#fulfillment");
    this.address = document.querySelector("#address");
    this.timeField = document.querySelector("#order-time");
    this.cartList = document.querySelector("#cart-items");
    this.confirmation = document.querySelector("#confirmation");
  }

  /**
   * Return the current time, or the fixed test clock when one is set.
   *
   * :return: The current date and time.
   */
  static now() {
    return App.fixedNow === null ? new Date() : new Date(App.fixedNow);
  }

  /**
   * Format integer cents as the page shows them, such as "$8.50".
   *
   * :param cents: The amount in cents.
   * :return: The amount in US dollars.
   */
  static money(cents) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(cents / 100);
  }

  /**
   * Find a catalog item by id.
   *
   * :param id: The catalog id.
   * :return: The catalog item, or null when no item has that id.
   */
  static findItem(id) {
    for (const item of App.CATALOG) {
      if (item.id === id) {
        return item;
      }
    }
    return null;
  }

  /**
   * Build a refusal: nothing changed, and the reason says what to fix.
   *
   * :param reason: The message for the visitor.
   * :param field: The input the message is about.
   * :return: The refusal.
   */
  static refusal(reason, field) {
    return {
      ok: false,
      reason: reason,
      field: field,
    };
  }

  /**
   * Collapse the white space in page text, as a reader sees it.
   *
   * :param text: The text.
   * :return: The text on one line, trimmed.
   */
  static plain(text) {
    return String(text).replace(/\s+/g, " ").trim();
  }

  /**
   * Create an element with optional text and class. textContent keeps visitor input as data.
   *
   * :param tag: The tag name.
   * :param text: The text, or undefined for none.
   * :param className: The class, or undefined for none.
   * :return: The new element.
   */
  static element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) {
      node.textContent = text;
    }
    if (className) {
      node.className = className;
    }
    return node;
  }

  /**
   * Create a button with an accessible label.
   *
   * :param text: The visible text.
   * :param label: The aria-label.
   * :param handler: The click handler.
   * :return: The new button.
   */
  static button(text, label, handler) {
    const node = App.element("button", text);
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.addEventListener("click", handler);
    return node;
  }

  /**
   * Connect the form and render the catalog and the empty cart.
   */
  start() {
    this.form.addEventListener("input", this.clearMessage.bind(this));
    this.fulfillment.addEventListener("change", this.updateFulfillment.bind(this));
    this.form.addEventListener("submit", this.onSubmit.bind(this));
    this.renderCatalog();
    this.renderCart();
    this.updateFulfillment();
  }

  /**
   * List the catalog ids, for the assistant's action schemas.
   *
   * :return: The ids in catalog order.
   */
  catalogIds() {
    const ids = [];
    for (const item of App.CATALOG) {
      ids.push(item.id);
    }
    return ids;
  }

  /**
   * Render one article per catalog item, each with its own Add to cart button.
   */
  renderCatalog() {
    const list = document.querySelector("#catalog-items");
    for (const item of App.CATALOG) {
      const article = App.element("article", undefined, "catalog-item");
      const heading = App.element("div", undefined, "item-heading");
      heading.append(App.element("h3", item.name), App.element("strong", App.money(item.price)));
      const actions = App.element("div", undefined, "item-actions");
      actions.append(App.element("span", item.labels, "labels"),
        App.button("Add to cart", `Add ${item.name} to cart`, this.stepFromButton.bind(this, item.id, 1)));
      article.append(heading, App.element("p", item.details),
        App.element("p", `Placement: ${item.placement}.`, "demo-note"), actions);
      list.append(article);
    }
  }

  /**
   * Add up the cart.
   *
   * :return: The total in cents.
   */
  cartTotal() {
    let total = 0;
    for (const [id, quantity] of this.cart) {
      total += App.findItem(id).price * quantity;
    }
    return total;
  }

  /**
   * Read the page's data and state for the assistant: today's date and time, the
   * catalog, the page-only facts, the cart with its version and the latest demo
   * order in this tab.
   *
   * :return: The state as plain JSON, with copies rather than live objects.
   */
  getState() {
    return {
      today: App.today(),
      catalog: App.catalogState(),
      pageFacts: this.pageFacts(),
      cart: this.cartState(),
      layout: this.layoutState(),
      latestOrder: this.latestOrder === null ? null : JSON.parse(JSON.stringify(this.latestOrder)),
    };
  }

  /**
   * The knowledge pool the specialist engine reads: this shop's claims and
   * setup declaration, both from knowledge-data.js.
   */
  static POOL = { setup: SETUP, claims: CLAIMS };

  /**
   * One catalog item's care guide, grounded in the knowledge pool's claims.
   *
   * :param id: The catalog id.
   * :return: The care guide with its claims and evidence, or a refusal.
   */
  careGuide(id) {
    if (App.findItem(id) === null) {
      return App.refusal(`The catalog has no item with the id "${id}".`, "id");
    }
    const guide = careGuide(App.POOL, id);
    if (guide === null) {
      return App.refusal(`The shop has no care knowledge recorded for "${id}".`, "id");
    }
    return { ok: true, ...guide };
  }

  /**
   * Check items against a visitor's setup, and against each other.
   *
   * :param args: {ids, setup} — ids defaults to the cart's items; setup is
   *   any subset of {light, co2, temperatureC, ph, equipment}.
   * :return: The check result with claim-grounded issues, or a refusal.
   */
  checkCompatibility(args) {
    const ids = args.ids && args.ids.length > 0 ? args.ids : [...this.cart.keys()];
    if (ids.length === 0) {
      return App.refusal("Name at least one item, or add items to the cart first.", "ids");
    }
    for (const id of ids) {
      if (App.findItem(id) === null) {
        return App.refusal(`The catalog has no item with the id "${id}".`, "ids");
      }
    }
    const setup = args.setup || {};
    if (setup.light !== undefined && !SETUP.light.levels.includes(setup.light)) {
      return App.refusal(`Light must be one of: ${SETUP.light.levels.join(", ")}.`, "setup");
    }
    const result = checkCompatibility(App.POOL, [...new Set(ids)], setup);
    return { ok: true, ...result };
  }

  /**
   * The planner's current draft layout.
   *
   * :return: {version, placements} with copies rather than live objects.
   */
  layoutState() {
    return {
      version: this.layoutVersion,
      placements: JSON.parse(JSON.stringify(this.layout)),
    };
  }

  /**
   * Replace the planner's draft layout, checking every placement first.
   *
   * :param placements: A list of {id, x, y, scale, layer}; x and y are
   *   fractions of the tank's front view (0–1), scale 0.3–3, layer 0–9.
   * :return: The new layout state, or a refusal that changes nothing.
   */
  setLayout(placements) {
    if (!Array.isArray(placements) || placements.length > 60) {
      return App.refusal("Give a list of at most 60 placements.", "placements");
    }
    for (const p of placements) {
      if (App.findItem(p.id) === null) {
        return App.refusal(`The catalog has no item with the id "${p.id}".`, "placements");
      }
      if (typeof p.x !== "number" || typeof p.y !== "number" || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) {
        return App.refusal("Each placement needs x and y between 0 and 1.", "placements");
      }
      if (p.scale !== undefined && (typeof p.scale !== "number" || p.scale < 0.3 || p.scale > 3)) {
        return App.refusal("Scale must be between 0.3 and 3.", "placements");
      }
      if (p.layer !== undefined && (!Number.isInteger(p.layer) || p.layer < 0 || p.layer > 9)) {
        return App.refusal("Layer must be a whole number between 0 and 9.", "placements");
      }
    }
    this.layout = placements.map((p) => ({
      id: p.id,
      x: p.x,
      y: p.y,
      scale: p.scale === undefined ? 1 : p.scale,
      layer: p.layer === undefined ? 1 : p.layer,
    }));
    this.layoutVersion += 1;
    if (typeof document !== "undefined" && document.dispatchEvent) {
      document.dispatchEvent(new CustomEvent("layout-changed", { detail: this.layoutState() }));
    }
    return { ok: true, layout: this.layoutState() };
  }

  /**
   * Propose a layout in a named style, grounded in the pool's claims. The
   * proposal changes nothing; setLayout applies one.
   *
   * :param style: One of the style keys in knowledge-data.js.
   * :return: The proposal with placements and claim-grounded reasons, or a
   *   refusal for an unknown style.
   */
  suggestLayout(style) {
    const proposal = suggestLayout(App.POOL, LAYOUT_STYLES, style, this.catalogIds());
    if (proposal === null) {
      return App.refusal(`Unknown layout style "${style}". Styles: ${Object.keys(LAYOUT_STYLES).join(", ")}.`, "style");
    }
    return { ok: true, ...proposal };
  }

  /**
   * Describe today, worked out from the clock each time, since the page may stay open
   * past midnight.
   *
   * :return: The date as YYYY-MM-DD, the same day with its weekday, and the time as HH:MM.
   */
  static today() {
    const now = App.now();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    return {
      date: `${now.getFullYear()}-${month}-${day}`,
      day: new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(now),
      time: `${hours}:${minutes}`,
    };
  }

  /**
   * Describe the catalog with prices as the page shows them.
   *
   * :return: One entry per catalog item.
   */
  static catalogState() {
    const catalog = [];
    for (const item of App.CATALOG) {
      catalog.push({
        id: item.id,
        name: item.name,
        price: App.money(item.price),
        details: item.details,
        labels: item.labels,
        placement: item.placement,
      });
    }
    return catalog;
  }

  /**
   * Read the facts that only the page's HTML holds, with each link's address.
   *
   * :return: The facts by topic, each with its text and links.
   */
  pageFacts() {
    return App.factsIn(document);
  }

  /**
   * Read the page's facts from a document of the page: the page itself, or the copy
   * the action bridge fetches (bridge/bridge-actions.js).
   *
   * :param doc: The page's document.
   * :return: The facts by topic, each with its text and links.
   */
  static factsIn(doc) {
    const facts = {};
    for (const [topic, id] of Object.entries(App.FACTS)) {
      facts[topic] = App.fact(doc.querySelector(`#${id}`));
    }
    return facts;
  }

  /**
   * Read one page element's text and the address of each link in it.
   *
   * :param element: The element.
   * :return: The text and the links.
   */
  static fact(element) {
    const links = [];
    // textContent leaves out a link's address, so read each href too.
    for (const link of element.querySelectorAll("a")) {
      links.push({
        text: App.plain(link.textContent),
        href: link.href,
      });
    }
    return {
      text: App.plain(element.textContent),
      links: links,
    };
  }

  /**
   * Describe the cart: its version, each line and the total, as the page shows them.
   *
   * :return: The cart as plain JSON.
   */
  cartState() {
    return {
      version: this.version,
      items: this.cartLines(),
      total: App.money(this.cartTotal()),
    };
  }

  /**
   * List the cart's lines in the order the items were first added.
   *
   * :return: One entry per line, with id, name, quantity and line total.
   */
  cartLines() {
    const lines = [];
    for (const [id, quantity] of this.cart) {
      const item = App.findItem(id);
      lines.push({
        id: id,
        name: item.name,
        quantity: quantity,
        lineTotal: App.money(item.price * quantity),
      });
    }
    return lines;
  }

  /**
   * Check cart lines without changing anything.
   *
   * :param lines: A list of {id, quantity}.
   * :return: A refusal, or null when every line is valid.
   */
  static checkLines(lines) {
    if (!Array.isArray(lines) || lines.length === 0) {
      return App.refusal("Name at least one item.", "items");
    }
    const seen = new Set();
    for (const line of lines) {
      if (App.findItem(line.id) === null) {
        return App.refusal(`The catalog has no item with the id "${line.id}".`, "id");
      }
      if (seen.has(line.id)) {
        return App.refusal("List each item only once.", "id");
      }
      seen.add(line.id);
      if (!Number.isInteger(line.quantity) || line.quantity < 0) {
        return App.refusal("Give each quantity as a whole number, 0 or more.", "quantity");
      }
    }
    return null;
  }

  /**
   * Set the exact quantity of each listed item. 0 removes it, and items not listed
   * stay as they are. Every line is checked before any changes.
   *
   * :param lines: A list of {id, quantity}.
   * :return: {ok: true, cart} with the new version, or a refusal.
   */
  setQuantities(lines) {
    const refused = App.checkLines(lines);
    if (refused !== null) {
      return refused;
    }
    const messages = [];
    for (const line of lines) {
      if (line.quantity) {
        this.cart.set(line.id, line.quantity);
      } else {
        this.cart.delete(line.id);
      }
      messages.push(`${App.findItem(line.id).name}: ${line.quantity} in cart.`);
    }
    this.version += 1;
    this.renderCart();
    document.querySelector("#cart-status").textContent =
      `${messages.join(" ")} Total ${App.money(this.cartTotal())}.`;
    return {
      ok: true,
      cart: this.cartState(),
    };
  }

  /**
   * Add a quantity of one item to the cart, keeping the rest.
   *
   * :param id: The catalog id.
   * :param quantity: How many to add, 1 or more.
   * :return: {ok: true, cart} with the new version, or a refusal.
   */
  addItem(id, quantity) {
    if (App.findItem(id) === null) {
      return App.refusal(`The catalog has no item with the id "${id}".`, "id");
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return App.refusal("Add at least one item, as a whole number.", "quantity");
    }
    return this.setQuantities([
      {
        id: id,
        quantity: (this.cart.get(id) || 0) + quantity,
      },
    ]);
  }

  /**
   * Change one item's quantity by a step, never below 0. The page's buttons use this.
   *
   * :param id: The catalog id.
   * :param change: The step, such as 1 or -1.
   * :return: {ok: true, cart}, or a refusal.
   */
  changeQuantity(id, change) {
    return this.setQuantities([
      {
        id: id,
        quantity: Math.max(0, (this.cart.get(id) || 0) + change),
      },
    ]);
  }

  /**
   * Handle a catalog or cart button that steps a quantity, keeping keyboard focus in the cart.
   *
   * :param id: The catalog id.
   * :param change: The step, such as 1 or -1.
   */
  stepFromButton(id, change) {
    const label = this.focusedCartLabel();
    this.changeQuantity(id, change);
    this.restoreCartFocus(label);
  }

  /**
   * Handle a cart line's Remove button, keeping keyboard focus in the cart.
   *
   * :param id: The catalog id.
   */
  removeFromButton(id) {
    const label = this.focusedCartLabel();
    this.setQuantities([
      {
        id: id,
        quantity: 0,
      },
    ]);
    this.restoreCartFocus(label);
  }

  /**
   * Read the label of the cart button that has focus, before the cart is rebuilt.
   *
   * :return: The button's aria-label, or null when focus is not in the cart.
   */
  focusedCartLabel() {
    const active = document.activeElement;
    if (active && this.cartList.contains(active)) {
      return active.getAttribute("aria-label");
    }
    return null;
  }

  /**
   * Put focus back on the rebuilt button with the same label, or on the name field when
   * that line is gone.
   *
   * :param label: The label from focusedCartLabel(), or null to do nothing.
   */
  restoreCartFocus(label) {
    if (!label) {
      return;
    }
    let next = null;
    for (const node of this.cartList.querySelectorAll("button")) {
      if (next === null && node.getAttribute("aria-label") === label) {
        next = node;
      }
    }
    (next || this.nameField).focus();
  }

  /**
   * Rebuild the cart list, its total and the order button. It moves no focus.
   */
  renderCart() {
    this.cartList.replaceChildren();
    for (const [id, quantity] of this.cart) {
      const item = App.findItem(id);
      const row = App.element("li");
      const line = App.element("div", undefined, "cart-line");
      line.append(App.element("strong", item.name), App.element("span", App.money(item.price * quantity)));
      const controls = App.element("div", undefined, "quantity-controls");
      const remove = App.button("Remove", `Remove ${item.name}`, this.removeFromButton.bind(this, id));
      remove.className = "remove";
      controls.append(App.button("−", `Decrease ${item.name} quantity`, this.stepFromButton.bind(this, id, -1)),
        App.element("span", String(quantity)),
        App.button("+", `Increase ${item.name} quantity`, this.stepFromButton.bind(this, id, 1)), remove);
      row.append(line, controls);
      this.cartList.append(row);
    }
    document.querySelector("#empty-cart").hidden = this.cart.size > 0;
    document.querySelector("#cart-total").textContent = App.money(this.cartTotal());
    document.querySelector("#place-order").disabled = this.cart.size === 0;
  }

  /**
   * Show the address field only for delivery, and require it then.
   */
  updateFulfillment() {
    const delivery = this.fulfillment.value === "delivery";
    document.querySelector("#delivery-fields").hidden = !delivery;
    this.address.disabled = !delivery;
    this.address.required = delivery;
  }

  /**
   * Check a demo order against the current cart without placing it. The confirmation
   * dialog calls this too, so it shows exactly what would be ordered.
   *
   * :param details: customerName, fulfillment ("pickup" or "delivery"), address,
   *   orderTime (HH:MM or empty for as soon as possible) and expectedVersion.
   * :return: A refusal, or {ok: true} with the name, destination, time, items and total.
   */
  checkOrder(details) {
    if (!this.cart.size) {
      return App.refusal("Your cart is empty. Add an item to get started.", "cart");
    }
    if (details.expectedVersion !== this.version) {
      return App.refusal("The cart has changed since it was read. Read it again and check it with the visitor before ordering.", "expectedVersion");
    }
    const name = String(details.customerName || "").trim();
    if (!name) {
      return App.refusal("Please enter your name.", "customerName");
    }
    if (details.fulfillment !== "pickup" && details.fulfillment !== "delivery") {
      return App.refusal("Please choose pickup or delivery.", "fulfillment");
    }
    const delivery = details.fulfillment === "delivery";
    // The page's address field is disabled for pickup, so an address is used only for delivery.
    const address = delivery ? String(details.address || "").trim() : "";
    if (delivery && !address) {
      return App.refusal("Please enter a delivery address.", "address");
    }
    const time = String(details.orderTime || "").trim();
    // The page's time field always gives HH:MM; the assistant's text may not.
    if (time && !App.TIME.test(time)) {
      return App.refusal("Please give the time as HH:MM on a 24-hour clock, such as 18:30.", "orderTime");
    }
    return {
      ok: true,
      name: name,
      fulfillment: details.fulfillment,
      address: address,
      destination: delivery ? `Delivery to ${address}` : "Pickup at Fern & Flow Aquascaping",
      when: time || "as soon as possible",
      items: this.cartLines(),
      total: App.money(this.cartTotal()),
    };
  }

  /**
   * Make the order from a check that passed, with a new order number.
   *
   * :param check: The result of checkOrder() when it passed.
   * :return: The order: its number, name, pickup or delivery, address, time, items and total.
   */
  static orderFrom(check) {
    return {
      orderId: `DEMO-${App.now().getTime()}`,
      name: check.name,
      fulfillment: check.fulfillment,
      address: check.address,
      destination: check.destination,
      when: check.when,
      items: check.items,
      total: check.total,
    };
  }

  /**
   * Place the demo order for the whole cart, show its confirmation and empty the cart.
   * Nothing is paid, packed or shipped. It leaves the page's form and focus alone.
   *
   * :param details: The same details as checkOrder().
   * :return: {ok: true, order, cart}, or a refusal from checkOrder().
   */
  placeOrder(details) {
    const check = this.checkOrder(details);
    if (!check.ok) {
      return check;
    }
    const order = App.orderFrom(check);
    document.querySelector("#order-summary").textContent =
      `${order.name}, your order ${order.orderId} is received. ${order.destination}, ${order.when}.`;
    const rows = [];
    for (const line of order.items) {
      rows.push(App.element("li", `${line.quantity} × ${line.name} — ${line.lineTotal}`));
    }
    document.querySelector("#order-items").replaceChildren(...rows);
    document.querySelector("#order-total").textContent = `Total: ${order.total}`;
    this.latestOrder = order;
    this.cart.clear();
    this.version += 1;
    this.renderCart();
    // An old refusal on the page's form must not sit next to the new confirmation.
    this.nameField.setCustomValidity("");
    this.address.setCustomValidity("");
    this.timeField.setCustomValidity("");
    this.confirmation.hidden = false;
    return {
      ok: true,
      order: JSON.parse(JSON.stringify(order)),
      cart: this.cartState(),
    };
  }

  /**
   * Find the form field a refusal is about.
   *
   * :param field: The refusal's field name.
   * :return: The form field, or null when the refusal is not about one.
   */
  formField(field) {
    if (field === "customerName") {
      return this.nameField;
    }
    if (field === "address") {
      return this.address;
    }
    if (field === "orderTime") {
      return this.timeField;
    }
    return null;
  }

  /**
   * Handle the checkout form: place the order with the cart the visitor sees, or show
   * the site's message on the field it is about. Then reset the form and focus the
   * confirmation.
   *
   * :param event: The submit event.
   */
  onSubmit(event) {
    event.preventDefault();
    if (!this.cart.size) {
      return;
    }
    const result = this.placeOrder({
      customerName: this.nameField.value,
      fulfillment: this.fulfillment.value,
      address: this.address.value,
      orderTime: this.timeField.value,
      expectedVersion: this.version,
    });
    if (!result.ok) {
      const field = this.formField(result.field);
      if (field !== null) {
        field.setCustomValidity(result.reason);
        this.form.reportValidity();
      } else {
        // The form cannot cause these, but say why nothing happened anyway.
        document.querySelector("#cart-status").textContent = result.reason;
      }
      return;
    }
    this.form.reset();
    this.updateFulfillment();
    this.confirmation.focus();
  }

  /**
   * Clear a field's message as soon as the visitor edits it.
   *
   * :param event: The input event.
   */
  clearMessage(event) {
    event.target.setCustomValidity("");
  }
}

// Start only on the site's page. The action bridge (bridge/bridge-actions.js) imports this
// file for the catalog and its helpers, in a frame that has none of the page's elements.
if (typeof document !== "undefined" && document.querySelector("#catalog-items")) {
  App.page = new App();
  App.page.start();
}
