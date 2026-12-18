// The lending rules and the reservation book.
//
// This module is plain JavaScript with no DOM access: the page, the site actions and the
// action bridge all run these same rules. A ReservationBook keeps the reservations made
// in one tab (a fresh book is a fresh page). Dates are local calendar dates written as
// YYYY-MM-DD.

import { LibraryData } from "./library-data.js";

/**
 * Holds and checks reservations for the Library of Things.
 */
export class ReservationBook {
  /**
   * Day names and month names for the readable date the model and the page both show.
   */
  static WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  static MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  /**
   * Characters for reservation codes. No 0/O or 1/I, so a code read aloud is not misheard.
   */
  static CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  /**
   * Create a book with the site's fixed holds, its maintenance window and the sample
   * reservation.
   *
   * :param options: Optional {now} clock returning a Date; defaults to the real clock,
   *   or to globalThis.__ALDERBAY_NOW__ when a test pins the date.
   */
  constructor(options = {}) {
    this.now = options.now || ReservationBook.clock;
    this.version = 1;
    this.reservations = [];
    this.seedDemoReservation();
  }

  /**
   * The current time. Tests pin it by setting globalThis.__ALDERBAY_NOW__ to an ISO
   * date-time string before the page loads.
   *
   * :return: A Date.
   */
  static clock() {
    if (typeof globalThis !== "undefined" && typeof globalThis.__ALDERBAY_NOW__ === "string") {
      const pinned = new Date(globalThis.__ALDERBAY_NOW__);
      if (!Number.isNaN(pinned.getTime())) {
        return pinned;
      }
    }
    return new Date();
  }

  // ---------------------------------------------------------------------------
  // Calendar helpers
  // ---------------------------------------------------------------------------

