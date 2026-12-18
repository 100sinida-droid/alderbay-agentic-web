# Alder Bay — a two-site open agentic web demo

**Open Agentic Web Challenge ($10,000) submission.** Two connected agentic websites, built
to the Worldwide Agentic Web MVP specification (Profile 0.3):

| Site | Live URL | Network URL | What it is |
| --- | --- | --- | --- |
| **Alder Bay Library of Things** | https://alderbay-things.netlify.app/ | `https://alderbay-things.netlify.app/alderbay_things` | A community tool library: browse 12 tools, check pickup dates, fill the reservation form, reserve a tool for pickup, cancel a reservation — or ask the partner Repair Café about fixing something. |
| **Alder Bay Repair Café** | https://alderbay-repair.netlify.app/ | `https://alderbay-repair.netlify.app/alderbay_repair` | A volunteer repair café: next repair events, what the volunteers fix and cannot fix, what to bring, donations and volunteering. |

![Alder Bay Library of Things](screenshots/01-main-hero.png)

## Why it matters

A tool library lets a neighbourhood share what most households need only once — a tile
saw, a carpet cleaner, a sewing machine, a camping kit — instead of everyone buying one.
The hard part for a member is not the idea; it is the details: is the tool free on my day,
how long can I keep it, what deposit, when is pickup, and what do I do if something is
broken and needs fixing instead? Alder Bay answers those in one conversation and completes
the reservation with the visitor's consent.

It is also deliberately **two** websites: the Library of Things' assistant asks the
Repair Café's own agent, across origins, only after the visitor allows it — the
"interconnected agentic websites" the challenge is about.

## How it is built (and what the spec asks for)

- **Data-only agent networks.** `things/alderbay_things.hocon` and
  `repair/alderbay_repair.hocon` build to resolved `.network.json` files. The library
  network has two agents: `things_desk` (reads, the reservation form and the partner call)
  and `things_booking` (the only agent that can reserve or cancel — separate permissions
  for the irreversible actions).
- **Browser execution.** The skill's reference browser runtime runs the network in the
  visitor's browser. No server code. `serve_site.mjs` is for local development only.
- **Grounded site actions.** The page's own functions are registered as `website_*` tools:
  `get_library_state`, `check_availability`, `fill_reservation_form` (write),
  `reserve_tool` (irreversible), `cancel_reservation` (irreversible) on the library;
  `get_repair_state` on the Repair Café. Arguments are schema-checked; irreversible actions
  open a confirmation dialog written for the visitor, showing tool, dates, deposit, name
  and email before anything happens.
- **Private context.** The reservation code is written to `sly_data`, routed with `allow`
  rules, and never appears in a model request or tool result. The visitor sees it on the
  page and in a "Private to you" note.
- **Pluggable inference (BYOK).** The visitor picks the provider, model and key in
  **⚙ AI model settings** (hosted Otari by default; OpenAI, OpenRouter, Gemini, Anthropic
  and more in the panel; Connect with Otari / OpenRouter sign-in). The key stays in the
  browser and goes only to the chosen provider. The site pays for no inference.
- **Cross-site linking with consent.** The library's manifest allows exactly one peer
  origin (`https://alderbay-repair.netlify.app`); the front agent lists the partner's
  network URL as a tool; before any contact the chat shows a consent card with the
  partner's name, host and the request text. The partner's agent then runs in this
  browser on this visitor's key, with only the reads the partner's bridge shares. Both
  sites share their public reads through `bridge/bridge-actions.js` with `"*"`
  (catalog, rules, availability; repair events and facts — no personal data).
- **A guided tour without a key.** Judges (or any visitor) can press **Play the guided
  tour** on the library page: five steps call the same registered actions through the
  runtime's action registry — read the shelf, check a date, fill the form, reserve with
  the real confirmation dialog, and the consent card for the partner — with real site
  data and no model call. The chat with a real model, on the visitor's own key, offers
  these same tools.

## Repository layout

```
things/    Alder Bay Library of Things (agentic site + tests)
repair/    Alder Bay Repair Café (partner agentic site + tests)
screenshots/  High-resolution screenshots (pages, guided tour, dialog, consent card)
```

Each site has its own README with its file list, run commands, network URL, linking notes
and limits: [`things/README.md`](things/README.md), [`repair/README.md`](repair/README.md).

## Run and test locally

Needs Node.js 22 or newer and the `agentic-web` repository (for the skill scripts and
conformance check).

```shell
# Serve
node skills/agentify-website/scripts/serve_site.mjs ./things --port 8080
node skills/agentify-website/scripts/serve_site.mjs ./repair --port 8081

# Unit and runtime tests (real runtime, real page code, scripted model)
node --test "things/tests/*.test.mjs"
node --test "repair/tests/*.test.mjs"

# Network build checks
node skills/agentify-website/scripts/build_network.mjs things/alderbay_things.hocon --manifest things/agent-manifest.json --check
node skills/agentify-website/scripts/build_network.mjs repair/alderbay_repair.hocon --manifest repair/agent-manifest.json --check

# Stage 1 conformance and partner reachability (live)
node conformance/check_site.mjs https://alderbay-things.netlify.app/
node conformance/check_site.mjs https://alderbay-repair.netlify.app/
node skills/agentify-website/scripts/check_partner.mjs https://alderbay-repair.netlify.app/alderbay_repair --origin https://alderbay-things.netlify.app
node skills/agentify-website/scripts/check_partner.mjs https://alderbay-things.netlify.app/alderbay_things
```

Stage 1 conformance: both sites **PASS** (`Result: PASS`, real-model request skipped — no
provider key was supplied to the check). Partner checks: **OK** in both directions.

## Privacy and security notes

- No third-party scripts; no analytics.
- Each site's `_headers` sends CORS only on the public agent files (manifest, network,
  links, MCP stub, discovery files) and a strict CSP on the runtime's sandbox worker.
  Nothing else needs cross-origin access.
- The library's shared reads return only public facts; the page state, reservations,
  codes and borrower details are never in the bridge.
- The assistant cannot take payment, and no deposit is charged online.
- Everything in the network files, including instructions, is public by design.

## Hosting

Both sites are static bundles deployed to Netlify (`alderbay-things.netlify.app`,
`alderbay-repair.netlify.app`). Netlify's zip deploy skips dot-folders, so
`/.well-known/nsdeploy*.json` is served through a rewrite to copies under `_well-known/`
(see each site's `_headers` and the `_redirects` written at deploy time).

## License

MIT — see [LICENSE](LICENSE). The browser runtime in each `runtime/` folder is the
agentify-website runtime (Apache 2.0, see `runtime/LICENSE.txt`).
