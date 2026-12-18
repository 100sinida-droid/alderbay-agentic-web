// Alder Bay Library of Things page: the catalog, the date checker, the reservation form
// and the visitor's reservations.
//
// The page's own buttons and form, and the assistant (site-actions.js and site.js), call
// the same methods on App.page, so both follow one set of lending rules.
//
// One instance, App.page, exists per page. Its operations check their whole input first,
// refuse by returning {ok: false, reason, field} and change nothing then. Focus moves and
// form resets stay in the page's own handlers, so the assistant never moves focus or
// erases what the visitor typed.

import { LibraryData } from "./js/library-data.js";
import { ReservationBook } from "./js/reservation-book.js";

/**
 * Runs the Library of Things page and keeps its state in page memory.
 */
export class App {
  /**
   * The page object, once the page has loaded. Tests and the assistant import it.
   */
  static page = null;

  /**
   * Build the page object and draw the page.
   *
   * :param options: Optional {book} to use a prepared reservation book.
   */
  constructor(options = {}) {
    this.book = options.book || new ReservationBook({ now: () => new Date() });
    this.draft = null;
    this.lastCheck = null;
    this.bindElements();
    this.renderStatic();
    this.bindEvents();
    this.setDefaultPickupDate();
    this.renderSummary();
    this.renderReservations();
  }

  /**
   * Find the elements the page draws into and reads from.
   */
  bindElements() {
    const byId = (id) => document.getElementById(id);
    this.el = {
      toolList: byId("tool-list"),
      toolCount: byId("tool-count"),
      hoursList: byId("hours-list"),
      policyList: byId("policy-list"),
      orgFacts: byId("org-facts"),
      partnerName: byId("partner-name"),
      partnerAbout: byId("partner-about"),
      partnerLink: byId("partner-link"),
      demoNote: byId("demo-note"),
      availTool: byId("avail-tool"),
      availDate: byId("avail-date"),
      availCheck: byId("avail-check"),
      availResult: byId("avail-result"),
      form: byId("res-form"),
      toolSelect: byId("res-tool"),
      dateInput: byId("res-date"),
      slotSelect: byId("res-slot"),
      nameInput: byId("res-name"),
      emailInput: byId("res-email"),
      phoneInput: byId("res-phone"),
      reserveButton: byId("reserve-button"),
      message: byId("res-form-message"),
      summary: byId("res-summary"),
      reservationsList: byId("reservations-list"),
      reservationsEmpty: byId("reservations-empty"),
    };
  }

  /**
   * Draw the parts of the page that come from the site's data: the catalog, hours, rules
   * and contact details.
   */
  renderStatic() {
    this.el.demoNote.textContent = LibraryData.DEMO_NOTE;
    this.el.toolCount.textContent = `${LibraryData.TOOLS.length} tools to borrow`;
    this.el.partnerName.textContent = LibraryData.PARTNER.name;
    this.el.partnerAbout.textContent = LibraryData.PARTNER.about;
    this.el.partnerLink.setAttribute("href", LibraryData.PARTNER.pageUrl);
    this.el.partnerLink.textContent = `${LibraryData.PARTNER.name} website`;

    // Contact facts.
    this.el.orgFacts.replaceChildren();
    for (const line of [
      `${LibraryData.ORG.name} · ${LibraryData.ORG.address}`,
      `Phone ${LibraryData.ORG.phone} · ${LibraryData.ORG.email}`,
      LibraryData.ORG.about,
    ]) {
      const item = document.createElement("p");
      item.textContent = line;
      this.el.orgFacts.append(item);
    }

    // Opening hours.
    this.el.hoursList.replaceChildren();
    for (const row of LibraryData.HOURS) {
      const item = document.createElement("li");
      item.textContent = `${row.days}: ${row.hours}`;
      this.el.hoursList.append(item);
    }

    // Lending rules.
    this.el.policyList.replaceChildren();
    for (const policy of LibraryData.POLICIES) {
      const item = document.createElement("li");
      const heading = document.createElement("strong");
      heading.textContent = policy.title;
      const text = document.createElement("span");
      text.textContent = ` ${policy.text}`;
      item.append(heading, text);
      this.el.policyList.append(item);
    }

    // Tool selectors: the catalog cards' checker, and the reservation form. Each select
    // gets its own option elements.
    this.el.availTool.replaceChildren(...App.options(LibraryData.TOOLS.map((tool) => [tool.id, tool.name])));
    this.el.toolSelect.replaceChildren(...App.options(LibraryData.TOOLS.map((tool) => [tool.id, tool.name])));

    // Pickup slots. The Thursday-only slot is refused by the rules on other days.
    this.el.slotSelect.replaceChildren(...App.options(LibraryData.PICKUP_SLOTS.map((slot) => [
      slot.value,
      slot.weekdays.length < 5 ? `${slot.label} (Thursdays only)` : slot.label,
    ])));

    // The catalog cards.
    this.el.toolList.replaceChildren();
    for (const tool of LibraryData.TOOLS) {
      this.el.toolList.append(this.toolCard(tool));
    }
  }