  /**
   * Midnight at the start of a date's day, in local time.
   *
   * :param date: A Date.
   * :return: A new Date at 00:00 local time.
   */
  static startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  /**
   * Parse a YYYY-MM-DD string as a local calendar date.
   *
   * :param text: The date string.
   * :return: A Date at local midnight, or null when the text is not a real date.
   */
  static parseDate(text) {
    if (typeof text !== "string") {
      return null;
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
    if (!match) {
      return null;
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return null;
    }
    return date;
  }

  /**
   * Format a Date as YYYY-MM-DD.
   *
   * :param date: The Date.
   * :return: The ISO calendar date.
   */
  static toISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * Add whole days to a Date.
   *
   * :param date: The Date.
   * :param days: Days to add; may be negative.
   * :return: A new Date.
   */
  static addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  /**
   * A readable date with its weekday, such as "Sat, Dec 19, 2026".
   *
   * :param date: The Date.
   * :return: The readable date.
   */
  static formatLong(date) {
    const weekday = ReservationBook.WEEKDAYS[date.getDay()];
    const month = ReservationBook.MONTHS[date.getMonth()];
    return `${weekday}, ${month} ${date.getDate()}, ${date.getFullYear()}`;
  }

  /**
   * Tell whether the library is open on a date.
   *
   * :param date: The Date.
   * :return: True on Tuesday to Saturday.
   */
  static isOpen(date) {
    return LibraryData.OPEN_WEEKDAYS.includes(date.getDay());
  }

  /**
   * The first open day on or after a date.
   *
   * :param date: The Date.
   * :return: A Date at local midnight.
   */
  static nextOpenDay(date) {
    let day = ReservationBook.startOfDay(date);
    while (!ReservationBook.isOpen(day)) {
      day = ReservationBook.addDays(day, 1);
    }
    return day;
  }

  /**
   * The first pickup date a visitor may choose: tomorrow, or the next open day after it.
   *
   * :return: A Date.
   */
  firstPickupDate() {
    return ReservationBook.nextOpenDay(ReservationBook.addDays(this.today(), 1));
  }

  /**
   * The last pickup date a visitor may choose.
   *
   * :return: A Date.
   */
  lastPickupDate() {
    return ReservationBook.addDays(this.today(), LibraryData.BOOKING_WINDOW.latestDaysAhead);
  }

  /**
   * Today's date at local midnight, from the clock at the moment of the call.
   *
   * :return: A Date.
   */
  today() {
    return ReservationBook.startOfDay(this.now());
  }

  // ---------------------------------------------------------------------------
  // Tools, holds and availability
  // ---------------------------------------------------------------------------

  /**
   * Find a tool in the catalog.
   *
   * :param toolId: The tool id.
   * :return: The tool, or null.
   */
  tool(toolId) {
    return LibraryData.tool(toolId);
  }

  /**
   * The pickup slots offered on a date.
   *
   * :param date: The pickup Date.
   * :return: The slots whose weekdays include this date's weekday.
   */
  static slotsFor(date) {
    return LibraryData.PICKUP_SLOTS.filter((slot) => slot.weekdays.includes(date.getDay()));
  }

  /**
   * Find a pickup slot by its value.
   *
   * :param value: The slot value, such as "10:00-12:00".
   * :return: The slot, or null.
   */
  static slot(value) {
    return LibraryData.PICKUP_SLOTS.find((slot) => slot.value === value) || null;
  }

  /**
   * The date a loan picked up on a date is due back: the pickup date plus the tool's
   * loan days, moved to the next open day when that day is closed.
   *
   * :param tool: The tool.
   * @param pickupDate: The pickup Date.
   * @return: The due Date.
   */
  dueDateFor(tool, pickupDate) {
    return ReservationBook.nextOpenDay(ReservationBook.addDays(pickupDate, tool.loanDays));
  }

  /**
   * Every block that keeps a tool out of the cupboard: other members' holds, a service
   * window and active reservations. Ranges are inclusive.
   *
   * :param toolId: The tool id.
   * :param ignoreCode: A reservation code to leave out, such as when re-checking one.
   * :return: A list of {from, to, kind, reason, code}.
   */
  blocksFor(toolId, ignoreCode = null) {
    const today = this.today();
    const blocks = [];
    for (const hold of LibraryData.SEED_HOLDS) {
      if (hold.toolId === toolId) {
        blocks.push({
          from: ReservationBook.addDays(today, hold.startOffset),
          to: ReservationBook.addDays(today, hold.endOffset),
          kind: "hold",
        });
      }
    }
    for (const service of LibraryData.MAINTENANCE) {
      if (service.toolId === toolId) {
        blocks.push({
          from: ReservationBook.addDays(today, service.startOffset),
          to: ReservationBook.addDays(today, service.endOffset),
          kind: "maintenance",
          reason: service.reason,
        });
      }
    }
    for (const reservation of this.reservations) {
      if (reservation.toolId !== toolId || reservation.status !== "reserved") {
        continue;
      }
      if (ignoreCode && reservation.code === ignoreCode) {
        continue;
      }
      blocks.push({
        from: ReservationBook.parseDate(reservation.pickupDate),
        to: ReservationBook.parseDate(reservation.dueDate),
        kind: "reservation",
        code: reservation.code,
      });
    }
    return blocks;
  }

  /**
   * Find the first block that overlaps a loan starting on a date.
   *
   * :param tool: The tool.
   * :param pickupDate: The pickup Date.
   * :param ignoreCode: A reservation code to leave out.
   * :return: {block, due} or null when the tool is free for that loan.
   */
  conflictFor(tool, pickupDate, ignoreCode = null) {
    const due = this.dueDateFor(tool, pickupDate);
    for (const block of this.blocksFor(tool.id, ignoreCode)) {
      if (block.from.getTime() <= due.getTime() && pickupDate.getTime() <= block.to.getTime()) {
        return { block, due };
      }
    }
    return null;
  }

  /**
   * The next pickup dates on which a tool would be free, after a given date.
   *
   * :param tool: The tool.
   * :param afterDate: A Date; search starts the day after it.
   * :param count: How many dates to return at most.
   * :return: A list of Dates.
   */
  nextAvailableDates(tool, afterDate, count = 3) {
    const found = [];
    const last = this.lastPickupDate();
    for (let i = 1; i <= 60 && found.length < count; i += 1) {
      const day = ReservationBook.addDays(afterDate, i);
      if (day.getTime() > last.getTime()) {
        break;
      }
      if (!ReservationBook.isOpen(day)) {
        continue;
      }
      if (this.conflictFor(tool, day)) {
        continue;
      }
      found.push(day);
    }
    return found;
  }

  /**
   * Explain why a block keeps a tool out, without saying who holds it.
   *
   * :param tool: The tool.
   * @param block: The block from conflictFor.
   * @return: One plain sentence.
   */
  static blockReason(tool, block) {
    if (block.kind === "maintenance") {
      return `${tool.name} is away for ${block.reason} until ${ReservationBook.formatLong(block.to)}.`;
    }
    return `${tool.name} is already booked from ${ReservationBook.formatLong(block.from)} to ${ReservationBook.formatLong(block.to)}.`;
  }

  // ---------------------------------------------------------------------------
  // Validation shared by the reads and the writes
  // ---------------------------------------------------------------------------

  /**
   * Check a tool id.
   *
   * :param toolId: The id given.
   * :return: {ok: true, tool} or a refusal.
   */
  checkTool(toolId) {
    const tool = this.tool(toolId);
    if (!tool) {
      return {
        ok: false,
        field: "toolId",
        reason: `We do not lend a tool with the id "${toolId}". Read the catalog with website_get_library_state for real ids.`,
      };
    }
    return { ok: true, tool };
  }

  /**
   * Check a pickup date against the rules: a real date, in the booking window, on an
   * open day.
   *
   * :param text: The date as YYYY-MM-DD.
   * :return: {ok: true, date} or a refusal.
   */
  checkPickupDate(text) {
    const date = ReservationBook.parseDate(text);
    if (!date) {
      return {
        ok: false,
        field: "pickupDate",
        reason: "Please give the pickup date as YYYY-MM-DD.",
      };
    }
    const first = this.firstPickupDate();
    const last = this.lastPickupDate();
    if (date.getTime() < first.getTime()) {
      return {
        ok: false,
        field: "pickupDate",
        reason: `Pickup dates start on ${ReservationBook.formatLong(first)}. Same-day pickups are first come, first served at the desk.`,
      };
    }
    if (date.getTime() > last.getTime()) {
      return {
        ok: false,
        field: "pickupDate",
        reason: `We take reservations up to 30 days ahead, the last date being ${ReservationBook.formatLong(last)}.`,
      };
    }
    if (!ReservationBook.isOpen(date)) {
      return {
        ok: false,
        field: "pickupDate",
        reason: `The library is closed on Sundays and Mondays, so ${ReservationBook.formatLong(date)} is not a pickup day.`,
      };
    }
    return { ok: true, date };
  }

  /**
   * Check a pickup slot against the pickup date.
   *
   * :param value: The slot value.
   * :param pickupDate: The pickup Date.
   * :return: {ok: true, slot} or a refusal.
   */
  static checkSlot(value, pickupDate) {
    const slot = ReservationBook.slot(value);
    if (!slot) {
      const values = LibraryData.PICKUP_SLOTS.map((item) => item.value).join(", ");
      return {
        ok: false,
        field: "pickupSlot",
        reason: `Please choose a pickup slot from the list: ${values}.`,
      };
    }
    if (!slot.weekdays.includes(pickupDate.getDay())) {
      return {
        ok: false,
        field: "pickupSlot",
        reason: `${slot.label} is offered on Thursdays only.`,
      };
    }
    return { ok: true, slot };
  }

  /**
   * Check the borrower's details.
   *
   * :param args: The arguments with name, email and optional phone.
   * :return: {ok: true, details} or a refusal. Details are trimmed.
   */
  static checkBorrower(args) {
    const name = typeof args.name === "string" ? args.name.trim() : "";
    if (!name) {
      return { ok: false, field: "name", reason: "Please give the name the reservation is for." };
    }
    const email = typeof args.email === "string" ? args.email.trim() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return {
        ok: false,
        field: "email",
        reason: "Please give an email address like name@example.com, so the desk can contact you about the reservation.",
      };
    }
    const phone = typeof args.phone === "string" ? args.phone.trim() : "";
    if (phone && !/^[0-9+()\-.\s]{5,20}$/.test(phone)) {
      return {
        ok: false,
        field: "phone",
        reason: "Please give a phone number of 5 to 20 characters using digits, spaces, +, - or brackets, or leave it out.",
      };
    }
    return { ok: true, details: { name, email, phone } };
  }

