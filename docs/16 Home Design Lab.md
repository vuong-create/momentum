# Home design exploration — Test only

Open `/design-lab.html` in a Momentum Test build, or use the link in the Test banner.
This is a standalone React entry, not a replacement Home page. It does not import
the application, database, experience provider, migrations, or activity services.
All example tasks and saved states live in memory and reset on reload.

## Directions

- A / Precision: vertical icon rail, task-first workspace, secondary right column.
- B / Editorial: horizontal navigation, warm charcoal surfaces, quieter clock,
  larger date typography, quote-led companion column with XP below.
- C / Instrument: squared panels, compact date/time readout, progression and
  reflections in a horizontal strip, two-column tasks at wide widths.
- D / Orbit (default): a more substantial redesign requested after A–C. SVG dot
  texture (no gradient), separate floating dock, live 12-hour clock with a day-position
  scale, manually browsable quotes, orbital XP instrument, and tiled Chinese idiom.
  The compact task workspace stays primary. Completing a sample task gives 4 demo
  XP, reversible on reopen; this is not a change to the real XP rules. Clicking the
  rank reveals sample pillar levels. All state remains ephemeral.

All retain Geist, Geist Pixel, Cormorant quotes and the actual navigation SVGs.
There are no gradients or added packages. Weekly progress and Thoughts are visual
samples of existing features, not new data models. Navigation samples are not
links; completion, add task, quote saving and direction/scale controls are interactive.
The preview defaults to 125% CSS zoom; use browser 100% while comparing so zoom
does not compound. This is not the pending application-wide scale setting.

## Skill application

UI UX Pro Max's `personal productivity dark dashboard` design-system search
returned useful flat-surface and density guidance but an inappropriate marketing
pattern and light palette. These were rejected rather than persisted as a master.
The narrower `dark mode dashboard` style search returned `dark-mode-oled`:
dark neutral surfaces, legible contrast, visible focus, restrained motion.
React `component state isolation` guidance supports local ephemeral sample state.
Existing fonts, custom icons and no-gradient requirements override catalog defaults.

The follow-up `futuristic dashboard dark HUD` design-system search and `HUD sci-fi`
style search returned HUD / Sci-Fi FUI. Orbit adopts its fine-line instrumentation,
dark surfaces and progress geometry, but rejects marketing-tour structure, neon
overload, blinking/scanning loops and replacement fonts. Motion is limited to
interaction feedback and short quote transitions, with reduced-motion support.

## Approval boundary

Evan approved Orbit as the visual direction, and requested an icon exploration.
This is still a prototype, not a production implementation. Do not apply it to
real Home or change data behavior without approval.
Only the Test build includes this page. Production build inputs remain unchanged.

## Orbit icon proposal

The comparison board pairs all nine original symbols with custom 32-unit SVGs.
The proposed set uses fine consistent strokes, angular silhouettes and the existing
pillar palette. The Chinese symbol is drawn as paths rather than font text. The
brand stays abstract with no M. A preview-only React context switches the dock,
task icons and XP mark together; production NavigationIcon is not modified.

Two searches for icon consistency returned no matching catalog rows. This proposal
uses the skill's general stroke/size/contrast guidance, not a retrieved icon family.
Vectors are authored locally; no icon library or image generation is involved.
Evan approved Momentum, Planner, Athletics, Finance, Library and Settings. Keep
those six SVGs unchanged. Evan then selected H1 (essential home), C1 (open 中文)
and K1 (knife and cutting board). These are now applied throughout Orbit's preview.
The refinement board offers H1–H3 homes, C1–C3 中文 treatments and K1 knife/board,
K2 cloche, K3 steam bowl. Cooking is explicitly free to move beyond the skillet.
The other alternatives remain comparison-only. Both boards and the
original/new toggle are sample-only.

## Planner + Habits exploration — November 30

Open the Orbit page selector → Planner + Habits preview, or
`/design-lab.html?concept=d&page=planner` in the Test build.

Habits has a dedicated full-width workspace beside Weekly planner, rather than
remaining a collapsible manager embedded above the calendar. Its own Rhythm &
history and Manage habits views leave room for future habit features without
crowding the calendar. No empty future-feature tabs are added.

