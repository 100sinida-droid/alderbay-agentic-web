// A guided, step-by-step preview of the agent actions for visitors (and judges) who do
// not want to add an AI key yet.
//
// Every step calls the site's real registered actions through the runtime's action
// registry, with the same confirmation dialog and consent card the chat uses. No model
// is called: the tour decides which action to call next and fills in the visitor's
// sample details, and the action results are the site's real answers. The chat with a
// real model, on the visitor's own key, offers these same tools.

import { AssistantMount } from "./site.js";

/**
 * Runs the guided tour: five steps through the Library of Things' actions.
 */
export class GuidedTour {
  /**
   * Sample visitor details used only by the guided tour's reservation.
   */
  static SAMPLE = {
    name: "Sam Rivera",
    email: "sam.rivera@example.com",
  };

  /**
   * The tour's state: the step just shown, and what the next step works with.
   */
  static state = null;

  /**
   * Count of action runs, for each action's request id.
   */
  static runCount = 0;

  /**
   * Attach the tour's buttons when the page loads in a browser.
   */
  static init() {
    if (typeof document === "undefined") {
      return;
    }
    const start = document.getElementById("tour-start");
    const next = document.getElementById("tour-next");
    if (!start || !next) {
      return;
    }
    GuidedTour.state = { index: 0, context: {}, finished: false };
    next.disabled = true;
    start.addEventListener("click", () => GuidedTour.begin());
    next.addEventListener("click", () => GuidedTour.next());
  }

  /**
   * Restart the tour and show step 1.
   */
  static async begin() {
    GuidedTour.state = { index: 0, context: {}, finished: false };
    GuidedTour.runCount = 0;
    const log = document.getElementById("tour-log");
    log.replaceChildren();
    const start = document.getElementById("tour-start");
    const next = document.getElementById("tour-next");
    start.textContent = "Restart the guided tour";
    next.disabled = false;
    next.hidden = false;
    await GuidedTour.run(1);
  }

  /**
   * Show the next step.
   */
  static async next() {
    if (!GuidedTour.state || GuidedTour.state.finished) {
      return;
    }
    await GuidedTour.run(GuidedTour.state.index + 1);
  }

  /**
   * Wait for the runtime to finish booting.
   *
   * :return: The runtime engine.
   */
  static async engine() {
    for (let i = 0; i < 100 && !AssistantMount.engine; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (!AssistantMount.engine) {
      throw new Error("The agent runtime did not load.");
    }
    return AssistantMount.engine;
  }

  /**
   * Call one of the site's registered actions through the runtime's action registry.
   *
   * :param name: The action name, without website_.
   * :param args: The action's arguments.
   * :return: The receipt, or null when the visitor declined in the confirmation dialog.
   */
  static async runAction(name, args) {
    const engine = await GuidedTour.engine();
    const scope = { base: engine.top.base, network: engine.top.network.name };
    const entry = engine.actions.catalog(scope).find((item) => item.name === name);
    if (!entry) {
      throw new Error(`The site has no action named ${name}.`);
    }
    const plan = engine.actions.prepare({ kind: "action", action: entry.ref, arguments: args });
    const confirm = entry.effect === "irreversible" ? AssistantMount.review : async () => true;
    GuidedTour.runCount += 1;
    const receipts = await engine.actions.execute(plan, confirm, `guided-tour-${GuidedTour.runCount}`);
    return receipts ? receipts[0] : null;
  }

  /**
   * Run one step: call the action, show what was called and what came back.
   *
   * :param number: The step number, 1 to 5.
   */
  static async run(number) {
    const status = document.getElementById("tour-status");
    const next = document.getElementById("tour-next");
    GuidedTour.state.index = number;
    status.textContent = `Step ${number} of 5`;
    next.disabled = true;
    try {
      if (number === 1) {
        await GuidedTour.stepRead();
      } else if (number === 2) {
        await GuidedTour.stepCheck();
      } else if (number === 3) {
        await GuidedTour.stepFill();
      } else if (number === 4) {
        await GuidedTour.stepReserve();
      } else if (number === 5) {
        await GuidedTour.stepPartner();
      }
    } catch (error) {
      GuidedTour.addNote(`The tour stopped: ${error.message}`, "tour-error");
    }
    if (number >= 5) {
      GuidedTour.state.finished = true;
      status.textContent = "Tour finished — 5 of 5 steps";
      next.hidden = true;
    } else {
      next.disabled = false;
    }
  }

  // ---------------------------------------------------------------------------
  // Steps
  // ---------------------------------------------------------------------------

  /**
   * Step 1: read the catalog and today's date.
   */
  static async stepRead() {
    const receipt = await GuidedTour.runAction("get_library_state", {});
    const state = receipt.result;
    GuidedTour.state.context.state = state;
    const step = GuidedTour.addStep(
      "Read the shelf",
      "website_get_library_state {}",
      `Today is ${state.today.text}. The catalog lists ${state.tools.length} tools; pickups run from ${state.pickup.firstDateText} to ${state.pickup.lastDateText}.`,
    );
    const table = document.createElement("table");
    table.className = "tour-table";
    const head = document.createElement("tr");
    for (const label of ["Tool", "Loan", "Deposit"]) {
      const th = document.createElement("th");
      th.textContent = label;
      head.append(th);
    }
    const thead = document.createElement("thead");
    thead.append(head);
    const tbody = document.createElement("tbody");
    for (const tool of state.tools) {
      const row = document.createElement("tr");
      for (const value of [tool.name, `${tool.loanDays} days`, tool.depositText]) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }
      tbody.append(row);
    }
    table.append(thead, tbody);
    step.append(table);
    GuidedTour.scrollToNewest();
  }

