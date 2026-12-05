---
status: accepted
date: 2026-05-28
decision-makers: project maintainers
---

# Use a mailto link as the contact action

## Context and Problem Statement

Visitors who want to contact the owner need one clear action on every page. The site has no
server, no database and no login, so it cannot receive a message itself. How should the contact
action work?

## Decision Drivers

* No server-side code and no stored visitor data
* One clear main action on every page
* Nothing to operate beyond the static files

## Considered Options

* A `mailto:` link that opens the visitor's mail app (chosen)
* A contact form that posts to an external form endpoint
* No contact action on the site

## Decision Outcome

Chosen option: "A `mailto:` link", because it needs no server, stores nothing on the site, and gives
the visitor one action that works on every page. The contact form code in `assets/system.js`
is kept, so a form endpoint can be added later without changing the design.

### Consequences

* Good, because the site receives and stores no messages and needs no backend.
* Good, because the main action, "Email", is the same on every page.
* Bad, because the address is visible in the pages and can be harvested.
* Bad, because the action depends on the visitor having a mail app set up.
* Bad, because the form code that posts to a `data-endpoint` is not used by any page today.

### Confirmation

`index.html` and `scripts/build_case_pages.py` contain the `mailto:` links. No page sets the
`data-endpoint` attribute that `assets/system.js` needs before it sends a form.

## Pros and Cons of the Options

### A contact form that posts to an external endpoint

* Good, because the address is not shown in the page, and form checks run before sending
  (inferred).
* Bad, because it needs an external endpoint and its address, which the repository does not
  hold (inferred).

### No contact action

* Good, because nothing needs maintaining (inferred).
* Bad, because the site's purpose is to help visitors get in touch (inferred).

## More Information

Backfilled on 2026-12-06 from the code. Evidence: `index.html` (the first commit with a `mailto:`
link is dated 2026-05-28), `scripts/build_case_pages.py`, `assets/system.js` (form code that sends
only to `data-endpoint`). The original reasoning was not recorded; points marked (inferred) are
reconstructed. Related: [arc42 section 3](../02-arc42/03-context-and-scope.md) and
[risk R-09](../02-arc42/11-risks-and-technical-debt.md).
