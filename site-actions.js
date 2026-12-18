// Registers Fern & Flow Aquascaping's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, the page object script.js exports, so the
// assistant and the page's own buttons share one set of rules. This module imports
// script.js by the same URL index.html loads it from, so both use the same page state.
import { App } from "./script.js";

/**
 * Describes the shop page's operations as actions the agents can call.
 *
 * The runtime checks arguments against inputSchema before execute runs, and asks the
 * visitor to confirm "irreversible" actions first. Operations refuse bad input by
 * returning {ok: false, reason, field} and change nothing then.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.addToCartAction());
    actions.register(SiteActions.setCartQuantitiesAction());
    actions.register(SiteActions.placeDemoOrderAction());
    actions.register(SiteActions.careGuideAction());
    actions.register(SiteActions.checkCompatibilityAction());
    actions.register(SiteActions.getLayoutAction());
    actions.register(SiteActions.setLayoutAction());
    actions.register(SiteActions.suggestLayoutAction());
  }

  /**
   * Describe the read that returns one item's care guide from the shop's
   * knowledge pool: its light, CO2, temperature and pH needs, the gear it
   * needs, its placement zone and care notes — each as a claim with its
   * evidence and source, with disagreements between sources kept visible.
   *
   * :return: The action definition.
   */
  static careGuideAction() {
    return {
      name: "get_care_guide",
      description: "Read one item's care guide from the knowledge pool, by id from website_get_shop_state: needs (light, CO2, temperature, pH, equipment), care notes and placement zone, each a claim with evidence and source. Disagreements are listed as contested, not hidden. Cite the evidence.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Catalog id from website_get_shop_state.",
          },
        },
      },
      execute: (args) => App.page.careGuide(args.id),
    };
  }

  /**
   * Describe the read that checks items against the visitor's tank setup.
   *
   * :return: The action definition.
   */
  static checkCompatibilityAction() {
    return {
      name: "check_compatibility",
      description: "Check items against the visitor's tank setup and each other, from the knowledge pool. Give the ids (or leave them out to check the cart) and the setup they described: light, CO2, temperature, pH, equipment. Returns claim-grounded problems and warnings, including one item's water effects pushing another outside its range, and points where sources disagree.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          ids: {
            type: "array",
            maxItems: App.CATALOG.length,
            items: { type: "string", enum: App.page.catalogIds() },
            description: "Catalog ids; leave out to check the cart.",
          },
          setup: {
            type: "object",
            additionalProperties: false,
            description: "The visitor's tank setup; only what they have told you.",
            properties: {
              light: { type: "string", enum: ["low", "medium", "high"] },
              co2: { type: "boolean", description: "True when the tank has CO2 injection." },
              temperatureC: { type: "number", minimum: 10, maximum: 40 },
              ph: { type: "number", minimum: 4, maximum: 10 },
              equipment: {
                type: "array",
                maxItems: 20,
                items: { type: "string", maxLength: 80 },
                description: "Gear the visitor owns, in their words.",
              },
            },
          },
        },
      },
      execute: (args) => App.page.checkCompatibility(args),
    };
  }

  /**
   * Describe the read of the layout planner's current draft.
   *
   * :return: The action definition.
   */
  static getLayoutAction() {
    return {
      name: "get_layout",
      description: "Read the planner's current draft: placements (catalog id, x, y as fractions of the view, scale, layer) and the layout version. The visitor edits the same draft on the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.layoutState(),
    };
  }

  /**
   * Describe the write that replaces the layout planner's draft.
   *
   * :return: The action definition.
   */
  static setLayoutAction() {
    return {
      name: "set_layout",
      description: "Call it only when the visitor asks to change the layout. Replaces the planner's draft with the given placements, shown on the canvas. Checks every placement first; a refusal changes nothing. A draft only: it orders nothing. To build on the current draft, call website_get_layout first.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["placements"],
        properties: {
          placements: {
            type: "array",
            maxItems: 60,
            description: "One entry per placed item; the same catalog id may appear more than once.",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "x", "y"],
              properties: {
                id: { type: "string", enum: App.page.catalogIds(), description: "Catalog id from website_get_shop_state." },
                x: { type: "number", minimum: 0, maximum: 1, description: "Fraction of the view's width, from the left." },
                y: { type: "number", minimum: 0, maximum: 1, description: "Fraction of the view's height, from the top." },
                scale: { type: "number", minimum: 0.3, maximum: 3, description: "Relative size; default 1." },
                layer: { type: "integer", minimum: 0, maximum: 9, description: "Drawing order; default 1." },
              },
            },
          },
        },
      },
      execute: (args) => App.page.setLayout(args.placements),
    };
  }

  /**
   * Describe the read that proposes a layout in a named style.
   *
   * :return: The action definition.
   */
  static suggestLayoutAction() {
    return {
      name: "suggest_layout",
      description: "Propose a layout in a style — \"iwagumi\" (stone-focused), \"low-tech\" (no CO2, at most medium light) or \"jungle\" (tall, dense) — from the pool's placement claims. Returns placements with claim-grounded reasons. Changes nothing; apply with website_set_layout when the visitor wants it.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["style"],
        properties: {
          style: { type: "string", enum: ["iwagumi", "low-tech", "jungle"] },
        },
      },
      execute: (args) => App.page.suggestLayout(args.style),
    };
  }

  /**
   * Describe the read action that returns the page's data and current state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_shop_state",
      description: "Read the catalog (ids, prices, details, light and CO2 labels, placement), the cart with its version, the planner's layout draft, the latest demo order in this tab, today's date and time, and the page's facts with links: demo terms, shipping and care notes, delivery, order times, address, phone, opening hours and the Open Agentic Web note. Call it before answering about any of these, and again in each turn that needs it.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the write that adds items to the cart.
   *
   * :return: The action definition.
   */
  static addToCartAction() {
    return {
      name: "add_to_cart",
      description: "Call it only when the visitor asks, with an id from website_get_shop_state. Adds the item to the visible cart, keeping the rest. Returns the cart with its new version, or ok false with a reason. Does not place an order.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "quantity"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Catalog id from website_get_shop_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 99,
            description: "How many to add.",
          },
        },
      },
      execute: SiteActions.addToCart,
    };
  }

  /**
   * Add items through the page's own cart operation.
   *
   * :param args: The validated arguments with id and quantity.
   * :return: The updated cart, or a refusal.
   */
  static addToCart(args) {
    return App.page.addItem(args.id, args.quantity);
  }

  /**
   * Describe the write that sets exact quantities, which also removes items.
   *
   * :return: The action definition.
   */
  static setCartQuantitiesAction() {
    return {
      name: "set_cart_quantities",
      description: "Call it only when the visitor asks to change or remove items. Sets the exact quantity of each listed item; 0 removes it, unlisted items stay. Checks every line before changing any. Returns the cart with its new version, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["items"],
        properties: {
          items: {
            type: "array",
            minItems: 1,
            maxItems: App.CATALOG.length,
            description: "One line per item to change.",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "quantity"],
              properties: {
                id: {
                  type: "string",
                  enum: App.page.catalogIds(),
                  description: "Catalog id from website_get_shop_state.",
                },
                quantity: {
                  type: "integer",
                  minimum: 0,
                  maximum: 99,
                  description: "The new quantity; 0 removes the item.",
                },
              },
            },
          },
        },
      },
      execute: SiteActions.setCartQuantities,
    };
  }

  /**
   * Set quantities through the page's own cart operation.
   *
   * :param args: The validated arguments with items.
   * :return: The updated cart, or a refusal.
   */
  static setCartQuantities(args) {
    return App.page.setQuantities(args.items);
  }

  /**
   * Describe the irreversible demo order that the visitor must confirm.
   *
   * :return: The action definition.
   */
  static placeDemoOrderAction() {
    return {
      name: "place_demo_order",
      description: "Place the demo order for the whole current cart. First ask for the visitor's name and pickup or delivery, and the address for delivery; ask for a time only if they want one. The site does not check opening hours: check the time (or now) against today and the opening hours from website_get_shop_state, and if the shop is closed then, tell the visitor instead. In the turn you call it, first call website_get_shop_state and wait for its result: it needs the current cart version. The browser asks the visitor to confirm. Returns the order with its number. No payment is taken.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["customerName", "fulfillment", "expectedVersion"],
        properties: {
          customerName: {
            type: "string",
            maxLength: 80,
            description: "The name the visitor gave.",
          },
          fulfillment: {
            type: "string",
            enum: ["pickup", "delivery"],
            description: "Pickup or delivery, as the visitor chose.",
          },
          address: {
            type: "string",
            maxLength: 300,
            description: "The delivery address the visitor gave. Only for delivery.",
          },
          orderTime: {
            type: "string",
            maxLength: 20,
            description: "A time today as HH:MM on a 24-hour clock, such as 18:30. Leave it out for as soon as possible.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The latest cart version in this turn: from website_get_shop_state, or from a cart change made after that read.",
          },
        },
      },
      execute: SiteActions.placeDemoOrder,
    };
  }

  /**
   * Place the order through the same operation the page's own form uses.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The order receipt, or {ok: false, reason} when the site refuses the order.
   * :raises Error: Only on an unexpected failure; the runtime then reports "unknown".
   */
  static placeDemoOrder(args) {
    return App.page.placeOrder(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
