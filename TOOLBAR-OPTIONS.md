# Scan toolbar — hidden tools, today plus ten options

Prototype for user testing. Press **T** then a number (**0**–**10**; for T+10 press **T**, **1**, **0** in quick succession) on the scan page to switch between options. **T+0 is today's product**, kept in the prototype so every option can be compared against the thing it is replacing. The badge above the toolbar shows which one is active.

The options are ordered as a story. Each one answers a weakness in the one before it, so they are best walked through in order rather than compared cold.

---

## The problem

A set of scanning tools lives in a hidden menu that only appears when the user presses on the screen. Nothing on screen says it is there.

Three consequences:

1. **Nothing signals the tools exist.** A user who never presses the screen never learns that Trim, Appliance scan, Saliva detection or Delete segment are available. Discovery depends on someone telling you, or on a lucky press.
2. **The gesture competes with the model.** The same screen area is used to rotate and inspect the 3D scan, so the reveal gesture sits on top of the main interaction rather than beside it.
3. **It does not scale.** Every tool added to that menu is added to a place users already cannot see. The menu gets longer while staying invisible.

**What we are looking for:** a place for these tools that is visible without a gesture, obvious in what it does, and still works when the tool count grows.

Today there are four hidden tools: **Trim**, **Appliance scan**, **Saliva detection**, **Delete segment**. That number is already growing: **Guide scan** is a fifth, and the prototype carries it in every option so each one can be judged on how it absorbs another tool rather than on how it looks with today's four.

---

## What every option shares

So the comparison is about structure, not detail, all the options behave the same way in these respects:

- **Same order everywhere.** All the options run the tools in the same three groups — what you are looking at (Monochrome, Feedback, Guide scan, Saliva detection), what you are editing (Prep edit, Trim, Swap arches, Undo), then what changes the scan (Appliance scan, Delete segment). T+2 draws a line between them and T+8 turns them into tabs; the rest simply follow the order, so a tool sits in the same place in the row whichever option you are in.
- **Same tools, same icons, same labels** everywhere — the two settings read as features, **Appliance scan** and **Saliva detection**, rather than as commands ("Enable appliance scan", "Disable Saliva Detection"). Delete segment is always last, being the destructive one.
- **Expand / collapse.** Collapsed shows icons only; expanded adds a text label under each button. Labels wrap to two lines when needed.
- **Delete segment asks first** — "Are you sure you want to permanently delete this scan segment?" with Yes / No.
- **Tools toggle independently.** Appliance scan and Saliva detection can both be on at once; turning one on no longer turns another off.
- **State is shared across options.** A tool switched on in one option reads as on in all the others, so testers can move between them mid-session.

### A note on labels and language

The whole prototype is in English. Every label in it is close to its shortest possible form, and **most languages will need more room** — German, French and Hebrew all run longer for these terms. Any option whose layout depends on labels staying short is weaker than it looks on these screens. This is the single biggest reason the widest options worry us, and it is worth keeping in mind throughout.

---

## T+0 — Today

The baseline, for reference. The toolbar holds only the primary buttons and the expand / collapse control. The four tools are nowhere on screen: a press on the scan opens a dropdown list where the finger landed, and picking a tool simply activates it.

Three notes on the prototype: T+0 uses a press-and-hold of about half a second so it does not fight with rotating the model; the tools it activates share state with every other option, so a tester can switch to T+1 and see what they turned on; and its menu holds only today's four tools — Guide scan is deliberately absent, because T+0 is today and today has nowhere to put it.

**Pros**
- The toolbar stays as small as it can be — nothing competes with the model for space.
- The menu appears under the finger, so the tool is where the hand already is.
- The list names every tool in words, which is clear once it is open.

**Cons**
- **Nothing on screen says the tools exist.** This is the problem we are trying to solve: users find these tools only if someone shows them.
- **The gesture sits on top of the main interaction.** The same area is used to rotate and inspect the scan, so the two compete.
- **It hides the growth.** Every tool added lands in a place nobody can see, so the cost of a longer menu is invisible until a user is lost in it.
- No state is shown anywhere: nothing tells the user whether saliva detection is currently on.