  /**
   * Build option elements for a select.
   *
   * :param pairs: A list of [value, label] pairs.
   * :return: The new option elements.
   */
  static options(pairs) {
    const options = [];
    for (const [value, label] of pairs) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      options.push(option);
    }
    return options;
  }

  /**
   * Build one catalog card.
   *
   * :param tool: The tool from LibraryData.TOOLS.
   * :return: The article element.
   */
  toolCard(tool) {
    const card = document.createElement("article");
    card.className = "tool-card";
    card.setAttribute("data-tool", tool.id);

    const category = document.createElement("p");
    category.className = "tool-category";
    category.textContent = tool.category;

    const heading = document.createElement("h3");
    heading.textContent = tool.name;

    const summary = document.createElement("p");
    summary.className = "tool-summary";
    summary.textContent = tool.summary;

    const terms = document.createElement("p");
    terms.className = "tool-terms";
    terms.textContent = `${tool.loanDays}-day loan · ${LibraryData.money(tool.deposit)} deposit${tool.briefing ? " · safety briefing" : ""}`;

    const includes = document.createElement("p");
    includes.className = "tool-includes";
    includes.textContent = `Includes: ${tool.includes}`;

    const note = document.createElement("p");
    note.className = "tool-note";
    note.textContent = tool.note;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "tool-check";
    button.textContent = "Check dates";
    button.addEventListener("click", () => this.onCardCheck(tool.id));

    card.append(category, heading, summary, terms, includes, note, button);
    return card;
  }

  /**
   * Wire the page's own form, checker and inputs.
   */
  bindEvents() {
    this.el.form.addEventListener("submit", this.onFormSubmit.bind(this));
    this.el.availCheck.addEventListener("click", this.onCheckClick.bind(this));
    const clear = () => this.clearMessage();
    this.el.toolSelect.addEventListener("input", clear);
    this.el.dateInput.addEventListener("input", clear);
    this.el.slotSelect.addEventListener("input", clear);
    this.el.nameInput.addEventListener("input", clear);
    this.el.emailInput.addEventListener("input", clear);
    this.el.phoneInput.addEventListener("input", clear);
  }

  /**
   * Prefill the date inputs with the first pickup date a visitor may choose, and set
   * the date inputs' allowed range.
   */
  setDefaultPickupDate() {
    const first = ReservationBook.toISO(this.book.firstPickupDate());
    const last = ReservationBook.toISO(this.book.lastPickupDate());
    for (const input of [this.el.availDate, this.el.dateInput]) {
      input.setAttribute("min", first);
      input.setAttribute("max", last);
      if (!input.value) {
        input.value = first;
      }
    }
  }

  /**
   * Clear the form's message. Called when the visitor edits the form.
   */
  clearMessage() {
    this.el.message.textContent = "";
    for (const field of [this.el.toolSelect, this.el.dateInput, this.el.slotSelect, this.el.nameInput, this.el.emailInput, this.el.phoneInput]) {
      if (typeof field.setCustomValidity === "function") {
        field.setCustomValidity("");
      }
    }
  }

  /**
   * Show a message under the form, and mark the field the site refused when it named one.
   *
   * :param text: The message.
   * :param field: The argument or field name, such as "email", or null.
   */
  showMessage(text, field = null) {
    this.el.message.textContent = text;
    const map = {
      toolId: this.el.toolSelect,
      pickupDate: this.el.dateInput,
      pickupSlot: this.el.slotSelect,
      name: this.el.nameInput,
      email: this.el.emailInput,
      phone: this.el.phoneInput,
    };
    const input = field ? map[field] : null;
    if (input && typeof input.setCustomValidity === "function") {
      input.setCustomValidity(text);
    }
  }

  // ---------------------------------------------------------------------------
  // The page's own handlers
  // ---------------------------------------------------------------------------

  /**
   * A catalog card's "Check dates" button: point the checker at that tool and check the
   * date showing in the checker.
   *
   * :param toolId: The tool the card belongs to.
   */
  onCardCheck(toolId) {
    this.el.availTool.value = toolId;
    if (!this.el.availDate.value) {
      this.el.availDate.value = ReservationBook.toISO(this.book.firstPickupDate());
    }
    this.onCheckClick();
  }

  /**
   * The checker's button: check the chosen tool on the chosen date and show the answer.
   */
  onCheckClick() {
    const result = this.checkAvailability(this.el.availTool.value, this.el.availDate.value);
    this.lastCheck = result;
    this.el.availResult.textContent = App.describeAvailability(result);
  }

  /**
   * Turn an availability result into the sentence the checker shows.
   *
   * :param result: The result from checkAvailability.
   * :return: Plain text.
   */
  static describeAvailability(result) {
    if (!result.ok) {
      return result.reason;
    }
    if (result.available) {
      return `Free for pickup on ${result.pickupDateText}. Due back ${result.dueDateText}. Deposit ${result.depositText} at pickup.`;
    }
    const next = result.nextAvailable && result.nextAvailable.length
      ? ` Next free pickup dates: ${result.nextAvailable.map((day) => `${day.pickupDateText} (due ${day.dueDateText})`).join("; ")}.`
      : " No free pickup dates in the next 30 days.";
    return `${result.reason}${next}`;
  }

  /**
   * The reservation form's submit handler: reserve what the visitor filled in.
   *
   * :param event: The submit event.
   */
  onFormSubmit(event) {
    event.preventDefault();
    const args = {
      toolId: this.el.toolSelect.value,
      pickupDate: this.el.dateInput.value,
      pickupSlot: this.el.slotSelect.value,
      name: this.el.nameInput.value,
      email: this.el.emailInput.value,
      phone: this.el.phoneInput.value,
      expectedVersion: this.book.version,
    };
    const result = this.reserve(args);
    if (result.ok) {
      const code = result.sly_data ? result.sly_data.reservation_code : "";
      this.showMessage(`Reserved: ${result.reservation.toolName}, pickup ${result.reservation.pickupDateText}, ${result.reservation.pickupSlot}. Your code is ${code}.`);
      const order = [
        this.el.toolSelect,
        this.el.dateInput,
        this.el.slotSelect,
        this.el.nameInput,
        this.el.emailInput,
        this.el.phoneInput,
      ];
      for (const field of order) {
        field.setCustomValidity("");
      }
    } else {
      this.showMessage(result.reason, result.field || null);
    }
  }

  // ---------------------------------------------------------------------------
  // Reads (they change nothing)
  // ---------------------------------------------------------------------------

  /**
   * The state the assistant reads: the public state, the reservation book's version and
   * the reservations held in this tab, plus what the page's own checker and form show.
   *
   * :return: Plain JSON data.
   */
  readState() {
    return {
      ...this.book.state(),
      draft: this.draft,
      lastAvailabilityCheck: this.lastCheck,
    };
  }

  /**
   * Check whether a tool is free for a pickup date. Changes nothing on the page.
   *
   * :param toolId: The tool id.
   * :param pickupDate: The pickup date as YYYY-MM-DD.
   * :return: The availability, or a refusal.
   */
  checkAvailability(toolId, pickupDate) {
    return this.book.checkAvailability(toolId, pickupDate);
  }

  /**
   * The whole read-only check a reservation must pass. Used by the confirmation dialog
   * and by the reserve action.
   *
   * :param args: {toolId, pickupDate, pickupSlot, name, email, phone?, expectedVersion}.
   * :return: {ok: true, details} or a refusal.
   */
  checkReservation(args) {
    return this.book.checkReservation(args);
  }

  /**
   * The read-only check a cancellation must pass.
   *
   * :param args: {code, email}.
   * :return: {ok: true, details} or a refusal.
   */
  checkCancellation(args) {
    return this.book.checkCancellation(args);
  }

  // ---------------------------------------------------------------------------
  // Writes and the irreversible actions
  // ---------------------------------------------------------------------------

  /**
   * Fill the reservation form's tool, date and slot so the visitor can finish there.
   * Leaves the visitor's name, email and phone as they are.
   *
   * :param args: {toolId, pickupDate, pickupSlot}.
   * :return: {ok: true, draft, bookVersion} or a refusal that changes nothing.
   */
  fillDraft(args) {
    const toolCheck = this.book.checkTool(args.toolId);
    if (!toolCheck.ok) {
      return toolCheck;
    }
    const tool = toolCheck.tool;
    const dateCheck = this.book.checkPickupDate(args.pickupDate);
    if (!dateCheck.ok) {
      return dateCheck;
    }
    const pickup = dateCheck.date;
    const slotCheck = ReservationBook.checkSlot(args.pickupSlot, pickup);
    if (!slotCheck.ok) {
      return slotCheck;
    }
    const conflict = this.book.conflictFor(tool, pickup);
    if (conflict) {
      const next = this.book.nextAvailableDates(tool, pickup, 3)
        .map((day) => ReservationBook.formatLong(day))
        .join("; ");
      return {
        ok: false,
        field: "pickupDate",
        reason: `${ReservationBook.blockReason(tool, conflict.block)}${next ? ` Next free pickup dates: ${next}.` : ""}`,
      };
    }
    const due = this.book.dueDateFor(tool, pickup);
    this.draft = {
      toolId: tool.id,
      toolName: tool.name,
      pickupDate: ReservationBook.toISO(pickup),
      pickupDateText: ReservationBook.formatLong(pickup),
      pickupSlot: slotCheck.slot.value,
      pickupSlotLabel: slotCheck.slot.label,
      dueDate: ReservationBook.toISO(due),
      dueDateText: ReservationBook.formatLong(due),
      loanDays: tool.loanDays,
      depositText: LibraryData.money(tool.deposit),
      briefingRequired: tool.briefing,
    };
    this.el.toolSelect.value = tool.id;
    this.el.dateInput.value = this.draft.pickupDate;
    this.el.slotSelect.value = this.draft.pickupSlot;
    this.renderSummary();
    return { ok: true, draft: { ...this.draft }, bookVersion: this.book.version };
  }

  /**
   * Reserve a tool for pickup. The part of the receipt the model reads is the returned
   * result without sly_data; the runtime takes sly_data out before the model sees it.
   *
   * :param args: {toolId, pickupDate, pickupSlot, name, email, phone?, expectedVersion}.
   * :return: {ok: true, reservation, slim...} or a refusal.
   */
  reserve(args) {
    const result = this.book.reserve(args);
    if (!result.ok) {
      return result;
    }
    this.draft = null;
    this.renderSummary();
    this.renderReservations();
    this.el.message.textContent = "";
    return result;
  }

  /**
   * Cancel a reservation by its code and the email on it.
   *
   * :param args: {code, email}.
   * :return: {ok: true, reservation} or a refusal.
   */
  cancelReservation(args) {
    const result = this.book.cancel(args);
    if (!result.ok) {
      return result;
    }
    this.renderReservations();
    return result;
  }

  // ---------------------------------------------------------------------------
  // Drawing the dynamic parts
  // ---------------------------------------------------------------------------

  /**
   * Show the reservation currently in the form, or the form's hint.
   */
  renderSummary() {
    if (!this.draft) {
      this.el.summary.textContent = `Pickups run from ${ReservationBook.formatLong(this.book.firstPickupDate())} to ${ReservationBook.formatLong(this.book.lastPickupDate())}, on open days only.`;
      return;
    }
    const draft = this.draft;
    const briefing = draft.briefingRequired ? " · 5-minute safety briefing at pickup" : "";
    this.el.summary.textContent = `${draft.toolName} · pickup ${draft.pickupDateText}, ${draft.pickupSlotLabel} · due back ${draft.dueDateText} · ${draft.depositText} deposit at pickup${briefing}`;
  }

  /**
   * Draw the "Your reservations" list: the reservations made in this tab, with their
   * codes so the visitor has them.
   */
  renderReservations() {
    const entries = this.book.pageReservations();
    this.el.reservationsList.replaceChildren();
    for (const entry of entries) {
      const item = document.createElement("li");
      const status = entry.status === "cancelled" ? "cancelled" : "reserved";
      item.textContent = `${entry.toolName} · pickup ${entry.pickupDateText}, ${entry.pickupSlot} · due back ${entry.dueDateText} · code ${entry.code} · ${status}`;
      item.setAttribute("data-code", entry.code);
      this.el.reservationsList.append(item);
    }
    this.el.reservationsEmpty.hidden = entries.length > 0;
  }
}

// Build the page object when the page is loaded in a browser or in the test's DOM stand-in.
if (typeof document !== "undefined" && document.getElementById("tool-list")) {
  App.page = new App();
}
