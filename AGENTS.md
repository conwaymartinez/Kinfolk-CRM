# Kinfolk

A lightweight, single-user relationship CRM for one person's sales work. It runs in the browser (`localStorage`) and can sync to a Google Sheet through an Apps Script web app. There is no backend, login or multi-user behaviour.

## How it's built

There is no build step: native ES modules, plain CSS, no dependencies. GitHub Pages serves the repo root as is.

| File | What lives there |
|---|---|
| `index.html` | Shell; loads `main.css` and `js/app.js` |
| `js/app.js` | Layout, hash routing, click/input/submit delegation, drag-and-drop, keyboard shortcuts, toasts |
| `js/store.js` | State, persistence, sheet mapping, derived data, **every action that changes data** |
| `js/sync.js` | Sheet transport: outbox, flush, pull, connect/disconnect |
| `js/ui.js` | `html` tagged template (escapes by default), icons, time helpers |
| `js/views/*.js` | `home` (the learnings), `followup` (board + spreadsheet), `calls`, `marketing`, `gifts`, `sources` (the Leads page), `research` (Leads › Research), `modals` — pure functions returning HTML |
| `apps-script/Code.gs` | The sheet bridge (v9) |

Rendering is `root.innerHTML = view()` after every change. Focus and text selection are restored by `id` or `data-bind`.

Form inputs are bound to state through `data-bind`. Typing updates state without a re-render, so drafts survive re-renders. When you add an input, give it a `data-bind` (or an `id`) so this keeps working.

Clicks are routed through `data-action` (handled in `act()` in `app.js`), and forms through `data-form` (handled in `onSubmit()`).

Keep it small. Prefer extending these patterns over adding a framework or a dependency.

## Product model

**Sort by action, not by stage** (agreed 26 Nov 2026). Stage is the record (how close a deal is); the page someone shows up on is what to *do* with them. Each person has one action at a time; a gift is the exception (a tag on top).

Pages, in the sidebar: **Home · Follow up · Calls · Marketing · Gifts · Leads**. `#/` and `#/home` open Home; old `#/today` links open Follow up. Each sidebar item (except Home) carries a **grey number** (waiting today) and a **red badge** (overdue):

| Page | Grey | Red |
|---|---|---|
| Follow up | board people due later today (`dueTodayCount`) | late (`lateCount`) |
| Calls | calls left today | missed |
| Marketing | updates due today | updates overdue (due before today) |
| Gifts | to give within 7 days | past their day |
| Leads | people to warm up | — |

**Home** (route `#/home`, also `#/`; `views/home.js`, added 19 Dec 2026): a one-screen reminder of the learnings to date (1 Dec 2026). The headline (earn trust over time, convert it with leverage), then the seven learnings grouped into three funnel phases with arrows between them: **1 Find the right people** (Marketing: Filter the room, HNIs hide), **2 Earn their trust** (Discovery: Trust before property, Seven skills, Investment + home), **3 Convert with leverage** (Proposal → Negotiation: Funnel leaks twice, Leverage closes with the 2%-in-30-days rule). Each phase is underlined in its stage colour. Below: the **Next: Inventory-led** strip and the client-led → inventory-led table. The header shows the live late count and calls left (links) and a Follow up button. The copy is static in `home.js`; edit it there.

**Marketing** (route `#/marketing`, `views/marketing.js`): people who only get updates, sent as a weekly batch.
- Who (`onMarketing`): everyone at stage Marketing (not in Calls), plus Won clients with `keepUpdated` (the "Keep sending updates" box in the record when the stage is Won, or the page's "Past client" menu). "→ Marketing" in Leads calls `toMarketing` (Won → `keepUpdated`, anyone else → stage Marketing).
- When (`updateDue`): a Marketing person's follow-up date (the stage's 1W rhythm); a Won client's last touch (or win date) + 7 days. Listed as **Due now** (by the end of today) and **Coming up**.
- **Sent update** (`sendUpdate`): tick rows (or "Pick all due"), optionally say what was sent, submit. Each gets a touch (next step `Update: <note>`, else their next step) and, at stage Marketing, a follow-up one week out. "Sent" on a row does the same for one. "Has a need →" moves them to Discovery (onto Follow up); "Stop updates" clears `keepUpdated`.
- Marketing people are **not on the Follow up board** and never Late (`BOARD`, `onBoard`, `isLate`); the spreadsheet and the stage strip still list them. A notice on the board links to Marketing.