- Sunday–Saturday calendar with a selected-day agenda, today marker, segmented
  weekly progress, compact composer, and expandable sample-week task ledger.
- Independent Habits component: 12/26-week square-pixel heatmap, named habit
  filter, numeric legend, arrow-key navigation and exact selected-day details.
- Sample fixed-day schedules and flexible weekly targets; create/edit a habit,
  plan a flexible habit for today without duplication, and check in or reopen.
- Planner and Habits share in-memory completion state. The separate Home concept
  is not connected yet. Leaving the Planner preview or reloading resets it.
- This is visual/interaction exploration, not a replacement for the existing
  month overview, presets, recurrence exceptions, completion attribution or
  activity editing. Preserve those real features during eventual integration.

The existing implementation was inspected in PlannerPage, HabitManager,
ProgressPage and habitService. Production history uses completion dates and
versioned schedule periods; do not replace that with this simpler sample model.
All real database services, schemas and records remain untouched.

The HUD/Sci-Fi search supports fine instrumentation and dense dark layouts. Retain
the approved fonts/palette and reject neon/scanning animations and gradients.
Heatmap guidance supports the numeric labels, legend and keyboard-accessible
day details; no chart dependency was needed.

Before real-data integration: carry over recurrence periods and exceptions,
retain full historical attribution, test future scheduling and duplicate
prevention, and verify linking across Home, Planner and Habits. Future streaks,
targets and other habit features should build on those shared records, not a
second habit-only task database.

## Finance exploration — November 30

Open Finance preview in Orbit, or use
`/design-lab.html?concept=d&page=finance` in the Test build.

Only **Overview and Reports** are retained after review. Ledger, Budget, Goals
and Accounts keep their existing production design; their experimental replacements
are no longer offered in the preview. No production Finance code was changed.

- Overview: compact 17-category grid, directly labeled six-month cash flow,
  recent activity and recurring reminders; no account balances or net worth.
- Reports: month/year expense composition, expandable category details, cash flow
  and illustrative manual net-worth snapshots. Annual demo covers June–November.
- Neutral black/charcoal/grey backgrounds, cards and controls; no navy surfaces
  or gradients. Pastel chart accents remain to distinguish categories.
- All values are fictional, in-memory samples. No database access, real budget
  changes or migrations. Privacy masks displayed amounts.

Before integration, preserve all existing Ledger, Budget, Goals and Accounts
functionality and designs, including CSV import/export, validation, recurrence,
rollover, monthly closing, adjustments and category management.

## Athletics exploration — November 30

The Athletics preview has Current Block and Build / Edit Block, neutral charcoal
surfaces, seven desktop day columns and stacked phone days. Sample sessions support
drag or select-based movement, completion, additions, removal undo, and draft edits.
No real Planner or block data is read or changed. Reload resets the sample week.

This is a layout study, not a replacement training engine. Preserve block/date
selection, workout tray, Block Dump, structured exercises, scheduling review,
Planner links and completion-date synchronization during eventual integration.

## First live integration — December 1

The momentum-test build now enables an `instrument-system` presentation layer
around the real app. Home uses the real task, reflection-save and XP services.
Its half-hour clock bar resets at :00/:30. Approved icon vectors are used by the
test app. Home's weekly progress and Thoughts functionality remain intact.

Planner, Progress/Habits and Athletics receive neutral panels and compact styling
without replacing their existing editors, calendars, dialogs or service calls.
Finance changes target Overview and Reports only: real budget remaining, income,
contribution summaries, category grids and a directly labeled SVG composition chart.
Additional existing report tools remain available. This first pass is not a
pixel-for-pixel replacement of every preview screen.

No schema, migration, finance calculation, scheduling or backup service changes.
The normal production build retains the previous Home and icons. Rollout is
gated by VITE_MOMENTUM_TEST and has not been enabled for production.

Checks: use `playwright.instrument.config.ts` for existing real-data workflows
against Test mode and `instrument-integration.spec.ts` for built preview checks.
All test data belongs to isolated automated browser contexts, not the daily app.

