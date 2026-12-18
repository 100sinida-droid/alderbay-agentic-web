// The facts the Library of Things page shows and the assistant reads.
//
// Everything here is this site's own data: the catalog, the opening hours, the pickup
// slots and the lending rules. The page renders its HTML from this object, so what a
// visitor reads on the page and what website_get_library_state returns never drift
// apart. Fees and deposits are whole US dollars.

/**
 * Alder Bay Library of Things: a small community lending library of tools and equipment.
 */
export class LibraryData {
  /**
   * The organization and how to reach it.
   */
  static ORG = {
    name: "Alder Bay Library of Things",
    shortName: "Alder Bay",
    address: "14 Quay Street, Alder Bay",
    phone: "555-0119",
    email: "desk@alderbaythings.example",
    about:
      "A volunteer-run community library where neighbors borrow tools and equipment instead of buying them. Borrowing is free; a refundable deposit is held at pickup on tools that have one.",
    currency: "USD",
  };

  /**
   * Opening hours, shown on the page and returned to the agent.
   */
  static HOURS = [
    { days: "Tuesday, Wednesday, Friday, Saturday", hours: "10:00-17:00" },
    { days: "Thursday", hours: "10:00-19:00" },
    { days: "Sunday and Monday", hours: "Closed" },
  ];

  /**
   * Weekday numbers use JavaScript's Date.getDay(): 0 is Sunday, 6 is Saturday.
   */
  static OPEN_WEEKDAYS = [2, 3, 4, 5, 6];

  /**
   * Pickup slots on an open day. `value` is what the actions take and what the form
   * sends; `label` is what the visitor reads.
   */
  static PICKUP_SLOTS = [
    { value: "10:00-12:00", label: "10:00-12:00", weekdays: [2, 3, 4, 5, 6] },
    { value: "12:00-14:00", label: "12:00-14:00", weekdays: [2, 3, 4, 5, 6] },
    { value: "14:00-17:00", label: "14:00-17:00", weekdays: [2, 3, 4, 5, 6] },
    { value: "17:00-19:00", label: "17:00-19:00", weekdays: [4] },
  ];

  /**
   * How far ahead a reservation can be made, and the earliest pickup.
   */
  static BOOKING_WINDOW = {
    earliestDaysAhead: 1,
    latestDaysAhead: 30,
    maxActivePerEmail: 3,
  };

  /**
   * Late and lost fees, in whole US dollars.
   */
  static FEES = {
    latePerDay: 5,
    lateEnabled: true,
  };

