// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps an operation of the running page (App.page). The lending rules stay
// in js/reservation-book.js and the site's data stays in js/library-data.js. Operations
// return {ok: false, reason, field} when they refuse input, before changing anything. A
// throw is reported as "unknown".
import { App } from "./script.js";
import { LibraryData } from "./js/library-data.js";

/**
 * Describes the Library of Things' operations as actions the agents can call.
 *
 * The runtime validates arguments against inputSchema before execute runs, and asks the
 * visitor to confirm "irreversible" actions first.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.checkAvailabilityAction());
    actions.register(SiteActions.fillFormAction());
    actions.register(SiteActions.reserveToolAction());
    actions.register(SiteActions.cancelReservationAction());
  }

  /**
   * Describe the tool id argument, limited to the real tools.
   *
   * :return: The schema.
   */
  static toolField() {
    return {
      type: "string",
      enum: LibraryData.TOOLS.map((tool) => tool.id),
      description: "Tool id from website_get_library_state.",
    };
  }

  /**
   * Describe a pickup date argument.
   *
   * :param description: What the date is.
   * :return: The schema.
   */
  static dateField(description) {
    return {
      type: "string",
      format: "date",
      description: description,
    };
  }

  /**
   * Describe a pickup slot argument.
   *
   * :return: The schema.
   */
  static slotField() {
    return {
      type: "string",
      enum: LibraryData.PICKUP_SLOTS.map((slot) => slot.value),
      description: "Pickup slot from the list, such as 10:00-12:00. 17:00-19:00 is offered on Thursdays only.",
    };
  }

  /**
   * Describe the read action that returns the library's data and the page's state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_library_state",
      description: "Read the catalog (each tool's loan days, refundable deposit, replacement cost, safety briefing, what it includes and notes), the lending rules, opening hours, pickup date range and slots, contact details, today's date, the partner Repair Café, the reservation book's version (bookVersion), the reservations held in this tab and the reservation currently in the page's form. Work out dates from today's date here. Call it before answering about tools, deposits or rules, and again in each turn that needs the current bookVersion: the visitor can also use the page. It does not say which dates a tool is free: call website_check_availability for that.",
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
    return App.page.readState();
  }

  /**
   * Describe the availability check, which reads and changes nothing.
   *
   * :return: The action definition.
   */
  static checkAvailabilityAction() {
    return {
      name: "check_availability",
      description: "Say whether one tool is free for a loan picked up on a pickup date. Returns the due date, deposit, replacement cost, safety briefing, available true or false and, when the date is taken, the reason and up to three next free pickup dates. A refusal (ok false) means the date breaks a rule, such as a closed day or a date outside the booking window, and its reason says which. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["toolId", "pickupDate"],
        properties: {
          toolId: SiteActions.toolField(),
          pickupDate: SiteActions.dateField("Pickup date the visitor wants, YYYY-MM-DD."),
        },
      },
      execute: SiteActions.checkAvailability,
    };
  }

  /**
   * Check availability through the site's own rules.
   *
   * :param args: The validated arguments with toolId and pickupDate.
   * :return: The availability, or a refusal.
   */
  static checkAvailability(args) {
    return App.page.checkAvailability(args.toolId, args.pickupDate);
  }

  /**
   * Describe the reversible write that fills the reservation form.
   *
   * :return: The action definition.
   */
  static fillFormAction() {
    return {
      name: "fill_reservation_form",
      description: "Call it only when the visitor asks to fill the reservation form or wants to finish a reservation on the page. Put a tool, a pickup date and a pickup slot in the page's reservation form so the visitor can add their name and email and press Reserve. It does not reserve and does not change the visitor's name, email or phone. Returns the filled draft and the bookVersion, or ok false with the site's reason, changing nothing.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["toolId", "pickupDate", "pickupSlot"],
        properties: {
          toolId: SiteActions.toolField(),
          pickupDate: SiteActions.dateField("Pickup date the visitor wants, YYYY-MM-DD."),
          pickupSlot: SiteActions.slotField(),
        },
      },
      execute: SiteActions.fillForm,
    };
  }

  /**
   * Fill the reservation form through the page's own draft function.
   *
   * :param args: The validated draft.
   * :return: The filled draft, or a refusal.
   */
  static fillForm(args) {
    return App.page.fillDraft(args);
  }

  /**
   * Describe the reservation, which the visitor must confirm.
   *
   * :return: The action definition.
   */
  static reserveToolAction() {
    return {
      name: "reserve_tool",
      description: "Reserve a tool for pickup. First ask for any missing pickup date, pickup slot, name or email; a phone number is optional. In the turn you call it, first call website_get_library_state and wait for its result: this needs its current bookVersion, and results from earlier turns are not kept. The browser asks the visitor to confirm before anything is reserved. Nothing is paid now: the deposit is paid at the desk at pickup. Returns the reservation, without its code: the code is shown to the visitor on the page and in a private note.",
      effect: "irreversible",
      // The reservation code is written to private context (sly_data) and never shown
      // to the model; the front agent's allow rules pass it up to the chat.
      slyData: {
        writes: ["reservation_code"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["toolId", "pickupDate", "pickupSlot", "name", "email", "expectedVersion"],
        properties: {
          toolId: SiteActions.toolField(),
          pickupDate: SiteActions.dateField("Pickup date the visitor wants, YYYY-MM-DD. Check it with website_check_availability first."),
          pickupSlot: SiteActions.slotField(),
          name: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "The name the visitor gave for the reservation.",
          },
          email: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "The email address the visitor gave; the reservation code works with it.",
          },
          phone: {
            type: "string",
            maxLength: 20,
            description: "The phone number the visitor gave. Optional.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "bookVersion from website_get_library_state in this turn.",
          },
        },
      },
      execute: SiteActions.reserveTool,
    };
  }

  /**
   * Reserve through the same function the page's own reservation form uses.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The reservation receipt (with the code in sly_data), or a refusal.
   */
  static reserveTool(args) {
    return App.page.reserve(args);
  }

  /**
   * Describe the cancellation, which the visitor must confirm.
   *
   * :return: The action definition.
   */
  static cancelReservationAction() {
    return {
      name: "cancel_reservation",
      description: "Cancel a reservation by its code and the email on it. The visitor reads the code on the page's 'Your reservations' list or the private note; ask for whichever is missing and never guess a code. The site refuses a code that does not match an active reservation for that email, and a reservation whose pickup slot has already started. The browser asks the visitor to confirm before anything is cancelled. Cancelling is free. Returns the cancelled reservation.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["code", "email"],
        properties: {
          code: {
            type: "string",
            minLength: 1,
            maxLength: 12,
            description: "Reservation code the visitor gave, such as AB-7K2Q.",
          },
          email: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "The email address on the reservation, as the visitor gave it.",
          },
        },
      },
      execute: SiteActions.cancelReservation,
    };
  }

  /**
   * Cancel through the same function the page uses.
   *
   * :param args: The validated, visitor-confirmed arguments.
   * :return: The cancelled reservation, or a refusal.
   */
  static cancelReservation(args) {
    return App.page.cancelReservation(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