**Gifts** (route `#/gifts`, `views/gifts.js`): a tag on top — `giftOccasion`, `giftDue` (ISO, 9 AM on the day), `giftStatus` (`to_buy | ready | given`). A gift never changes stage, follow-up or page.
- Add one: the form (name from a list, occasion chips Christmas / Birthday / Thank you / New year or Other, date defaulting to the next 24 Dec), or select rows in Follow up › Spreadsheet and press "<occasion> gift" in the bulk bar (uses the form's occasion and date).
- The list (pending gifts, soonest first) has To buy / Ready / Given per row and ✕ to take someone off. **Given** logs a touch (`Gift: <occasion>`) and moves the gift to the "Given" list (Clear removes it).
- A pending gift shows as a gift tag on board cards, Marketing rows and in the record.

**Leads › Research** (was the Today page; `views/research.js`): a **prospecting session that rewards finding people, not messaging them.**
   - The queue holds `targets` with status `to_research`, filtered by source and project. Skipped targets go to the back of the queue. "Research N →" on a hunting ground opens it filtered to that source.
   - Saving a find needs a name and a way to reach the person (email, or phone/LinkedIn). It creates a person with:
     - `source` and `foundAt = now`,
     - `nextStep = "First message"`,
     - stage Prospect, due in 24 hours, so they land in Leads.

     The target becomes `found`.
   - Finds are counted toward a daily goal (default 10, editable). No touch is logged for a find; messaging happens in Follow up.
   - "Log a find" does the same for open sources that have no list.

**Follow up** has two views:
- **Board:** one column per board stage (Discovery, Proposal, Negotiation; Marketing lives on its own page), soonest follow-up first, late ones in red. Each column head shows the stage's follow-up rhythm and count (the stage's meaning is its tooltip). Cards are compact: name + follow-up timer, then the next step (one line) and a Win tag; organization, project and detail live in the record. Clicking the name opens the record; clicking the card selects it (keys). Dragging a card to another column sets its stage. The board fits the window: each column scrolls on its own (`.col-body[data-scroll]`), its scroll position survives re-renders, and the selected card is kept in view inside its column. A line above says how many people wait in Leads and how many deals were won and lost in the last 30 days. Won, Lost and Unqualified people never appear here.
- **Spreadsheet:** the engaged people, sortable, one line per row (Name, Stage, Project, Next step, Follow-up; the name opens the record), shown as cards on mobile. Typing a search widens it to everyone (Leads, Won, Lost and Unqualified too), so nobody is out of reach. Above it, the **stage strip**: one row of pills, the four engaged stages with counts under the other filters (click one to filter), then **Won · Lost** for the closed records.
  - Multi-select: Shift-click selects a range from the selected row, Cmd/Ctrl-click adds or removes one row, `Shift`+`↑`/`↓` extends. With 2+ selected, a bulk bar sets the stage, follow-up 24H/2D/1W, project and source, or removes them (two clicks). Bulk actions only touch rows that are visible under the current filters. Selection clears on page or view change.

Filters: search, account, industry (focus industries come first). Cards and rows carry a stage tag.