---

## T+1 — Everything inline

**The starting point.** We put every tool in the toolbar at once, so nothing is hidden at all.

It works, and it answers the discovery problem completely. But it is **long, and it takes a lot of space** — in English. Translated, it gets longer. That is what pushed us to keep looking: as a long-term home for a growing tool set, we do not think it is scalable enough.

**Pros**
- **Nothing is hidden. The only option that fully solves discoverability** — what exists is what you see.
- Fewest taps of any option: every tool is one tap, always, from anywhere.
- Simplest model to explain and the simplest to build; no menu state to get wrong.
- Button positions are fixed, so users build muscle memory quickly.

**Cons**
- **Scales worst.** It is already wide with five extra tools; each new one makes it wider or pushes it onto a second line.
- **Localisation makes it worse.** The expanded labels are the widest part, and they grow with translation.
- Takes the most horizontal space, so on smaller screens it covers a good part of the scan.
- All tools look equally important — a rarely used setting sits beside the most-used one, which makes the common tools harder to find.

---

## T+2 — The same buttons, grouped

**Same tools as T+1, in an order.** Nothing is hidden and nothing moves off the toolbar; the only change is that the buttons are sorted into three groups with a thin divider between them:

- **What you are looking at** — Monochrome, Feedback, Guide scan, Saliva detection
- **What you are editing** — Prep edit, Trim, Swap arches, Undo
- **What changes the scan** — Appliance scan, Delete segment

The point is that T+1's real problem is not only width — it is that every button looks equally important. A divider costs a single pixel of width and gives the eye somewhere to land, so a user looking for an editing tool can skip two thirds of the row.

**Pros**
- **Keeps T+1's discoverability in full** — every tool is still on screen and still one tap away.
- **Groups without a second surface.** Unlike T+3, there is only one place to look; unlike T+8, no tab hides the tools that are not in the active group.
- Dividers cost almost nothing in space, so the toolbar is no wider than T+1.
- The grouping is a cheap way to test whether our categories match how clinicians think, before spending a tab strip on them.
- Position is still fixed, so muscle memory works as well as in T+1.

**Cons**
- **Does not solve scale.** The row is as long as T+1's, and each new tool still makes it longer or wraps it.
- Localisation is no better — the widest labels still set the width.
- Dividers are a weak signal: they separate, but they do not name. A user who cannot classify a tool gets no help finding it.
- Three groups of two to four buttons is close to the point where naming them (T+8) reads more clearly than dividing them.

---

## T+3 — The same buttons, scan settings split into the corner

**T+2's grouping, taken off the toolbar.** Appliance scan and Saliva detection belong to *how the scan behaves* rather than to *editing the model*, so instead of dividing them from the other tools we pulled those two out of the toolbar altogether, into switches in a small card at the bottom-right. Trim and Delete segment stay in the toolbar.

Where T+2 separates the settings with a line, this separates them with distance — and buys a shorter toolbar for it.

**Pros**
- **Groups by meaning, like T+2, but pays for it:** the toolbar gets shorter instead of only better sorted.
- The two settings are **always visible with their current state** — no press, no menu, no guessing whether saliva detection is on.
- Takes pressure off the toolbar: it stays shorter than T+1, and the corner is otherwise unused space.
- The switch shows the state of the feature rather than offering a command, which is easier to parse at a glance than a button that has to be read as on or off.

**Cons**
- **Two places to look for tools.** A user who knows the toolbar may never look at the corner, and vice versa.
- The card occupies a corner of the scan area permanently, whether or not it is needed.
- **Scales only for settings.** A new action still has to go in the toolbar, so the T+1 width problem comes back with the next tool.
- Bottom-right is a reach on a large screen, and may collide with other UI later.

---

