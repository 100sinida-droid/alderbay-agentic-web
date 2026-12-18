// The facts the Alder Bay Repair Café page shows and the assistant reads.
//
// Everything here is this site's own data: what the volunteers fix, what they cannot
// fix, what to bring, how an event works and how to help. The page renders its HTML from
// this object, so what a visitor reads on the page and what website_get_repair_state
// returns never drift apart.

/**
 * Alder Bay Repair Café: a volunteer-run monthly repair event.
 */
export class RepairData {
  /**
   * The organization and how to reach it.
   */
  static ORG = {
    name: "Alder Bay Repair Café",
    address: "Alder Bay Community Hall, 3 Mill Lane, Alder Bay",
    phone: "555-0164",
    email: "hello@alderbayrepair.example",
    about:
      "A volunteer-run repair café where neighbors fix broken household items together. Repairs are free; a donation at the door helps pay for parts and tools.",
  };

  /**
   * The recurring events. Each rule is turned into real dates from today's clock.
   */
  static EVENT_RULES = [
    {
      id: "saturday-cafe",
      name: "Repair Café Saturday",
      cadence: "first-saturday",
      startTime: "10:00",
      endTime: "13:00",
      lastEntry: "12:30",
      location: "Alder Bay Community Hall, 3 Mill Lane",
      note: "The main event. Sign in at the door; the last repair starts at 12:30.",
    },
    {
      id: "thursday-fix-it",
      name: "Thursday Fix-It Evening",
      cadence: "third-thursday",
      startTime: "18:00",
      endTime: "20:00",
      lastEntry: "19:30",
      location: "Library of Things workshop, 14 Quay Street",
      note: "A smaller evening session for small items and advice.",
    },
  ];

  /**
   * What the volunteers fix, with a note on each kind of item.
   */
  static WHAT_WE_FIX = [
    { item: "Lamps and light fittings", note: "Bring the bulb and any plug you have." },
    { item: "Small kitchen appliances", note: "Kettles, toasters, blenders, coffee grinders and hand mixers." },
    { item: "Small electronics", note: "Radios, speakers, record players and games consoles with minor faults." },
    { item: "Bicycles", note: "Punctures, brakes, gears and chains." },
    { item: "Clothing and textiles", note: "Patches, hems, zips, buttons and darning." },
    { item: "Small wooden furniture", note: "Chairs, stools, drawers and table legs." },
    { item: "Toys", note: "Wooden and plastic toys, and soft toys that need mending." },
  ];

  /**
   * What the café cannot fix, and where the visitor can go instead.
   */
  static CANT_FIX = [
    { item: "Microwaves", reason: "For safety, our volunteers do not open microwaves." },
    { item: "Televisions and monitors", reason: "Not enough time or parts at an event." },
    { item: "Large appliances", reason: "Washing machines, fridges, ovens and dishwashers are too big to bring in." },
    { item: "Phones and tablets", reason: "We do not do screen or battery replacements." },
    { item: "Cars and motorbikes", reason: "Not at our events." },
    { item: "Gas appliances", reason: "Gas work needs a qualified engineer." },
    { item: "Anything under warranty", reason: "Go to the seller or maker first." },
  ];

  /**
   * What to bring.
   */
  static WHAT_TO_BRING = [
    "The item, and any parts you already have, such as the bulb, plug or a patch of fabric.",
    "The manual or a photo of the maker's label and model number, if you have it.",
    "A bag to carry the item home in.",
    "Your patience: most fixes take 15 to 30 minutes, and you stay with the repairer while they work.",
  ];

  /**
   * How an event works, in order.
   */
  static HOW_IT_WORKS = [
    "Sign in at the door and tell the host what you have brought.",
    "A volunteer repairer looks at the item with you and tries to find the fault.",
    "You stay and learn while they work, so you can fix it yourself next time.",
    "If a part is needed, the repairer tells you what to buy and you can come back next month.",
    "Up to two items per visitor per event while there is space. No drop-offs: stay with your item.",
    "Repairs are done by volunteers and are not guaranteed. You take your item home whether or not it is fixed.",
  ];

  /**
   * How the café is paid for.
   */
  static DONATION =
    "Repairs are free. A donation jar at the door helps pay for parts, tools and insurance; nobody is turned away for not donating.";

  /**
   * How to volunteer.
   */
  static VOLUNTEER =
    "If you can sew, solder, fix a bike or hold a screwdriver, come to the hall at 09:30 on the first Saturday to help set up, or write to hello@alderbayrepair.example. No experience with a particular item is required: there is always someone to ask.";

  /**
   * The partner agent site, the Library of Things where collections are held.
   */
  static PARTNER = {
    name: "Alder Bay Library of Things",
    pageUrl: "https://alderbay-things.netlify.app/",
    about: "The community tool library on Quay Street where the Thursday Fix-It Evening is held.",
  };

  /**
   * The demo notice shown on the page and returned in the state.
   */
  static DEMO_NOTE =
    "Demo site: this page is the public information sheet of a fictional volunteer repair café. No booking is taken here.";

  /**
   * The next occurrences of one event rule, starting from today.
   *
   * :param rule: One of RepairData.EVENT_RULES.
   * :param today: Today's Date at local midnight.
   * :param count: How many dates to return at most.
   * :return: A list of Date objects.
   */
  static nextDates(rule, today, count = 3) {
    const dates = [];
    let year = today.getFullYear();
    let month = today.getMonth();
    for (let guard = 0; guard < 36 && dates.length < count; guard += 1) {
      const date = rule.cadence === "first-saturday"
        ? RepairData.nthWeekdayOfMonth(year, month, 6, 1)
        : RepairData.nthWeekdayOfMonth(year, month, 4, 3);
      if (date.getTime() >= today.getTime()) {
        dates.push(date);
      }
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
    }
    return dates;
  }

  /**
   * The date of the nth weekday of a month.
   *
   * :param year: The year.
   * :param month: The month, 0 for January.
   * :param weekday: A Date.getDay() number, 0 for Sunday.
   * :param nth: Which one in the month, such as 1 for the first.
   * :return: A Date at local midnight.
   */
  static nthWeekdayOfMonth(year, month, weekday, nth) {
    const first = new Date(year, month, 1);
    const offset = (weekday - first.getDay() + 7) % 7;
    return new Date(year, month, 1 + offset + (nth - 1) * 7);
  }

  /**
   * The next events from today's clock, soonest first.
   *
   * :param today: Today's Date at local midnight.
   * :param count: How many events to return at most.
   * :return: A list of events, each with its rule's details and its date.
   */
  static upcomingEvents(today, count = 4) {
    const events = [];
    for (const rule of RepairData.EVENT_RULES) {
      for (const date of RepairData.nextDates(rule, today, count)) {
        events.push({
          id: rule.id,
          name: rule.name,
          date: date,
          startTime: rule.startTime,
          endTime: rule.endTime,
          lastEntry: rule.lastEntry,
          location: rule.location,
          note: rule.note,
        });
      }
    }
    events.sort((a, b) => a.date.getTime() - b.date.getTime());
    return events.slice(0, count);
  }
}