  /**
   * The catalog. `loanDays` counts calendar days from pickup to the due date; when the
   * due date falls on a closed day, the tool is due back on the next open day.
   */
  static TOOLS = [
    {
      id: "tile-saw",
      name: "Tile Saw",
      category: "Power tools",
      loanDays: 3,
      deposit: 40,
      replacement: 320,
      summary: "7-inch wet tile saw for ceramic and porcelain wall and floor tiles.",
      includes: "Wet saw, water tray, 10-inch diamond blade, angle guide",
      note: "Water-cooled blade; cut in a well-ventilated space.",
      briefing: true,
    },
    {
      id: "cordless-drill",
      name: "Cordless Drill & Bit Set",
      category: "Power tools",
      loanDays: 7,
      deposit: 20,
      replacement: 140,
      summary: "18 V cordless drill with two batteries and a 24-piece bit set.",
      includes: "Drill, 2 batteries, charger, 24-piece wood, metal and masonry bit set, carry case",
      note: "Bring your own hole saws and spade bits.",
      briefing: false,
    },
    {
      id: "carpet-cleaner",
      name: "Carpet Cleaner",
      category: "Cleaning",
      loanDays: 3,
      deposit: 30,
      replacement: 260,
      summary: "Upright wet extraction cleaner for carpets, rugs and upholstery.",
      includes: "Upright cleaner, 3.8 L clean-water tank, stair and upholstery tool, hose",
      note: "Cleaning solution is included. Empty and rinse the tank before returning it.",
      briefing: true,
    },
    {
      id: "pressure-washer",
      name: "Pressure Washer",
      category: "Cleaning",
      loanDays: 3,
      deposit: 30,
      replacement: 220,
      summary: "Electric 1,800 W pressure washer for patios, steps, fences and cars.",
      includes: "Washer, 5 m hose, patio and car nozzles, 6 m power cable",
      note: "Outdoor use only. Keep the spray away from windows and electrical outlets.",
      briefing: true,
    },
    {
      id: "ladder",
      name: "2.5 m Step Ladder",
      category: "Home",
      loanDays: 7,
      deposit: 20,
      replacement: 150,
      summary: "Aluminium 8-rung step ladder rated to 150 kg.",
      includes: "Folding ladder, safety strap",
      note: "Open it on flat, firm ground and keep three points of contact.",
      briefing: false,
    },
    {
      id: "sewing-machine",
      name: "Sewing Machine",
      category: "Craft",
      loanDays: 7,
      deposit: 25,
      replacement: 210,
      summary: "Mechanical sewing machine with 12 stitches for repairs, hems and small projects.",
      includes: "Machine, foot pedal, power cable, 3 needles, 4 bobbins, seam ripper",
      note: "Thread is provided. Return it dust-free with the needle removed.",
      briefing: true,
    },
    {
      id: "projector",
      name: "Portable Projector",
      category: "Events",
      loanDays: 3,
      deposit: 50,
      replacement: 480,
      summary: "1080p projector for film nights, talks and community meetings.",
      includes: "Projector, remote, 3 m HDMI cable, power cable, carry case",
      note: "HDMI input only. Projects up to 100 inches (254 cm).",
      briefing: false,
    },
    {
      id: "popup-gazebo",
      name: "3 m Pop-up Gazebo",
      category: "Events",
      loanDays: 7,
      deposit: 40,
      replacement: 260,
      summary: "3 x 3 m folding gazebo with one side wall for stalls and outdoor events.",
      includes: "Frame and canopy, one side wall, 4 weight bags, 4 stakes",
      note: "Two people are needed to carry and raise it. Fill the weight bags with sand or water.",
      briefing: true,
    },
    {
      id: "folding-tables",
      name: "Set of Two Folding Tables",
      category: "Events",
      loanDays: 7,
      deposit: 15,
      replacement: 120,
      summary: "Two 180 cm folding tables that each seat six to eight people.",
      includes: "2 folding tables, carry handle",
      note: "Folded size 91 x 76 cm; the pair fits most estate-car boots.",
      briefing: false,
    },
    {
      id: "camping-kit",
      name: "2-Person Camping Kit",
      category: "Outdoors",
      loanDays: 7,
      deposit: 50,
      replacement: 420,
      summary: "Everything for a weekend camp for two: tent, sleeping bags, mats, stove and lantern.",
      includes: "2-person tent, 2 sleeping bags (laundered after each loan), 2 sleeping mats, gas stove, LED lantern",
      note: "The gas canister is not included; buy a standard 220 g screw-thread canister.",
      briefing: false,
    },
    {
      id: "hedge-trimmer",
      name: "Electric Hedge Trimmer",
      category: "Garden",
      loanDays: 3,
      deposit: 25,
      replacement: 160,
      summary: "500 W hedge trimmer with a 55 cm blade for hedges and shrubs.",
      includes: "Trimmer, 10 m cable, blade guard",
      note: "Hedges and shrubs only. Keep both hands on the handles.",
      briefing: true,
    },
    {
      id: "bike-repair-kit",
      name: "Bicycle Repair Kit",
      category: "Outdoors",
      loanDays: 7,
      deposit: 10,
      replacement: 95,
      summary: "A home workshop in one case: pump, puncture kit, tools and cable ties.",
      includes: "Floor pump, puncture repair kit, 6-piece hex and spanner set, tyre levers, chain tool, cable ties",
      note: "No work stand and no spare tubes; bring a tube in your wheel size.",
      briefing: false,
    },
  ];