  // ---------------------------------------------------------------------------
  // Reads
  // ---------------------------------------------------------------------------

  /**
   * Say whether a tool is free for a loan picked up on a date. Changes nothing.
   *
   * :param toolId: The tool id.
   * :param pickupDateText: The pickup date as YYYY-MM-DD.
   * :return: The availability, or {ok: false, reason, field} when the date or id breaks a rule.
   */
  checkAvailability(toolId, pickupDateText) {
    const toolCheck = this.checkTool(toolId);
    if (!toolCheck.ok) {
      return toolCheck;
    }
    const tool = toolCheck.tool;
    const dateCheck = this.checkPickupDate(pickupDateText);
    if (!dateCheck.ok) {
      return dateCheck;
    }
    const pickup = dateCheck.date;
    const due = this.dueDateFor(tool, pickup);
    const conflict = this.conflictFor(tool, pickup);
    const result = {
      ok: true,
      toolId: tool.id,
      toolName: tool.name,
      pickupDate: ReservationBook.toISO(pickup),
      pickupDateText: ReservationBook.formatLong(pickup),
      pickupSlots: ReservationBook.slotsFor(pickup).map((slot) => slot.value),
      dueDate: ReservationBook.toISO(due),
      dueDateText: ReservationBook.formatLong(due),
      loanDays: tool.loanDays,
      deposit: tool.deposit,
      depositText: LibraryData.money(tool.deposit),
      replacementCostText: LibraryData.money(tool.replacement),
      briefingRequired: tool.briefing,
      available: !conflict,
    };
    if (conflict) {
      result.reason = ReservationBook.blockReason(tool, conflict.block);
      result.nextAvailable = this.nextAvailableDates(tool, pickup, 3).map((day) => ({
        pickupDate: ReservationBook.toISO(day),
        pickupDateText: ReservationBook.formatLong(day),
        dueDate: ReservationBook.toISO(this.dueDateFor(tool, day)),
        dueDateText: ReservationBook.formatLong(this.dueDateFor(tool, day)),
      }));
    }
    return result;
  }

