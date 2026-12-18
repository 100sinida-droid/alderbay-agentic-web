// The read actions this site shares with other agent sites, through its action bridge.
// bridge/agent-manifest.json loads this module in the bridge frame, which has no page.
// It runs on the site's own data and a fresh reservation book (the fixed holds and the
// service window), so a partner site can read the catalog and check availability
// without touching any visitor's page.
//
// Both actions return only what the public page shows: the catalog, the rules, the
// opening hours and whether a tool is free on a date. No reservation, no code, no
// borrower and no page state is ever returned here.
import { LibraryData } from "../js/library-data.js";
import { ReservationBook } from "../js/reservation-book.js";

/**
 * Shares the catalog read and the availability check with other agent sites.
 */
class BridgeActions {
  /**
   * Every site may call these reads, because they return only public facts.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared reads with the bridge's registry.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.checkAvailabilityAction());
  }

  /**
   * A fresh reservation book, as a newly opened page would have.
   *
   * :return: A ReservationBook.
   */
  static freshBook() {
    return new ReservationBook({ now: () => new Date() });
  }

  /**
   * Describe the shared read of the catalog, rules and today's date.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_library_state",
      description: "Read Alder Bay Library of Things' catalog (each tool's loan days, refundable deposit, replacement cost, safety briefing, what it includes and notes), lending rules, opening hours, pickup date range and slots, location and contact details, today's date and its partner Repair Café. Changes nothing. Call it before answering about the tools, deposits, rules or opening hours. It does not say which dates a tool is free: call website_check_availability.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * Read the public state from a fresh book.
   *
   * :return: The public state as plain JSON data.
   */
  static readState() {
    return BridgeActions.freshBook().publicState();
  }

  /**
   * Describe the shared availability check.
   *
   * :return: The action definition.
   */
  static checkAvailabilityAction() {
    return {
      name: "check_availability",
      description: "Say whether one tool at Alder Bay Library of Things is free for a loan picked up on a pickup date. Returns the due date, deposit, replacement cost, safety briefing, available true or false and, when the date is taken, the reason and up to three next free pickup dates. A refusal (ok false) means the date breaks a rule, such as a closed day or a date outside the booking window. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["toolId", "pickupDate"],
        properties: {
          toolId: {
            type: "string",
            enum: LibraryData.TOOLS.map((tool) => tool.id),
            description: "Tool id from website_get_library_state.",
          },
          pickupDate: {
            type: "string",
            format: "date",
            description: "Pickup date the visitor wants, YYYY-MM-DD.",
          },
        },
      },
      execute: BridgeActions.checkAvailability,
    };
  }

  /**
   * Check availability on a fresh book.
   *
   * :param args: The validated arguments with toolId and pickupDate.
   * :return: The availability, or a refusal.
   */
  static checkAvailability(args) {
    return BridgeActions.freshBook().checkAvailability(args.toolId, args.pickupDate);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
