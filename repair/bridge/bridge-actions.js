// The read action this site shares with other agent sites, through its action bridge.
// bridge/agent-manifest.json loads this module in the bridge frame, which has no page.
// It returns only what the public page shows: the next repair events, what the
// volunteers fix and cannot fix, what to bring, how an event works, and contact details.
// It reads nothing personal and changes nothing.
import { RepairData } from "../js/repair-data.js";

/**
 * Shares the café's public information read with other agent sites.
 */
class BridgeActions {
  /**
   * Every site may call this read, because it returns only what the public page shows.
   */
  static EVERY_SITE = ["*"];

  static WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  static MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /**
   * Register the shared read with the bridge's registry.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  /**
   * Format a Date as YYYY-MM-DD.
   *
   * :param date: The Date.
   * :return: The ISO date.
   */
  static toISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * Format a Date like the page does, such as "Sat, Jan 2, 2027".
   *
   * :param date: The Date.
   * :return: The readable date.
   */
  static formatLong(date) {
    return `${BridgeActions.WEEKDAYS[date.getDay()]}, ${BridgeActions.MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  /**
   * Describe the shared read of the café's data and the next events.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_repair_state",
      description: "Read Alder Bay Repair Café's next repair events (dates, times, last entry time and place), the monthly schedule, what the volunteers fix and notes on each item, what they cannot fix, what to bring, how an event works, the donation policy, how to volunteer, contact details and today's date. Work out dates from today's date here. Call it before answering about events, what can be fixed, what to bring or where the café meets.",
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
   * Read the public state, with the next events worked out from today's clock.
   *
   * :return: The state as plain JSON data.
   */
  static readState() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const events = RepairData.upcomingEvents(today, 4).map((event) => ({
      name: event.name,
      date: BridgeActions.toISO(event.date),
      dateText: BridgeActions.formatLong(event.date),
      startTime: event.startTime,
      endTime: event.endTime,
      lastEntry: event.lastEntry,
      location: event.location,
      note: event.note,
    }));
    return {
      site: RepairData.ORG.name,
      today: {
        iso: BridgeActions.toISO(today),
        text: BridgeActions.formatLong(today),
        weekday: BridgeActions.WEEKDAYS[today.getDay()],
      },
      org: { ...RepairData.ORG },
      events: {
        schedule: RepairData.EVENT_RULES.map((rule) => ({
          name: rule.name,
          when: rule.cadence === "first-saturday" ? "Every first Saturday of the month" : "Every third Thursday of the month",
          time: `${rule.startTime}-${rule.endTime}`,
          lastEntry: rule.lastEntry,
          location: rule.location,
          note: rule.note,
        })),
        nextEvents: events,
      },
      whatWeFix: RepairData.WHAT_WE_FIX,
      cantFix: RepairData.CANT_FIX,
      whatToBring: RepairData.WHAT_TO_BRING,
      howItWorks: RepairData.HOW_IT_WORKS,
      donation: RepairData.DONATION,
      volunteer: RepairData.VOLUNTEER,
      partner: {
        name: RepairData.PARTNER.name,
        url: RepairData.PARTNER.pageUrl,
        about: RepairData.PARTNER.about,
      },
      demoNote: RepairData.DEMO_NOTE,
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