  /**
   * A plain description of a reservation that a model or a partner may see: never the
   * code, and never another borrower's email.
   *
   * :param reservation: The stored reservation.
   * :return: The description.
   */
  static describe(reservation) {
    const tool = LibraryData.tool(reservation.toolId);
    return {
      toolId: reservation.toolId,
      toolName: tool ? tool.name : reservation.toolId,
      pickupDate: reservation.pickupDate,
      pickupDateText: ReservationBook.formatLong(ReservationBook.parseDate(reservation.pickupDate)),
      pickupSlot: reservation.pickupSlot,
      dueDate: reservation.dueDate,
      dueDateText: ReservationBook.formatLong(ReservationBook.parseDate(reservation.dueDate)),
      depositText: tool ? LibraryData.money(tool.deposit) : "",
      briefingRequired: tool ? tool.briefing : false,
      status: reservation.status,
    };
  }

  /**
   * The state a fresh page and the assistant read: today, the catalog, the pickup window
   * and the rules. It holds no personal data.
   *
   * :return: Plain JSON data.
   */
  publicState() {
    const today = this.today();
    const first = this.firstPickupDate();
    const last = this.lastPickupDate();
    return {
      site: LibraryData.ORG.name,
      today: {
        iso: ReservationBook.toISO(today),
        text: ReservationBook.formatLong(today),
        weekday: ReservationBook.WEEKDAYS[today.getDay()],
      },
      tools: LibraryData.TOOLS.map((tool) => ({
        id: tool.id,
        name: tool.name,
        category: tool.category,
        loanDays: tool.loanDays,
        deposit: tool.deposit,
        depositText: LibraryData.money(tool.deposit),
        replacementCostText: LibraryData.money(tool.replacement),
        briefing: tool.briefing,
        summary: tool.summary,
        includes: tool.includes,
        note: tool.note,
      })),
      pickup: {
        firstDate: ReservationBook.toISO(first),
        firstDateText: ReservationBook.formatLong(first),
        lastDate: ReservationBook.toISO(last),
        lastDateText: ReservationBook.formatLong(last),
        slots: LibraryData.PICKUP_SLOTS.map((slot) => ({
          value: slot.value,
          label: slot.label,
          weekdays: slot.weekdays.map((day) => ReservationBook.WEEKDAYS[day]),
        })),
      },
      hours: LibraryData.HOURS,
      policies: LibraryData.POLICIES,
      fees: {
        latePerDayText: `${LibraryData.FEES.latePerDay} dollars per day per tool`,
      },
      borrowerRules: {
        adultsOnly: true,
        joinAtDesk: "First-time borrowers join free at the desk with photo ID and proof of address.",
        maxActivePerEmail: LibraryData.BOOKING_WINDOW.maxActivePerEmail,
      },
      org: {
        name: LibraryData.ORG.name,
        address: LibraryData.ORG.address,
        phone: LibraryData.ORG.phone,
        email: LibraryData.ORG.email,
        about: LibraryData.ORG.about,
      },
      partner: {
        name: LibraryData.PARTNER.name,
        url: LibraryData.PARTNER.pageUrl,
        about: LibraryData.PARTNER.about,
      },
      demoNote: LibraryData.DEMO_NOTE,
    };
  }

