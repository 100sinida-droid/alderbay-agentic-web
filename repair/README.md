# Alder Bay Repair Café — agentic website

A volunteer-run repair café. This is the partner site that the Alder Bay Library of
Things assistant asks about repairs. It is an open agentic website as defined by the
Worldwide Agentic Web MVP profile 0.3:

- `agent-manifest.json` names the network `alderbay_repair` and its front agent `repair_desk`.
- `alderbay_repair.network.json` is the published, resolved agent network: one agent,
  `repair_desk`, with one grounded read action.
- `runtime/` is the skill's browser runtime, copied unchanged.
- `site-actions.js` registers `get_repair_state`, wrapping `App.page.readState()`.
- `site.js` mounts the chat.
- `bridge/bridge-actions.js` shares `get_repair_state` with every site (`"*"`), because it
  returns only what the public page shows.

Live: https://alderbay-repair.netlify.app/

## Run locally

From the `agentic-web` repository root (Node.js 22 or newer):

```shell
node skills/agentify-website/scripts/serve_site.mjs <path>/alderbay/repair --port 8081
```

Then open http://127.0.0.1:8081/.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The page: next events, what the volunteers fix and cannot fix, what to bring, how an event works, donations, volunteering, find us, the Library of Things link, and the assistant section. |
| `styles.css` | Page styles and the runtime palette. |
| `script.js` | `App.page`: draws the page from the site's data and returns the state the assistant reads. |
| `js/repair-data.js` | The café's data: events and their cadence, what it fixes, what it cannot fix, what to bring, how it works, donations, volunteering. |
| `site-actions.js` | Registers `get_repair_state`. |
| `site.js` | Boots the runtime and the greeting. The café has no irreversible actions. |
| `alderbay_repair.hocon` | Source of truth for the network. |
| `alderbay_repair.network.json` | Built by `build_network.mjs`. Do not edit by hand. |
| `agent-manifest.json`, `links.json` | Public manifest and empty link map. |
| `agent-mcp.json`, `.well-known/` | Discovery files written by the build. |
| `bridge/` | Build-written bridge page and manifest, plus `bridge-actions.js`. |
| `runtime/` | The skill's browser runtime, unchanged. |
| `tests/` | Node tests (`node --test "tests/*.test.mjs"`). |
| `_headers` | Netlify headers: CORS on the public agent files, CSP on the sandbox worker. |

Rebuild the network:

```shell
node ../../agentic-web/skills/agentify-website/scripts/build_network.mjs alderbay_repair.hocon --manifest agent-manifest.json
```

## Network URL and what callers get

Network URL: `https://alderbay-repair.netlify.app/alderbay_repair`

A calling agent site runs this network in its own visitor's browser, on the visitor's key,
after its visitor agrees on a consent card. Through the bridge the caller gets
`website_get_repair_state`: the next repair events (computed from today's date), the
monthly schedule, what the volunteers fix and cannot fix, what to bring, how an event
works, donations, volunteering and contact details. It changes nothing.

The café takes no bookings and has no actions that change anything. What the assistant
declines: booking a repair slot or taking a booking, accepting items in advance or as
drop-offs, ordering parts, repairing by post, home visits, and legal or warranty advice.

## The visitor's key and data

The visitor chooses the LLM provider, model and API key in **⚙ AI model settings**. The key
stays in this browser and is sent only to the provider they chose. Their messages go to
that provider. After trying your own key: **⚙ AI model settings → Advanced settings →
Delete setup**, then close the tab.

## Hosting

`_headers` sends `Access-Control-Allow-Origin: *` on the public agent files and the
sandbox worker CSP. Netlify's zip deploy skips dot-folders, so the deploy script publishes
copies under `_well-known/` and writes `_redirects` for the canonical `/.well-known/` paths.

## Tests and checks

```shell
node --test "tests/*.test.mjs"
node ../../agentic-web/conformance/check_site.mjs https://alderbay-repair.netlify.app/
node ../../agentic-web/skills/agentify-website/scripts/check_partner.mjs https://alderbay-repair.netlify.app/alderbay_repair
```