## T+4 — Flyout row behind a "⋮"

**The thinking:** if showing everything is too wide, put the secondary tools one tap away instead — but behind a button that is always visible, not behind a press on the model. A "⋮" at the end of the toolbar opens a second row of tools directly underneath — Guide scan, Saliva detection, Trim, Appliance scan, Delete segment, in the shared order — and that row stays open until the user closes it.

This keeps the toolbar short at rest and keeps the tools in the toolbar's own language: the same buttons, the same labels, one row lower.

**Pros**
- One visible, permanent entry point. The tools are never more than one tap away, and the "⋮" is always on screen.
- Costs almost no width at rest — one 60px button — which is the main thing T+1 could not do.
- The open row stays open, which suits turning on two settings in a row.
- The row sits directly under the toolbar, so it reads as part of it rather than as a separate surface.

**Cons**
- **The tools are hidden again.** "⋮" says there is more; it does not say what. Discovery is better than a press on the model, but not solved.
- Two rows of buttons when open — on a small screen, a noticeable chunk of the scan area.
- The user has to close the row themselves, so it may sit open over the model.
- The open row scales horizontally, so it hits the same width limit as T+1, just later.

---

## T+5 — Flyout row, and the tool joins the toolbar

Same "⋮" and same row as T+4, with two differences: picking a tool closes the row, and that tool then **appears in the main toolbar** as its own button. Tapping it there turns it off.

The idea is that the toolbar shapes itself around what this clinician actually uses, instead of showing everything to everyone.

**Pros**
- **Tools in use stay visible.** After the first use, the tool is in the toolbar and needs no menu the second time.
- Self-tidying: the row closes on its own, so the scan area clears straight away.
- A middle ground between "hidden" and "all on screen" that stays narrow for users who only need one extra tool.

**Cons**
- **The toolbar changes shape as tools are picked**, so buttons move between sessions and muscle memory is harder to build.
- No first-time discovery: until a tool is used once, it is behind the "⋮".
- Turning a tool on happens in the menu, turning it off happens in the toolbar — one tool, two places.
- With several tools active it grows as wide as T+1.

---

## T+6 — Dropdown list with toggles

The "⋮" opens a vertical list instead of a row: small black icons with full text labels. Actions first (Trim, Delete segment), then a separated **Scan settings** section where Guide scan, Saliva detection and Appliance scan are switches that flip in place without closing the menu.

This takes T+3's idea — actions and settings are different things — and puts it inside one menu rather than in two places on screen.

**Pros**
- **Every tool is named in words**, not just an icon. The clearest option for a first-time user.
- Actions and settings are visibly different: one runs and closes, the other toggles and stays, with state shown on the switch.
- **Scales best of all the options.** A list takes many more items without redesign, and more sections can be added as groups.
- **Handles translation well** — a list grows downwards, where there is room, instead of sideways.
- Narrow and vertical, so it covers little of the scan.

**Cons**
- Still gated behind the "⋮" — discovery is no better than T+4.
- The dropdown covers part of the model while open.
- List rows are smaller targets than the 60px toolbar buttons, though still above the touch minimum.
- Two visual languages in one product: small list icons here, large toolbar icons elsewhere.

---

## T+7 — Dropdown list, with Undo in it

T+6 exactly, with one change: **Undo moves off the toolbar into the dropdown**, as an action row above Delete segment. Picking it closes the menu and opens the Undo tool at the bottom-left of the screen. Undo never appears in the toolbar itself; the panel is closed from its own X or by accepting. T+6 and T+7 both use the scanner-style Undo panel (white card, undo and redo icons, Accept).

The question this answers: does a tool that is not used on every scan need a permanent toolbar slot? If T+7 tests as well as T+6, the toolbar loses a button for free.

**Pros**
- **One button shorter than T+6** — the shortest toolbar of any option that keeps a menu.
- Undo is named in words in the list, the same as the other actions.
- Tests whether a toolbar slot can be earned by use rather than given by default.

