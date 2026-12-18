// Alder Bay Repair Café page: the next repair events, what the volunteers fix, what to
// bring and how an event works.
//
// The page's HTML is drawn from the same data that the assistant reads through
// website_get_repair_state, so the page and the agent never disagree.

import { RepairData } from "./js/repair-data.js";

/**
 * Runs the Repair Café page.
 */
export class App {
  /**
   * The page object, once the page has loaded. Tests and the assistant import it.
   */
  static page = null;

  static WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  static MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /**
   * Build the page object and draw the page.
   */
  constructor() {
    this.el = {
      demoNote: document.getElementById("demo-note"),
      eventList: document.getElementById("event-list"),
      fixList: document.getElementById("fix-list"),
      cantFixList: document.getElementById("cant-fix-list"),
      bringList: document.getElementById("bring-list"),
      howList: document.getElementById("how-list"),
      donationBlock: document.getElementById("donation-block"),
      volunteerBlock: document.getElementById("volunteer-block"),
      orgFacts: document.getElementById("org-facts"),
      partnerName: document.getElementById("partner-name"),
      partnerAbout: document.getElementById("partner-about"),
      partnerLink: document.getElementById("partner-link"),
    };
    this.render();
  }

  /**
   * The clock. Tests pin it by setting globalThis.__REPAIR_NOW__ before the page loads.
   *
   * :return: A Date.
   */
  static clock() {
    if (typeof globalThis !== "undefined" && typeof globalThis.__REPAIR_NOW__ === "string") {
      const pinned = new Date(globalThis.__REPAIR_NOW__);
      if (!Number.isNaN(pinned.getTime())) {
        return pinned;
      }
    }
    return new Date();
  }

  /**
   * Midnight at the start of a date's day.
   *
   * :param date: A Date.
   * :return: A new Date at 00:00 local time.
   */
  static startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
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
   * A readable date with its weekday, such as "Sat, Jan 2, 2027".
   *
   * :param date: The Date.
   * :return: The readable date.
   */
  static formatLong(date) {
    return `${App.WEEKDAYS[date.getDay()]}, ${App.MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  /**
   * The schedule line for one event rule, such as "Every first Saturday of the month".
   *
   * :param rule: The rule from RepairData.EVENT_RULES.
   * :return: The schedule text.
   */
  static scheduleText(rule) {
    return rule.cadence === "first-saturday"
      ? "Every first Saturday of the month"
      : "Every third Thursday of the month";
  }

  /**
   * The state the assistant reads: today's date, the next events and everything the
   * page tells a visitor.
   *
   * :return: Plain JSON data.
   */
  readState() {
    const today = App.startOfDay(App.clock());
    const events = RepairData.upcomingEvents(today, 4).map((event) => ({
      name: event.name,
      date: App.toISO(event.date),
      dateText: App.formatLong(event.date),
      startTime: event.startTime,
      endTime: event.endTime,
      lastEntry: event.lastEntry,
      location: event.location,
      note: event.note,
    }));
    return {
      site: RepairData.ORG.name,
      today: {
        iso: App.toISO(today),
        text: App.formatLong(today),
        weekday: App.WEEKDAYS[today.getDay()],
      },
      org: { ...RepairData.ORG },
      events: {
        schedule: RepairData.EVENT_RULES.map((rule) => ({
          name: rule.name,
          when: App.scheduleText(rule),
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

  /**
   * Draw the page from the site's data.
   */
  render() {
    this.el.demoNote.textContent = RepairData.DEMO_NOTE;

    // The next events.
    const today = App.startOfDay(App.clock());
    this.el.eventList.replaceChildren();
    for (const event of RepairData.upcomingEvents(today, 4)) {
      const item = document.createElement("li");
      item.className = "event-card";
      const date = document.createElement("p");
      date.className = "event-date";
      date.textContent = App.formatLong(event.date);
      const heading = document.createElement("h3");
      heading.textContent = event.name;
      const time = document.createElement("p");
      time.className = "event-time";
      time.textContent = `${event.startTime}-${event.endTime} (last repair starts ${event.lastEntry})`;
      const place = document.createElement("p");
      place.className = "event-place";
      place.textContent = event.location;
      const note = document.createElement("p");
      note.className = "event-note";
      note.textContent = event.note;
      item.append(date, heading, time, place, note);
      this.el.eventList.append(item);
    }

    // What we fix.
    this.el.fixList.replaceChildren();
    for (const entry of RepairData.WHAT_WE_FIX) {
      const item = document.createElement("li");
      const name = document.createElement("strong");
      name.textContent = entry.item;
      const note = document.createElement("span");
      note.textContent = ` — ${entry.note}`;
      item.append(name, note);
      this.el.fixList.append(item);
    }

    // What we cannot fix.
    this.el.cantFixList.replaceChildren();
    for (const entry of RepairData.CANT_FIX) {
      const item = document.createElement("li");
      const name = document.createElement("strong");
      name.textContent = entry.item;
      const reason = document.createElement("span");
      reason.textContent = ` — ${entry.reason}`;
      item.append(name, reason);
      this.el.cantFixList.append(item);
    }

    // What to bring.
    this.el.bringList.replaceChildren();
    for (const line of RepairData.WHAT_TO_BRING) {
      const item = document.createElement("li");
      item.textContent = line;
      this.el.bringList.append(item);
    }

    // How it works.
    this.el.howList.replaceChildren();
    for (const line of RepairData.HOW_IT_WORKS) {
      const item = document.createElement("li");
      item.textContent = line;
      this.el.howList.append(item);
    }

    this.el.donationBlock.textContent = RepairData.DONATION;
    this.el.volunteerBlock.textContent = RepairData.VOLUNTEER;

    // Find us.
    this.el.orgFacts.replaceChildren();
    for (const line of [
      `${RepairData.ORG.name} · ${RepairData.ORG.address}`,
      `Phone ${RepairData.ORG.phone} · ${RepairData.ORG.email}`,
      RepairData.ORG.about,
    ]) {
      const item = document.createElement("p");
      item.textContent = line;
      this.el.orgFacts.append(item);
    }

    // The partner: the Library of Things.
    this.el.partnerName.textContent = RepairData.PARTNER.name;
    this.el.partnerAbout.textContent = RepairData.PARTNER.about;
    this.el.partnerLink.setAttribute("href", RepairData.PARTNER.pageUrl);
    this.el.partnerLink.textContent = `${RepairData.PARTNER.name} website`;
  }
}

// Build the page object when the page is loaded in a browser or in the test's DOM stand-in.
if (typeof document !== "undefined" && document.getElementById("event-list")) {
  App.page = new App();
}