  /**
   * Step 2: ask whether the tile saw is free for pickup on the next Saturday.
   */
  static async stepCheck() {
    const context = GuidedTour.state.context;
    const today = new Date(`${context.state.today.iso}T00:00:00`);
    const saturday = GuidedTour.nextWeekday(today, 6);
    const saturdayISO = GuidedTour.toISO(saturday);
    const receipt = await GuidedTour.runAction("check_availability", {
      toolId: "tile-saw",
      pickupDate: saturdayISO,
    });
    const result = receipt.result;
    let answer;
    if (!result.ok) {
      answer = result.reason;
      context.pickupDate = saturdayISO;
    } else if (result.available) {
      answer = `Yes — the tile saw is free for pickup on ${result.pickupDateText}. It would be due back ${result.dueDateText}.`;
      context.pickupDate = saturdayISO;
    } else {
      const next = result.nextAvailable && result.nextAvailable.length ? result.nextAvailable[0] : null;
      answer = `Not on that day: ${result.reason}`;
      if (next) {
        answer += ` Next free pickup: ${next.pickupDateText}, due back ${next.dueDateText}.`;
        context.pickupDate = next.pickupDate;
      } else {
        context.pickupDate = saturdayISO;
      }
    }
    GuidedTour.addStep(
      "Check a pickup date",
      `website_check_availability { toolId: "tile-saw", pickupDate: "${saturdayISO}" }`,
      `${GuidedTour.formatLong(saturday)}: ${answer}`,
    );
    GuidedTour.state.context.saturdayISO = saturdayISO;
    GuidedTour.scrollToNewest();
  }

  /**
   * Step 3: fill the page's reservation form with the next free pickup.
   */
  static async stepFill() {
    const context = GuidedTour.state.context;
    context.pickupSlot = "10:00-12:00";
    const receipt = await GuidedTour.runAction("fill_reservation_form", {
      toolId: "tile-saw",
      pickupDate: context.pickupDate,
      pickupSlot: context.pickupSlot,
    });
    const result = receipt.result;
    if (!result.ok) {
      GuidedTour.addStep(
        "Fill the reservation form",
        `website_fill_reservation_form { toolId: "tile-saw", pickupDate: "${context.pickupDate}", pickupSlot: "10:00-12:00" }`,
        `The site refused: ${result.reason}`,
      );
      GuidedTour.scrollToNewest();
      return;
    }
    const draft = result.draft;
    GuidedTour.addStep(
      "Fill the reservation form",
      `website_fill_reservation_form { toolId: "tile-saw", pickupDate: "${context.pickupDate}", pickupSlot: "10:00-12:00" }`,
      `The reservation form on this page is now filled in: ${draft.toolName}, pickup ${draft.pickupDateText}, ${draft.pickupSlotLabel}, due back ${draft.dueDateText}. The deposit is ${draft.depositText}, paid at the desk. Nothing is reserved yet.`,
    );
    GuidedTour.scrollToNewest();
  }