  /**
   * Other members' holds, kept as day offsets from today so the demo always shows
   * current availability. They hold no personal data: the page never says who holds
   * a tool. A range is inclusive: the tool is out from today + startOffset through
   * today + endOffset.
   */
  static SEED_HOLDS = [
    { toolId: "tile-saw", startOffset: 2, endOffset: 4, label: "another member" },
    { toolId: "carpet-cleaner", startOffset: 1, endOffset: 3, label: "another member" },
    { toolId: "projector", startOffset: 5, endOffset: 7, label: "another member" },
    { toolId: "camping-kit", startOffset: 1, endOffset: 8, label: "another member" },
    { toolId: "cordless-drill", startOffset: 3, endOffset: 9, label: "another member" },
  ];

  /**
   * Tools that are away for service, as inclusive day offsets from today.
   */
  static MAINTENANCE = [
    {
      toolId: "hedge-trimmer",
      startOffset: 0,
      endOffset: 6,
      reason: "blade sharpening and service",
    },
  ];

  /**
   * A documented sample reservation so a visitor (or a judge) can try cancelling without
   * booking first. It is demo data and says so on the page.
   */
  static DEMO_RESERVATION = {
    code: "AB-DEMO",
    email: "demo@example.com",
    name: "Demo Borrower",
    toolId: "folding-tables",
    pickupOffset: 6,
    pickupSlot: "12:00-14:00",
  };

  /**
   * The lending rules, shown on the page and returned with the state.
   */
  static POLICIES = [
    {
      title: "Free to borrow",
      text: "There is no rental fee. Tools with a deposit hold it at pickup, in cash or by card, and the deposit is returned when the tool comes back complete and in working order.",
    },
    {
      title: "Who can borrow",
      text: "Borrowers must be 18 or over. First-time borrowers join free at the desk with photo ID and proof of address.",
    },
    {
      title: "Loan length",
      text: "Most tools are lent for 7 days and a few high-demand tools for 3 days; each tool's card shows its loan length. A tool is due back by closing time on the due date given when you reserve. If the due date falls on a closed day, it moves to the next open day.",
    },
    {
      title: "Pickup dates and slots",
      text: "You can reserve a pickup on an open day from tomorrow up to 30 days ahead. Pickup slots are two to three hours long; the 17:00-19:00 slot is offered on Thursdays only. If you are running late in your slot, call the desk.",
    },
    {
      title: "Renewals, late returns and loss",
      text: "Loans cannot be renewed through the assistant; call or visit the desk. Late returns are charged $5 per day per tool. If a tool is lost or badly damaged, its replacement cost shown on the tool's card applies.",
    },
    {
      title: "Cancelling",
      text: "Cancel free of charge any time before your pickup slot begins, on the page or with the assistant.",
    },
    {
      title: "Safety briefing",
      text: "Tools marked 'briefing' need a 5-minute safety briefing at your first pickup; the desk gives it while you collect the tool.",
    },
  ];

  /**
   * The partner agent site this library's assistant can ask.
   */
  static PARTNER = {
    name: "Alder Bay Repair Café",
    networkUrl: "https://alderbay-repair.netlify.app/alderbay_repair",
    pageUrl: "https://alderbay-repair.netlify.app/",
    about:
      "A volunteer-run repair café that fixes lamps, small appliances, bikes, clothing and small furniture at its monthly repair events.",
  };

  /**
   * The demo notice shown on the page and returned in the state.
   */
  static DEMO_NOTE =
    "Demo site: reservations are kept in this browser tab only. Nothing is charged and no tool is actually set aside.";

  /**
   * Look up a tool by id.
   *
   * :param id: The tool id.
   * :return: The tool, or null.
   */
  static tool(id) {
    return LibraryData.TOOLS.find((tool) => tool.id === id) || null;
  }

  /**
   * Format whole US dollars.
   *
   * :param amount: An amount in whole dollars.
   * :return: The amount as the page shows it, such as "$40".
   */
  static money(amount) {
    return `$${amount}`;
  }
}
