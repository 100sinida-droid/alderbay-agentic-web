# Alder Bay Library of Things — agentic website

A community tool library where neighbours borrow tools instead of buying them. The site
is an open agentic website as defined by the Worldwide Agentic Web MVP profile 0.3:

- `agent-manifest.json` names the network `alderbay_things` and its front agent `things_desk`.
- `alderbay_things.network.json` is the published, resolved agent network: two agents,
  `things_desk` (reads, the reservation form and the partner call) and `things_booking`
  (the only agent that can reserve or cancel).
- `runtime/` is the skill's browser runtime, copied unchanged. It runs the network in the
  visitor's browser.
- `site-actions.js` registers the site's operations as `website_*` tools, wrapping the
  page's own functions (`script.js`, `js/reservation-book.js`, `js/library-data.js`).
- `site.js` mounts the chat and the page's own confirmation dialog.
- `guided-tour.js` is a five-step guided preview of the same actions that needs no AI key.

Live: https://alderbay-things.netlify.app/

## Run locally

From the `agentic-web` repository root (Node.js 22 or newer):

```shell
node skills/agentify-website/scripts/serve_site.mjs <path>/alderbay/things --port 8080
```

Then open http://127.0.0.1:8080/. The server sends the CORS header on the public agent
files, which `python -m http.server` does not.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The page: hero, catalog, date checker, reservation form, "Your reservations", rules, partner section, guided tour, assistant section. |
| `styles.css` | Page styles and the runtime palette (`--ns-*` variables). |
| `script.js` | `App.page`: renders the catalog and form from the site's data, and holds the page's operations. |
| `js/library-data.js` | The catalog (12 tools), opening hours, pickup slots, lending rules, fixed holds, service window and the sample reservation. |
| `js/reservation-book.js` | The lending rules: dates, availability, due dates, validation, reserving, cancelling, reservation codes. |
| `site-actions.js` | Registers `get_library_state`, `check_availability`, `fill_reservation_form`, `reserve_tool`, `cancel_reservation`. |
| `site.js` | Boots the runtime, the greeting, the confirmation dialog words and details. |
| `guided-tour.js` | The "no AI key needed" guided tour, which calls the registered actions through the runtime's action registry. |
| `chat-follow.js` | Keeps the newest chat message in view. |
| `alderbay_things.hocon` | Source of truth for the network. Edit this, then rebuild. |
| `alderbay_things.network.json` | Built by `build_network.mjs`. Do not edit by hand. |
| `agent-manifest.json` | The public manifest: network, front agent, default router, peer policy, actions. |
| `links.json` | Empty peer-link map for `alderbay_things`. |
| `agent-mcp.json`, `.well-known/` | Discovery files written by the build. |
| `bridge/` | `action-bridge.html` and `agent-manifest.json` are written by the build; `bridge-actions.js` is the two public reads this site shares with other agent sites. Do not edit the two build-written files. |
| `runtime/` | The skill's browser runtime, unchanged. |
| `tests/` | Node tests (`node --test "tests/*.test.mjs"`). |
| `_headers` | Netlify headers: CORS on the public agent files, CSP on the sandbox worker. |
| `_redirects` | Written by the deploy script only (see "Hosting"). |

Build and check the network:

```shell
node ../../agentic-web/skills/agentify-website/scripts/build_network.mjs alderbay_things.hocon --manifest agent-manifest.json --check
```

## What the assistant can do, and what it declines

The assistant reads the catalog and rules (`get_library_state`), checks whether a tool is
free on a pickup date (`check_availability`), can fill the reservation form so the
visitor finishes on the page (`fill_reservation_form`, a reversible write), reserves a
tool after the visitor confirms (`reserve_tool`, irreversible), and cancels a reservation
by its code and email after confirmation (`cancel_reservation`, irreversible).

It declines, and says so: taking payment or deposits online (the deposit is paid at the
desk at pickup), renewing or extending a loan, delivering tools, reserving a same-day
pickup, saying who holds a tool, and booking a place at a Repair Café event.