  /**
   * Step 4: reserve the tool; the page's own confirmation dialog asks the visitor first.
   */
  static async stepReserve() {
    const context = GuidedTour.state.context;
    // A fresh read supplies the book's current version, as the chat's assistant does.
    const read = await GuidedTour.runAction("get_library_state", {});
    const version = read.result.bookVersion;
    const args = {
      toolId: "tile-saw",
      pickupDate: context.pickupDate,
      pickupSlot: context.pickupSlot,
      name: GuidedTour.SAMPLE.name,
      email: GuidedTour.SAMPLE.email,
      expectedVersion: version,
    };
    const receipt = await GuidedTour.runAction("reserve_tool", args);
    const callText = `website_reserve_tool { toolId: "tile-saw", pickupDate: "${context.pickupDate}", pickupSlot: "${context.pickupSlot}", name: "${GuidedTour.SAMPLE.name}", email: "${GuidedTour.SAMPLE.email}", expectedVersion: ${version} }`;
    if (!receipt) {
      GuidedTour.addStep("Reserve for pickup", callText, "You declined in the confirmation dialog. Nothing was reserved.");
      GuidedTour.scrollToNewest();
      return;
    }
    const result = receipt.result;
    if (!result.ok) {
      GuidedTour.addStep("Reserve for pickup", callText, `The site refused: ${result.reason}`);
      GuidedTour.scrollToNewest();
      return;
    }
    const reservation = result.reservation;
    const code = receipt.slyData ? receipt.slyData.reservation_code : "";
    const step = GuidedTour.addStep(
      "Reserve for pickup",
      callText,
      `Reserved: ${reservation.toolName}, pickup ${reservation.pickupDateText}, ${reservation.pickupSlot}, due back ${reservation.dueDateText}. Deposit ${reservation.depositText} at pickup. The new reservation is in the "Your reservations" list on this page.`,
    );
    const secret = document.createElement("p");
    secret.className = "tour-private";
    secret.textContent = `Private to you: reservation code ${code}. It travels in private context (sly_data), so no AI model call ever sees it. Use it with ${GuidedTour.SAMPLE.email} to cancel.`;
    step.append(secret);
    GuidedTour.scrollToNewest();
  }

  /**
   * Step 5: show the consent card the chat asks before contacting the partner site.
   */
  static async stepPartner() {
    const engine = await GuidedTour.engine();
    const consent = engine.onConsent({
      kind: "network",
      peerLabel: "Alder Bay Repair Café",
      peerOrigin: "alderbay-repair.netlify.app",
      requestText: "My table lamp has stopped working. Do you repair lamps, and when is your next repair event?",
      est: { totalTokens: 190, costText: null },
    });
    GuidedTour.addStep(
      "Ask a partner site (consent first)",
      "Partner tool → Alder Bay Repair Café (alderbay-repair.netlify.app)",
      "Before the chat contacts another site, it asks you on this card, shown in the chat below. Choose Allow or Decline on the card.",
    );
    const decision = await consent;
    const message = decision === "decline"
      ? "You declined. Nothing was sent to the Repair Café, and the assistant would say so and carry on."
      : "You allowed the contact. In the live chat on your own AI key, the Repair Café's own agent network now loads from its public JSON files and runs in this browser on your key. It receives only the request above: no chat history, no private code, and never your key.";
    GuidedTour.addNote(message, "tour-note");
    GuidedTour.scrollToNewest();
  }

  // ---------------------------------------------------------------------------
  // Drawing helpers
  // ---------------------------------------------------------------------------

  /**
   * Add one step block to the tour log.
   *
   * :param title: The step's heading.
   * :param call: The tool call the tour made.
   * :param text: What the site answered.
   * :return: The step element, for extra content.
   */
  static addStep(title, call, text) {
    const log = document.getElementById("tour-log");
    const item = document.createElement("li");
    item.className = "tour-step";
    const tag = document.createElement("p");
    tag.className = "tour-tag";
    tag.textContent = `Step ${GuidedTour.state.index} · AI tool call`;
    const heading = document.createElement("h4");
    heading.textContent = title;
    const code = document.createElement("p");
    code.className = "tour-call";
    code.textContent = call;
    const body = document.createElement("p");
    body.className = "tour-answer";
    body.textContent = text;
    item.append(tag, heading, code, body);
    log.append(item);
    return item;
  }

  /**
   * Add a plain note to the tour log.
   *
   * :param text: The note.
   * :param className: Its CSS class.
   */
  static addNote(text, className) {
    const log = document.getElementById("tour-log");
    const item = document.createElement("li");
    item.className = `tour-step ${className}`;
    const body = document.createElement("p");
    body.textContent = text;
    item.append(body);
    log.append(item);
  }

  /**
   * Bring the newest tour step into view.
   */
  static scrollToNewest() {
    const log = document.getElementById("tour-log");
    if (log && typeof log.lastElementChild?.scrollIntoView === "function") {
      log.lastElementChild.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  /**
   * The first date after today that falls on a weekday.
   *
   * :param today: Today's Date at local midnight.
   * :param weekday: A Date.getDay() number, 0 to 6.
   * :return: The Date.
   */
  static nextWeekday(today, weekday) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    for (let i = 0; i < 8; i += 1) {
      day.setDate(day.getDate() + 1);
      if (day.getDay() === weekday) {
        return new Date(day.getTime());
      }
    }
    return day;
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
   * Format a Date like the site does, such as "Sat, Dec 20, 2026".
   *
   * :param date: The Date.
   * :return: The readable date.
   */
  static formatLong(date) {
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${weekdays[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }
}

if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => GuidedTour.init());
  } else {
    GuidedTour.init();
  }
}