**Calls** (route `#/calls`, `views/calls.js`): people booked for a phone call. There are only two slots a day, **12 NOON** and **5 PM** (`SLOTS` in store.js).
- Booking sets `callAt` (the slot's start, ISO). From the board: the phone button on a card (or `C`) opens a day + slot picker inside the card (`state.ui.sched`); ⌘/Ctrl/Shift-click picks several cards and the bulk bar books them; the spreadsheet's bulk bar does the same. Only engaged people can be booked. A slot can be booked until the next one starts (12 NOON until 5 PM, 5 PM until midnight).
- While `callAt` is set (`inCalls`), the person is **off the Follow up board, the Marketing page and the Late count**. The spreadsheet still lists them, with "Call · <slot>" in the Follow-up cell.
- The page: a day strip (today + 4 days, plus later days with calls), then for the chosen day the 12 NOON and 5 PM lists. A call whose slot ended unlogged is **Missed** (`callMissed`), listed first, with a red count in the sidebar. The card on the right is the current call (`currentCall`: picked, else the first of missed + today's lists not skipped) with a `tel:` button from `phone`, next step, last touches, notes, and the log form.
- Logging (`logCall`) records a touch (needs a next step), applies the stage (Won/Lost close it, with a reason for Lost), then either **Back to Follow up** (`callAt` cleared; follow-up from a preset/date, else the stage rhythm) or **Call again** (new day + slot; the default after No answer, Voicemail or Call back). ✕ on a row (`X`) sends someone back to Follow up without a call. Logged calls today are listed under "Done today" (`kinfolk-v3-calls-done`, kept two days).
- Sheet column `call_at` (Code.gs v8). Columns `keep_updated`, `gift_occasion`, `gift_due`, `gift_status` (Code.gs v9); with an older Code.gs they stay in the browser (`apply()` keeps them across pulls).
  With an older Code.gs (before v8), bookings stay in the browser: `apply()` in sync.js keeps local `callAt` across pulls.

**Leads** (route `#/leads`; `#/sources` still works; the view lives in `views/sources.js`) has four tabs (`state.ui.pool.tab`: `warm` | `unq` | `research` | `grounds`, with counts): **To warm up**, **Unqualified**, **Research** (above), and **Hunting grounds** (the five fixed sources: **Events, Manning, Search, Social, Association**). To warm up and Unqualified are compact one-line tables showing 25 rows at a time (`PAGE`, `state.ui.pool.limit`; Show more / Show all; reset on tab, source or search change), with source chips (counts for that tab; each chip takes a dragged name).
- A **search bar** at the top (`state.ui.pool.search`, separate from Follow up's search) filters To warm up (name, organization, role, project, industry, source, next step, email, phone) and the selected source's companies and logged finds (company, industry, note, list, project, person found). While searching, the tabs show match counts, each source card shows its match count, and the source panel links to other sources that match.
- Each one shows found this week, how many companies are left to research, and how many of its people are engaged now.
- Each has an editable "where to look" note.
- You can paste a company list into a source (one per line: `company, industry, note`).
- The table lists each company and who was found there.
- Events and Association are list-based; Manning, Search and Social are open (log as you go).
- **To warm up** lists everyone at stage Prospect: new finds and anyone sent back because they went cold. Being here *is* being cold, so there's no Cold label. Sorted by date added (newest first by default), filterable by source. Each row shows **coldness** (touch count in its tooltip; the bands in the column header's tooltip): days since the last touch, or since added if never touched (Fresh 0–7, Cooling 8–30, Stale 31–90, Frozen 90+). Actions:
  - **Touch** opens the record with a touch ready; they stay in Leads and their follow-up runs on the same timer as Follow up (due → late).
  - **→ Marketing** once they respond: onto the Marketing page (next update within a week).
  - **Unqualified** when they're not a fit (e.g. can't afford it).
- **Unqualified** (its own tab) lists everyone at stage Unqualified, most recently marked first, under the same source chips and search. Actions: **Back to Leads** (→ Prospect) and **→ Marketing**.
- **Bulk source:** on To warm up and Unqualified rows, click selects one, Shift-click a range (within the same list), ⌘/Ctrl-click adds or removes one, `Esc` clears (`state.ui.pool.picked` / `anchor`, cleared on page change; `leadRowClick` in app.js). With 2+ selected a bulk bar offers **Set source…**; dragging a selected row onto a source moves all selected. The Follow up spreadsheet's bulk bar has **Set source…** too.
- **One-off fill (9 Nov 2026):** `fillMissingSources()` sets everyone without one of the five sources (blank, or an old sheet value such as `2-LinkedIn`) to Search, once per device after the first pull (meta `sourceFilled`), and the sheet is updated through the outbox. The old values survive in the sheet's "People before v5" tab.
- **Moving someone to another source:** drag a name (a To warm up or Unqualified row, or a Logged find) onto a source card or a source chip (`data-drag-person` → `data-drop-source`, `setSource` in store.js). Each row's Source menu does the same without dragging (touch screens). Only the person's `source` changes; a company-list target keeps its own source.

### Stage: the one marker

`stage`: `prospect | marketing | discovery | proposal | negotiation | won | lost | unqualified`, with `stageHistory: [{stage, at}]` appended on every change (`patchPerson`). It is the only status-like field a person has, and it decides where they show up. The engaged stages follow the standard B2B pipeline (Salesforce/HubSpot style), each with a follow-up rhythm (`cadence`, hours):

| Stage | Means | Rhythm | Shows on |
|---|---|---|---|
| Prospect | Not engaged yet, or gone cold: worth reviving | — | Leads › To warm up |
| Marketing | Contacted, no active need yet (keep me updated, gave referrals) | 1W | Marketing |
| Discovery | In conversation, finding out whether there's a need | 1W | Follow up |
| Proposal | Need confirmed; presenting the offer | 48H | Follow up |
| Negotiation | Offer on the table; terms, price, objections | 24H | Follow up |
| Won | Purchased | — | Records only (spreadsheet ▸ Records, search); Marketing too with `keepUpdated` |
| Lost | Final no, with `lostReason` | — | Records only (spreadsheet ▸ Records, search) |
| Unqualified | Not a fit: don't revive | — | Leads › Unqualified, and search |

An objection keeps a deal live; Lost is only for a final no. Cold vs Unqualified: sending someone back to Leads (`P`) means "went cold, revive later". Unqualified (`U`) means "never touch again".

Older names: v5 called Unqualified `cold`; v6 used Attention / Interest / Desire / Action for the board. `renamed()` (store.js) and `renamed_()` (Code.gs) read them as Unqualified and Marketing / Discovery / Proposal / Negotiation wherever they are still stored.

Late (an engaged person whose follow-up has passed) and Win (next step starts `SV:`/`IP:`) are derived, never stored.

**Rhythm.** With the follow-up date left unchanged: logging a touch on a board stage sets it the stage's full gap from now; moving to a board stage (drag, keys, Leads, the modal) keeps the date if it's sooner than that stage's gap, otherwise pulls it in to the gap (overdue or empty → the gap). Picking a date or preset always wins.

A Prospect, Won, Lost or Unqualified person may have no follow-up date (`followUpAt: ''`, shown "Not scheduled"); the sheet's `follow_up_at` is blank for Won, Lost and Unqualified.

**Old data.** `legacyStage` (store.js) and `legacyStage_` (Code.gs) turn the old markers into a stage, and must stay in step: a dead-end next step (Rejected, Out of Geography/Network/Country, Parked, No way in…) → Unqualified; old Cold storage or Prospect/Unqualified → Marketing if touched with a live next step, else Prospect; old Touch/WIP keep an engaged funnel stage, else Marketing/Discovery; Active lead → at least Proposal. Old history entries `cold` become `prospect`. Local data is upgraded on load (`upgradeLocal`); a pre-v5 sheet is mapped on every pull.

### Person

| Field | Notes |
|---|---|
| `id` | |
| `name`, `organization`, `role`, `industry`, `project`, `email`, `phone` | |
| `source` | One of the five sources, or blank |
| `nextStep`, `followUpAt` | |
| `lostReason` | Why a Lost deal was lost; asked for when the stage is set to Lost (sheet `lost_reason`) |
| `stage`, `stageHistory` | See Stage |
| `reportsToId`, `strength` (1–3) | |
| `createdAt`, `foundAt` | |
| `headline`, `notes` | Sheet-owned; `notes` is written only on create |
| `keepUpdated` | Won client still on the Marketing page (sheet `keep_updated`: `yes` or blank) |
| `giftOccasion`, `giftDue`, `giftStatus` | The gift tag (sheet `gift_occasion`, `gift_due`, `gift_status`) |

### Touches

A touch is append-only: `{touch_id, date, person_id, person, next_step, project}`.
- Logging a touch for someone Unqualified or Lost brings them back to Marketing. A Prospect stays in Leads (if the follow-up time was left unchanged and is overdue or empty, it moves to 24 hours from now). On the board, the stage's rhythm sets the next follow-up (see Rhythm).
- The "Log a touch now" box ticks itself when the next step changes.
- Logging a touch requires a next step.
- A **win** is a next step starting with `SV:` (site visit) or `IP:` (in-person presentation).

### Moves

- Dragging a card to another board column sets that stage. Dragging a name on Leads onto a source sets the source.
- `]` / `[` move one stage up or down (Prospect … Negotiation). Won, Lost and Unqualified don't step; set Won or Lost in the person's Stage row (or the bulk bar).
- `P` sends someone back to Leads (gone cold). `U` toggles Unqualified (back to Marketing).
- Joining or moving between board stages applies the stage's rhythm (see Rhythm).

### Targets

`{id, company, industry, hint, source, list, project, status: to_research|found|not_fit, personId, skippedAt, createdAt}`

## Focus areas and pipeline coverage (agreed 19 Dec 2026; not built yet)

**The CRM has to reflect where we're focused, and every focus project needs enough pipeline to hit its unit plan.** This section is the brief. Nothing here is coded yet: don't build it until asked, but don't make changes that work against it.

Figures (prices, sales target, units per project) are kept out of this public repo. They live in the "Simple Sales CRM" project docs: `claude/sales-forecast-2027.md` (the unit plan, with a link to the live forecast Sheet) and `claude/market-sizing-and-prioritization.md` (why these areas). Ask for them rather than guessing, and never commit them here.

### Focus areas

| Segment | Focus | Projects |
|---|---|---|
| Horizontal | Vermosa (main focus) | Crescent Grove, The Courtyards |
| | Golf | Ayala Greenfield Estates, Anvaya Cove lots |
| | Nuvali | Enara, Arcilo |
| Vertical | Golf (main focus) | Anvaya Cove Searidge |
| | Parklinks | Parklinks North & South |
| Special | One unit a year | Any special-inventory project |

Each focus project has a unit plan in the forecast doc. Not in focus for now: Gardencourt, Arbor Lanes, Lanewood Hills, Miravera. People on them stay in the CRM; they just carry no unit target.

### Project tags must match the focus

A person's `project` (and every touch's `project`) comes from the sheet's **Projects** tab. The codes (confirmed 19 Dec 2026):