Reservation codes live in private context (`sly_data`, routed through `allow` rules on
`things_desk`): the model never sees a code, and a test checks that no model request
contains one. The page's "Your reservations" list and the chat's "Private to you" note
show the code to the visitor.

## The visitor's key and data

The visitor chooses the LLM provider, model and API key in **⚙ AI model settings**. The key
stays in this browser and is sent only to the provider they chose — never to this site's
host or to a partner site. The visitor's messages and the page data the assistant reads go
to that provider.

After trying your own key: open **⚙ AI model settings → Advanced settings**, select
**Delete setup**, then close the tab. On `localhost`, `127.0.0.1` and `[::1]` the runtime
also copies the setup into a host cookie so it follows local ports, so use a key with a
low spending limit there.

## Network URL and other agent sites

Network URL: `https://alderbay-things.netlify.app/alderbay_things`

Another agent site can load and run this network in its own visitor's browser, on that
visitor's key, after its visitor agrees. Through `bridge/bridge-actions.js` it gets two
reads, shared with every site (`callerOrigins: ["*"]`) because they return only what the
public page shows:

- `get_library_state` — catalog, rules, hours, pickup window, today's date, partner facts.
  No reservation, code, borrower or page state.
- `check_availability` — the site's own availability rules run on a fresh book.

The shared reads are listed in `agent-manifest.json` → `actions.agentTools` and in the
agents' `tools`, so a caller's agents get them as `website_get_library_state` and
`website_check_availability`.

## Linked site

This network calls one partner: **Alder Bay Repair Café**, at
`https://alderbay-repair.netlify.app/alderbay_repair` (source in `../repair/`).

- Before the first call the chat shows a consent card with the partner's name, host and
  the first 140 characters of the request. **Always allow** skips the card for that host
  until the page is reloaded.
- The partner receives only the request text the model writes: no chat history, no
  reservation code, and never the visitor's key. The assistant is told never to put names,
  emails, phone numbers or booking codes in a request, but the runtime does not filter it;
  the visitor checks the request on the card.
- The partner's network runs in this browser on the visitor's key, with only the actions
  its bridge shares with this site (`get_repair_state`, public facts). A call costs more
  than the card's token estimate.
- A calling site's visitor also gets a card for each partner this network asks.

## Limits

- Static hosting only; the network runs in the browser on a copy of the reference
  runtime patched by the agentify skill.
- `write` actions run without showing the visitor first (the spec asks the runtime to
  show writes before they run); only `irreversible` actions open the confirmation dialog.
  Here the only `write` action fills the reservation form, which changes nothing on the
  server and that the visitor can change on the page.
- Reservations live in page memory (this browser tab) only. Nothing is charged and no tool
  is actually set aside: this is a demo site.
- The LLM provider must allow browser CORS (hosted Otari, OpenRouter, OpenAI and others
  do).
- Everything in the network file, including instructions, is public.
- Under another host name or a subpath a partner that names this site may show the visitor
  a card for this site.

## Hosting

`_headers` sends `Access-Control-Allow-Origin: *` on `agent-manifest.json`,
`alderbay_things.network.json`, `links.json`, `agent-mcp.json` and the `.well-known` files,
and the sandbox worker's CSP. Netlify's zip deploy skips dot-folders, so the deploy script
also publishes copies under `_well-known/` and writes a `_redirects` rewrite from
`/.well-known/...` to them. Locally `serve_site.mjs` serves `.well-known/` directly.

## Tests and checks

```shell
node --test "tests/*.test.mjs"
node ../../agentic-web/conformance/check_site.mjs https://alderbay-things.netlify.app/
node ../../agentic-web/skills/agentify-website/scripts/check_partner.mjs https://alderbay-repair.netlify.app/alderbay_repair --origin https://alderbay-things.netlify.app
```

The Node tests cover the network and manifest, the shared bridge reads, the pickup-date,
slot, borrower and availability rules, due dates, reservation limits, cancellation rules,
the page's own form and checker, the runtime turn with delegation, private-context
routing of the reservation code, the confirmation dialog words and refusals, and the
approved reservation and cancellation.