**Cons**
- **Undo goes from one tap to two**, and it is often the tool a user reaches for in a hurry, right after a mistake.
- Users who already know where Undo sits in today's toolbar will look for it there first.
- The menu now mixes a recovery action with tools that change the scan, which may blur what the "⋮" is for.

---

## T+8 — Categories

No hidden menu at all. Tabs across the top of the toolbar — **View**, **Edit**, **Scan** — with the tools for the active tab in the row beneath. A chevron in the tab strip collapses the tool row.

- **View** — Monochrome, Feedback, Guide scan, Saliva detection
- **Edit** — Prep edit, Trim, Swap arches, Undo
- **Scan** — Appliance scan, Delete segment

Where T+3 sorted the tools into two places on screen, this sorts them into named groups in one place — and it is the only option besides T+1 where nothing sits behind a "⋮".

**Pros**
- **No hidden menu.** Every tool is one visible tab away, and the tab names hint at what is inside.
- **The best answer to growth.** New tools join an existing category, or a fourth tab is added; the toolbar never gets longer.
- A familiar pattern — this is how Office and most editors organise a large tool set.
- Categories teach the tool set: a user learns that scan settings live under "Scan".
- Toolbar width stays fixed as tabs change, so nothing jumps around, and translation lengthens tab labels only.

**Cons**
- **The tallest option** — a tab strip plus a tool row takes real vertical space above the model.
- Tools in other tabs are one tap away rather than visible, so it does not fully solve "I can see what exists".
- Only works if the categories are obvious. A tool a user cannot classify is a tool they cannot find, and our grouping is a first guess that testing should challenge.
- Heavier than the tool count justifies today — three tabs for about ten tools.

---

## T+9 — Vertical rail

The toolbar turns on its side: a column down the right edge holding every tool, with no menu anywhere. Collapsed it is a 60px strip of icons; expanded, each row becomes an icon with its **label beside it**, and the rail widens.

The design choices behind it, and why:

- **Labels beside the icon, not under it.** A column can afford width, so a longer label lengthens the row rather than wrapping to two lines. This is the option that handles translation most gracefully — German or Hebrew simply makes the rail a little wider.
- **Down the right edge.** Screens here are wider than they are tall in pixels, but the sides are the emptiest space, and the scan sits centred. A rail takes width the model was not using; the horizontal toolbar takes height above the model, where it competes.
- **Grouped with rules** — the same three groups as T+2, separated by rules, so a long column still reads as sections rather than one undifferentiated list.
- **The collapse control sits at the top** of the rail, where the eye starts, with the chevron pointing toward the edge it collapses into.
- **Full-row hit targets** of 60px, active state on the whole row — the standard for vertical navigation, and a bigger target than an icon alone.

**Pros**
- **Nothing hidden and no menu**, like T+1, but without eating the width the scan needs.
- **Scales down the screen**, the direction with the most room. Adding a tool costs one row, not a redesign, and a full rail can scroll.
- **Best behaviour under translation** of any option, because labels grow into width the layout can give.
- Labels sit on the reading line beside the icon, which is easier to scan quickly than a grid of centred captions.
- Familiar from editors and design tools, so the pattern needs no explanation.

**Cons**
- **It is a bigger change** than the others — the toolbar moves rather than reorganises, so it touches the rest of the scan layout.
- Expanded, the rail is a permanent vertical band over the scan area; unlike a menu, it does not go away.
- On a short screen the column can run out of height and need scrolling, which hides tools again at the bottom.
- Breaks with the horizontal toolbar used elsewhere in the product, so this screen would stop matching its neighbours.

---

## T+10 — Expand reveals the extra tools

No "⋮" and no tabs. The toolbar has one control, the expand / collapse button it already has, and that control does two things at once: **collapsed** shows the primary tools as icons; **expanded** adds the labels *and* the five extra tools in the same row.

The bet is that one control is easier than two. A user who expands the toolbar to read the labels finds the extra tools in the same motion, without having to know that "⋮" means anything.