| Code | Project | In focus |
|---|---|---|
| CGV | Crescent Grove at Vermosa | Yes |
| CYD | The Courtyards at Vermosa | Yes |
| AGE | Ayala Greenfield Estates | Yes |
| ACL | Anvaya Cove lots | Yes |
| ACS | Anvaya Cove Searidge | Yes |
| EN | Enara at Nuvali | Yes |
| ARC | Arcilo at Nuvali | Yes |
| PNST | Parklinks North & South | Yes |
| SPC | Special inventory (name the project in the next step) | Yes |
| GCR | Gardencourt Residences | No |

AC (Anvaya Cove) is retired: it's split into ACL and ACS. Old touches keep AC, since touches are append-only; read AC as "Anvaya Cove, lots or Searidge not known". People still tagged AC should be re-tagged ACL or ACS by hand.

Adding or changing rows on the Projects tab needs no code; Kinfolk already reads it.

### Sufficient pipeline per project

Pipeline = engaged people (Discovery, Proposal, Negotiation) tagged with that project. Marketing, Prospect, Won, Lost and Unqualified don't count. Someone in Calls still counts at their stage.

Proposed rule, until conversion data says otherwise: **at least 3 engaged people per planned unit, with at least 1 of them in Proposal or Negotiation.** A project with no planned units needs no pipeline, but its focus area still needs one of its projects covered.