  /**
   * The state the page's own assistant reads, on top of the public state: the
   * reservation book's version, and the reservations held in this tab (without codes).
   *
   * :return: Plain JSON data.
   */
  state() {
    return {
      ...this.publicState(),
      bookVersion: this.version,
      reservationsInThisTab: this.reservations
        .filter((reservation) => !reservation.demo)
        .map((reservation) => ReservationBook.describe(reservation)),
      demoReservation: {
        code: LibraryData.DEMO_RESERVATION.code,
        email: LibraryData.DEMO_RESERVATION.email,
        note: "A sample reservation kept for trying the cancel flow. Cancel it with the code and email together.",
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Writes
  // ---------------------------------------------------------------------------

  /**
   * The whole read-only check a reservation must pass, including the borrower's
   * details and whether the book changed since the page was read.
   *
   * :param args: {toolId, pickupDate, pickupSlot, name, email, phone?, expectedVersion}.
   * :return: {ok: true, details} or a refusal {ok: false, reason, field}.
   */
  checkReservation(args) {
    const toolCheck = this.checkTool(args.toolId);
    if (!toolCheck.ok) {
      return toolCheck;
    }
    const tool = toolCheck.tool;
    const dateCheck = this.checkPickupDate(args.pickupDate);
    if (!dateCheck.ok) {
      return dateCheck;
    }
    const pickup = dateCheck.date;
    const slotCheck = ReservationBook.checkSlot(args.pickupSlot, pickup);
    if (!slotCheck.ok) {
      return slotCheck;
    }
    const slot = slotCheck.slot;
    const borrower = ReservationBook.checkBorrower(args);
    if (!borrower.ok) {
      return borrower;
    }
    if (args.expectedVersion !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: "The reservation book changed since this page was last read. Call website_get_library_state again and use its new bookVersion before reserving.",
      };
    }
    const due = this.dueDateFor(tool, pickup);
    const conflict = this.conflictFor(tool, pickup);
    if (conflict) {
      const next = this.nextAvailableDates(tool, pickup, 3)
        .map((day) => ReservationBook.formatLong(day))
        .join("; ");
      return {
        ok: false,
        field: "pickupDate",
        reason: `${ReservationBook.blockReason(tool, conflict.block)}${next ? ` Next free pickup dates: ${next}.` : ""}`,
      };
    }
    const emailKey = borrower.details.email.toLowerCase();
    const active = this.reservations.filter(
      (reservation) => reservation.status === "reserved"
        && reservation.email.toLowerCase() === emailKey,
    );
    if (active.length >= LibraryData.BOOKING_WINDOW.maxActivePerEmail) {
      return {
        ok: false,
        field: "email",
        reason: `This email already holds ${LibraryData.BOOKING_WINDOW.maxActivePerEmail} active reservations, the most one borrower can hold at a time.`,
      };
    }
    for (const reservation of active) {
      if (reservation.toolId !== tool.id) {
        continue;
      }
      const from = ReservationBook.parseDate(reservation.pickupDate);
      const to = ReservationBook.parseDate(reservation.dueDate);
      if (from.getTime() <= due.getTime() && pickup.getTime() <= to.getTime()) {
        return {
          ok: false,
          field: "pickupDate",
          reason: `This email already has a reservation for the ${tool.name} from ${ReservationBook.formatLong(from)} to ${ReservationBook.formatLong(to)}.`,
        };
      }
    }
    return {
      ok: true,
      details: {
        toolId: tool.id,
        toolName: tool.name,
        pickupDate: ReservationBook.toISO(pickup),
        pickupDateText: ReservationBook.formatLong(pickup),
        pickupSlot: slot.value,
        pickupSlotLabel: slot.label,
        dueDate: ReservationBook.toISO(due),
        dueDateText: ReservationBook.formatLong(due),
        loanDays: tool.loanDays,
        deposit: tool.deposit,
        depositText: LibraryData.money(tool.deposit),
        replacementCostText: LibraryData.money(tool.replacement),
        briefingRequired: tool.briefing,
        name: borrower.details.name,
        email: borrower.details.email,
        phone: borrower.details.phone,
      },
    };
  }

  /**
   * Make a new reservation code that is not already in the book.
   *
   * :return: The code, such as "AB-7K2Q".
   */
  newCode() {
    const taken = new Set(this.reservations.map((reservation) => reservation.code));
    for (let attempt = 0; attempt < 50; attempt += 1) {
      let tail = "";
      for (let i = 0; i < 4; i += 1) {
        const index = Math.floor(Math.random() * ReservationBook.CODE_CHARS.length);
        tail += ReservationBook.CODE_CHARS[index];
      }
      const code = `AB-${tail}`;
      if (!taken.has(code)) {
        return code;
      }
    }
    throw new Error("Could not make a unique reservation code.");
  }

  /**
   * Reserve a tool. Returns the receipt the model reads, with the reservation code kept
   * apart in sly_data so no model call ever sees it.
   *
   * :param args: The validated arguments.
   * :return: {ok: true, reservation, sly_data: {reservation_code}} or a refusal.
   */
  reserve(args) {
    const check = this.checkReservation(args);
    if (!check.ok) {
      return check;
    }
    const details = check.details;
    const code = this.newCode();
    const reservation = {
      code,
      toolId: details.toolId,
      pickupDate: details.pickupDate,
      pickupSlot: details.pickupSlot,
      dueDate: details.dueDate,
      name: details.name,
      email: details.email,
      phone: details.phone,
      status: "reserved",
      demo: false,
    };
    this.reservations.push(reservation);
    this.version += 1;
    return {
      ok: true,
      reservation: {
        ...ReservationBook.describe(reservation),
        name: details.name,
        email: details.email,
        phone: details.phone,
        codeShownOnPage: true,
        codeNote: "The reservation code is shown in the page's 'Your reservations' list and in a private note to the visitor. Do not ask for it or guess it.",
      },
      sly_data: { reservation_code: code },
    };
  }

  /**
   * The moment a reservation's pickup slot begins.
   *
   * :param reservation: The stored reservation.
   * :return: A Date.
   */
  pickupStart(reservation) {
    const date = ReservationBook.parseDate(reservation.pickupDate);
    const match = /^(\d{2}):(\d{2})/.exec(reservation.pickupSlot);
    const hour = match ? Number(match[1]) : 10;
    const minute = match ? Number(match[2]) : 0;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute);
  }

  /**
   * Find an active reservation by its code and the email on it. Changes nothing.
   *
   * :param args: {code, email}.
   * :return: {ok: true, details} or a refusal.
   */
  checkCancellation(args) {
    const code = typeof args.code === "string" ? args.code.trim().toUpperCase() : "";
    const email = typeof args.email === "string" ? args.email.trim().toLowerCase() : "";
    if (!code) {
      return { ok: false, field: "code", reason: "Please give the reservation code, such as AB-7K2Q." };
    }
    if (!email) {
      return { ok: false, field: "email", reason: "Please give the email address on the reservation." };
    }
    const reservation = this.reservations.find(
      (item) => item.code === code && item.email.toLowerCase() === email && item.status === "reserved",
    );
    if (!reservation) {
      return {
        ok: false,
        field: "code",
        reason: "No active reservation matches that code and email. Check the code on the page's 'Your reservations' list.",
      };
    }
    if (this.now().getTime() >= this.pickupStart(reservation).getTime()) {
      return {
        ok: false,
        field: "code",
        reason: `The pickup slot for ${reservation.code} has already started, so it can no longer be cancelled here. Please call the desk on ${LibraryData.ORG.phone}.`,
      };
    }
    return {
      ok: true,
      details: {
        ...ReservationBook.describe(reservation),
        name: reservation.name,
        email: reservation.email,
      },
    };
  }

  /**
   * Cancel a reservation.
   *
   * :param args: {code, email}.
   * :return: {ok: true, reservation} or a refusal.
   */
  cancel(args) {
    const check = this.checkCancellation(args);
    if (!check.ok) {
      return check;
    }
    const code = args.code.trim().toUpperCase();
    const reservation = this.reservations.find((item) => item.code === code);
    reservation.status = "cancelled";
    this.version += 1;
    return {
      ok: true,
      reservation: {
        ...ReservationBook.describe(reservation),
        name: reservation.name,
        freed: "The tool's dates are now open to other borrowers.",
      },
    };
  }

  // ---------------------------------------------------------------------------
  // The sample reservation
  // ---------------------------------------------------------------------------

  /**
   * Add the documented sample reservation so the cancel flow can be tried.
   */
  seedDemoReservation() {
    const demo = LibraryData.DEMO_RESERVATION;
    const tool = LibraryData.tool(demo.toolId);
    const pickup = ReservationBook.nextOpenDay(ReservationBook.addDays(this.today(), demo.pickupOffset));
    this.reservations.push({
      code: demo.code,
      toolId: demo.toolId,
      pickupDate: ReservationBook.toISO(pickup),
      pickupSlot: demo.pickupSlot,
      dueDate: ReservationBook.toISO(this.dueDateFor(tool, pickup)),
      name: demo.name,
      email: demo.email,
      phone: "",
      status: "reserved",
      demo: true,
    });
  }

  /**
   * The reservations made in this tab, for the page's "Your reservations" list. Each
   * entry includes its code: the page shows it to the visitor, who owns the reservation.
   *
   * :return: A list of reservation entries for the page.
   */
  pageReservations() {
    return this.reservations
      .filter((reservation) => !reservation.demo)
      .map((reservation) => {
        const tool = LibraryData.tool(reservation.toolId);
        return {
          code: reservation.code,
          toolName: tool ? tool.name : reservation.toolId,
          pickupDateText: ReservationBook.formatLong(ReservationBook.parseDate(reservation.pickupDate)),
          pickupSlot: reservation.pickupSlot,
          dueDateText: ReservationBook.formatLong(ReservationBook.parseDate(reservation.dueDate)),
          status: reservation.status,
        };
      });
  }
}
