// Registers this website's operation with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// The Repair Café is an information site: the one action reads its own data and the
// next event dates. It wraps the same reader the page draws from.
import { App } from "./script.js";

/**
 * Describes the Repair Café's read action for agents.
 */
class SiteActions {
  /**
   * Register the site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
  }

  /**
   * Describe the read action that returns the café's data and the next events.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_repair_state",
      description: "Read Alder Bay Repair Café's next repair events (dates, times, last entry time and place), the monthly schedule, what the volunteers fix and notes on each item, what they cannot fix, what to bring, how an event works, the donation policy, how to volunteer, contact details and today's date. Work out dates from today's date here. Call it before answering about events, what can be fixed, what to bring or where the café meets.",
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
   * Return a fresh copy of the site's state.
   *
   * :return: The state as plain JSON data.
   */
  static readState() {
    return App.page.readState();
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