When this is built, it should:
- show each focus project's engaged count against its need, with Proposal+ called out separately, and flag the projects that are short;
- treat a missing project tag on an engaged person as a gap to fix (everyone engaged should carry one);
- read the unit plan from the sheet (e.g. a units column on the Projects tab) rather than hard-coding it, so a new forecast needs no deploy and no figures land in this repo;
- respect the existing model: stage stays the only marker, coverage is derived and never stored.

## Keyboard

Shortcuts are ignored while typing, while a modal is open (except `Esc`), or when a modifier key is held.

- **Calls:** `1`–`4` outcome (Connected, No answer, Voicemail, Call back), `Enter` save & next, `S` skip, `↑`/`↓` or `J`/`K` pick from the list, `X` back to Follow up, `E` open the record. On Follow up, `C` books a call for the selected card.
- **Anywhere:** `G` then `H`/`F`/`C`/`M`/`G`/`L` switches page (Home, Follow up, Calls, Marketing, Gifts, Leads; `T` → Follow up, `S` → Leads), `N`/`Q` adds a person, `?` shows the help.
- **Leads › Research:** `S` skips, `X` marks not a fit, `L` logs a find, `Enter` saves.
- **Leads:** `F` or `/` jumps to search.
- **Follow up:**
  - `↑`/`↓` or `J`/`K` move up and down a column (they stop at the ends). `←`/`→` or `H`/`L` jump to the same row in the next column that has cards. In the spreadsheet only up and down apply. `Esc` clears the selection, `F` or `/` jumps to search.
  - With someone selected: `T` touch, `]`/`[` stage up/down, `P` back to Leads, `U` Unqualified on/off, `1`/`2`/`3` snooze 24h/2d/1w, `E`/`Enter` edit. With several rows selected in the spreadsheet, the same keys apply to all of them (`U` makes all Unqualified, or all back to Marketing if they're all Unqualified already).

## Persistence

`localStorage` keys:
- `kinfolk-v3-people`, `kinfolk-v3-touches`, `kinfolk-v3-targets`, `kinfolk-v3-meta`, `kinfolk-v3-outbox`;
- `kinfolk-sync-v1`, which holds `{url, token}` and is shared with v2 on purpose.

Saved people in the old shape (`funnel`, `cold`, `unqualified`, `activeLead`, `stage: touch|wip`, or `contacted: false`) are upgraded to one `stage` on load.

On first load, v3 migrates the v2 keys (`kinfolk-pipe-v2`, `kinfolk-touches-v1`, `kinfolk-meta-v1`, `kinfolk-outbox-v1`), keeping the funnel fields. With no data at all, it starts with demo people plus a sample Association list (target ids `demo*`). Those demo targets are discarded on first sync.

## Google Sheets sync

- `GET ?token=` returns `{version, people, touches, projects, groups, targets, sources}`.
- `POST {token, ops}` applies these ops: `upsertPerson`, `deletePerson`, `logTouch`, `upsertTarget`, `deleteTarget`, `upsertSource`, `renameGroup`. Requests are sent as `text/plain`, so there's no CORS preflight.

Behaviour:
- Actions in `store.js` emit ops. Person updates send only the changed sheet fields.
- The outbox flushes about 1 second after a change, in batches of 40, and survives reloads and offline periods.
- Kinfolk pulls on start, on tab focus, when the connection comes back, and every 5 minutes, but only once the outbox is empty.
- Connecting replaces local people with the sheet's.
- `version >= 3` turns on target and source sync. With an older `Code.gs`, targets stay local and the UI says so. The first v3 pull uploads any targets that were created locally.

Sheet columns:
- `funnel_stage` holds the stage, `stage_history` its JSON log.
- `status` is a mirror for the Dashboard and dropdowns: `Prospect` (prospect), `Touch` (any engaged stage), `Cold` (won, lost, unqualified: off the pipeline; the old dropdown has only these three). Kinfolk always sends `status` and `funnel_stage` together.
- `follow_up_at` is blank for Won, Lost and Unqualified, and may be blank for a Prospect.
- `lost_reason` holds `lostReason` (v7; added at the end of People if missing).
- `active_lead` is retired: v5 clears it once and no longer writes it.

`Code.gs`:
- It writes only the fields on its writable list.
- It keeps formula cells intact whatever columns they sit in.
- It adds any missing columns at the end, and creates the `Targets` and `Sources` tabs.
- Kinfolk menu ▸ **Merge duplicate people…** (`findDuplicates_` / `mergeDuplicates_`) groups rows whose names match once case, spaces and doubled letters are ignored, plus a nameless row whose next step is such a name. It shows the groups and asks first; then the most recently touched row is kept, its blank cells are filled from the others (notes are joined), their touches move to it, and the other rows are deleted.
- v5 migrates every People row to one stage the first time it runs (copying People to "People before v5" first), tracked by the `KINFOLK_STAGES_V5` script property. On a sheet v5 already migrated, `renameStages_` renames once per step in `funnel_stage` and `stage_history`: v6 `cold` → `unqualified` (`KINFOLK_STAGES_V6`), then v7 attention/interest/desire/action → marketing/discovery/proposal/negotiation (`KINFOLK_STAGES_V7`). A v4 sheet goes straight to v7 stages. `version >= 6` sets `state.sync.v6`, `>= 7` sets `state.sync.v7`; an older sheet is mapped on each pull (`legacyStage` before v5, `renamed` after) and Leads shows a notice.

## Invariants

- Marketing people are never on the board or Late; a gift never moves anyone.
- A booked call (`callAt`) hides someone from the Follow up board and the Late count; only engaged people can have one, and Won/Lost/Unqualified clear it.
- Stage is the only marker. Late and Win are derived. Prospects, Won, Lost and Unqualified people never enter the board or the Late count. Won and Lost show only under Records and in search; Unqualified only in Leads › Unqualified and in search.
- Finds count toward the daily goal. A touch does not.
- A touch is always date + next step + project.
- Kinfolk never writes sheet-owned or formula columns.
- Existing local data must keep loading. New fields need safe defaults in `blankPerson`.
- `Esc` closes modals. Tap targets stay at least 44px on touch screens. Below 760px the left sidebar becomes a bottom bar, and the Leads lists turn into cards.

## Look

Figma-inspired (Nov 2026): Inter, a white sidebar (pages, pipeline counts per stage, won/lost in 30 days, sync, shortcuts), white top bar per page, 1px `--line` borders, blue `--accent` primary buttons and `--select` blue outline for selection. Each stage has its own colour (`--s-bg`, `--s-ink`, `--s-dot` on `.s-<stage>`): Marketing green, Discovery purple, Proposal orange, Negotiation blue; Late is red. Stage tags carry a dot.