**Pros**
- **One control, one mental model.** Nothing to learn beyond the button that is already there, and no second trigger competing with it.
- Collapsed, the toolbar is as short as T+4's — no width is spent on tools that are not in use.
- Expanding is already the thing users do when they want to read what a button is, so the extra tools appear exactly when someone is looking for clarity.
- An active tool stays pinned in the toolbar when collapsed again, so a running tool never disappears.

**Cons**
- **One control now means two things**, which is the usual argument against it: "show me the labels" and "show me more tools" are different intentions sharing one button.
- Collapsed, the extra tools are as invisible as they are today — nothing hints that expanding reveals more.
- Expanded is the widest state of any option, since labels and extra tools arrive together.
- The toolbar changes width dramatically between states, which moves everything else around it.

---

## Comparison

| | Discoverable without a press | Scales with more tools | Space cost | Taps to reach a tool | State visible at a glance |
|---|---|---|---|---|---|
| **T+0** Today | **No** | Hides the problem | **None** | Press + 1 | **No** |
| **T+1** Everything inline | **Yes** | **Worst** | High, and worse translated | **1** | **Yes** |
| **T+2** The same buttons, grouped | **Yes** | **Worst** | High, and worse translated | **1** | **Yes** |
| **T+3** Scan settings in the corner | **Yes, for settings** | Only for settings | Moderate | **1** | **Yes** |
| **T+4** Flyout row | No | Moderate | Low closed, high open | 2 | While open |
| **T+5** Flyout, tool joins toolbar | After first use | Moderate | Low, grows with use | 2, then 1 | Yes, once used |
| **T+6** Dropdown with toggles | No | **Best** | Low | 2 | Yes, in the menu |
| **T+7** Dropdown, Undo in it | No | **Best** | **Lowest with a menu** | 2, Undo included | Yes, in the menu |
| **T+8** Categories | Partly — tabs are visible | **Best** | **Highest** | 2 | Within the active tab |
| **T+9** Vertical rail | **Yes** | **Best** | Width, not height | **1** | **Yes** |
| **T+10** Expand reveals tools | No, but no menu either | Moderate | Low collapsed, highest expanded | 2, then 1 | When expanded |

---

## What to watch in testing

Run **T+0 first with every participant**, before showing any option. It is the only way to measure the problem rather than assert it: if users find the tools unprompted today, the case for change is weaker than we think; if they do not, that number is the strongest argument in the deck.

The ten split into four answers, and the sessions should tell us which problem is worth solving first:

- **T+1, T+2, T+3, T+9** spend screen space to buy visibility. They fix "I did not know there were tools" and pay for it in width — T+9 in a direction the scan was not using. T+2 is T+1 with the buttons sorted, so the pair tells us how much of T+1's problem is width and how much is order.
- **T+4, T+5, T+6, T+7** keep a menu and make it better. They fix "the menu is unclear" but leave first-time discovery where it is.
- **T+8** bets the tool set will keep growing, and spends vertical space on categories to buy that room.
- **T+10** removes the second control entirely and folds the tools into the expand the toolbar already has — the fewest controls of any option, at the cost of one button meaning two things.

Questions worth putting to users:

1. Without being told, do they find Trim? This is the honest discoverability test, and only T+1, T+2, T+3, T+8 and T+9 should pass it.
2. Can they tell whether Saliva detection is currently on? T+1, T+2, T+3 and T+6 show it; the others do not until opened.
3. When they want Delete segment, where do they look first? That answer tells us whether the grouping shared by T+2 and T+8 matches how clinicians think.
4. Does the toolbar get in the way of the scan? Ask after a full scan, not while looking at a static screen — the space cost only bites during real work.

A combination is likely to beat any single option: **T+3's corner switches for settings plus T+6's clear list for actions** covers both halves of the problem, at the cost of two places to look. Worth building as an eleventh option if the sessions point that way.
