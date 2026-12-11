---
status: proposed
date: 2026-12-11
decision-makers: project maintainers
---

# Do not build live presence for now

## Context and Problem Statement

The brief describes an optional feature, live presence: real visitors' cursors appear beside the
cast, styled so they cannot be mistaken for it. Its design has four parts:

* **Transport:** one Cloudflare Durable Object per page path, through PartyServer with
  hibernation, and PartySocket on the client.
* **Protocol:** pointer moves at no more than 20 Hz, as deltas only, each an anchor id plus a
  normalised offset from the nearest anchored element.
* **Client:** remote cursors are interpolated, at most 10 others are shown, they expire after 10 s
  idle, and updates pause while the tab is hidden.
* **Privacy and abuse:**
  * anonymous generated names and no chat;
  * no IPs or geolocation stored;
  * rate limits per connection, with malformed frames dropped;
  * a "Hide other visitors" toggle;
  * the site works normally if the socket fails.

Rebuilds would stay local to each visitor. The owner set `LIVE_PRESENCE` to off. Should presence
be built now?

## Decision Drivers

* The owner's setting is off
* The site is static on one host ([ADR-0011](0011-host-on-vercel-with-preview-deploys.md)).
  Presence would add a second platform with code that runs
* A public real-time channel is a privacy and abuse surface
* The initial JS budget and the "no long task over 50 ms" rule
* A personal portfolio has few visitors at once, so most visitors would be alone
* The cast must not be confused with real visitors

## Considered Options

* Off: do not build presence, and skip slice 4g
* Build presence as the brief describes (PartyServer on Cloudflare Durable Objects)
* Use a hosted real-time presence service

## Decision Outcome

Chosen option: "Off". The owner chose it, and the site stays static on one host with nothing
running on a server. On a site where most visitors are alone, presence would add a platform, a
privacy surface and client code for something few visitors would see.

* Slice 4g is not built. No presence code, dependency, Worker configuration or anchor attribute is
  added, because the definition of done allows no dead code. The `data-block` ids
  ([ADR-0010](0010-layout-variants-as-css-data-variant.md)) can serve as anchors later.
* The brief's presence design is the starting point for any future ADR. The PartyServer and
  PartySocket APIs were not looked up for this decision. A future slice must look them up first and
  not write them from memory.

### Consequences

* Good, because there is no server code, extra account, secret or running cost beyond static
  hosting.
* Good, because no visitor data leaves the browser. The site keeps only the saved variant in local
  storage and the "intro played" flag in session storage.
* Good, because no real-time client is in any bundle.
* Bad, because the "multiplayer session" feel is staged by the cast only, and real visitors never
  appear.
* Neutral, because stable `data-block` ids keep a later presence feature possible without extra
  markup now.

### Confirmation

* grep in CI: `package.json` has no `partyserver`, `partysocket`, `perfect-cursors` or `wrangler`;
  the repository has no `wrangler.toml` or `wrangler.json*`; and `grep -rn "WebSocket" src` finds
  nothing.
* e2e: the network log of a full session (load, rebuild, navigation to a case page) shows no
  WebSocket connection.

## Pros and Cons of the Options

### Off

* Good, because it keeps the site static, private and inside its budgets.
* Bad, because the site gives up a real multiplayer effect.

### PartyServer on Cloudflare Durable Objects

* Good, because one Durable Object per path matches "one room per page", and the brief's anchor
  protocol keeps cursors on the same content across viewports and variants.
* Bad, because it adds a second platform beside Vercel: a Cloudflare account, a Worker to deploy,
  its configuration and its updates.
* Bad, because abuse handling and rate limits are code that must be written, tested and watched.
* Bad, because the client library adds to the JavaScript the page loads.

### A hosted real-time presence service

* Good, because no server code needs to be written.
* Bad, because a third party receives visitors' pointer data, which needs a privacy note.
* Bad, because it brings a vendor account, keys, limits and cost, and the same client weight.

## More Information

Decided by the owner on 2026-12-11. Revisit when any of these happens:

* the owner sets `LIVE_PRESENCE` to on;
* there is evidence that visitors arrive together, such as analytics (none exist today) showing
  pages regularly with two or more visitors at once, or a planned event like a talk or a launch post;
* the portfolio needs to show real-time systems work.

A revisit needs:

* a new ADR that supersedes this one;
* a privacy note;
* a check against the JavaScript and long-task budgets;
* a fresh docs lookup for the presence libraries.

Related: [ADR-0009](0009-gsap-flip-and-a-pure-director-for-the-swarm-rebuild.md),
[ADR-0011](0011-host-on-vercel-with-preview-deploys.md).
