---
name: MetroMind
description: "V0.8 pairs Paris Métro wayfinding with a moving map, player replays and a 30-year planning benchmark."
colors:
  night: "#101f48"
  gold: "#ffcd32"
  gold-hover: "#ffdf76"
  mint: "#80ded0"
  accent: "#164b86"
  route-first: "#076e65"
  route-second: "#934284"
  disc-first: "#49d9bc"
  disc-second: "#ffa1d0"
  steps: "#af267a"
  paper: "#fffdf3"
  ink: "#101e42"
  shade: "#48556c"
  rule: "#d8d8cb"
  white: "#ffffff"
  scores: "#f0ecdc"
  secondary: "#e8eadf"
typography:
  display:
    fontFamily: "Source Sans 3 Variable, sans-serif"
    fontSize: "clamp(50px, 5.65vw, 93px)"
    fontWeight: 775
    lineHeight: 0.99
    letterSpacing: "-0.038em"
  headline:
    fontFamily: "Source Sans 3 Variable, sans-serif"
    fontSize: "clamp(28px, 3vw, 40px)"
    fontWeight: 730
    lineHeight: 1.1
    letterSpacing: "-0.026em"
  title:
    fontFamily: "Source Sans 3 Variable, sans-serif"
    fontSize: "32px"
    fontWeight: 765
    lineHeight: 1.06
    letterSpacing: "-0.028em"
  body:
    fontFamily: "Source Sans 3 Variable, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.45
  label:
    fontFamily: "Source Sans 3 Variable, sans-serif"
    fontSize: "15px"
    fontWeight: 650
  ticket:
    fontFamily: "Source Sans 3 Variable, sans-serif"
    fontSize: "17px"
    fontWeight: 730
  station:
    fontFamily: "Source Sans 3 Variable, sans-serif"
    fontSize: "14px"
    fontWeight: 750
  clock:
    fontFamily: "Source Sans 3 Variable, sans-serif"
    fontSize: "29px"
    fontWeight: 720
    lineHeight: 1.1
    letterSpacing: "-0.035em"
rounded:
  row: "3px"
  field: "4px"
  ticket: "5px"
  panel: "6px"
  disc: "50%"
spacing:
  tight: "6px"
  small: "8px"
  control: "12px"
  field: "15px"
  gutter: "20px"
  board: "25px"
components:
  station-bar:
    backgroundColor: "{colors.night}"
    textColor: "{colors.white}"
    height: "76px"
  button-ticket:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.night}"
    typography: "{typography.ticket}"
    rounded: "{rounded.ticket}"
    padding: "12px 20px"
  button-ticket-hover:
    backgroundColor: "{colors.gold-hover}"
    textColor: "{colors.night}"
  button-run:
    backgroundColor: "{colors.night}"
    textColor: "{colors.white}"
    rounded: "{rounded.field}"
    padding: "9px 13px"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "9px 13px"
  scenario:
    backgroundColor: "{colors.white}"
    textColor: "{colors.night}"
    rounded: "{rounded.field}"
    height: "48px"
    padding: "11px 13px"
  invitation:
    backgroundColor: "{colors.white}"
    textColor: "{colors.night}"
    rounded: "{rounded.field}"
    width: "100%"
    padding: "11px 13px"
  player-board:
    backgroundColor: "{colors.scores}"
    textColor: "{colors.ink}"
    padding: "25px"
  rank-disc:
    backgroundColor: "{colors.disc-first}"
    textColor: "{colors.night}"
    rounded: "{rounded.disc}"
    size: "32px"
  entrant-selected:
    backgroundColor: "{colors.night}"
    textColor: "{colors.white}"
    rounded: "{rounded.row}"
    padding: "9px 6px"
  button-playback:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.disc}"
    size: "44px"
  button-playback-hover:
    backgroundColor: "{colors.accent}"
---

# Design System: MetroMind

## Overview

**Creative North Star: "The Paris Métro entrance"**

A Guimard-style gate with twin red lamps marks the way home. Its mint ironwork and yellow M roundel sit on a navy station sign. Below the mint edge, ivory paper gives the eye a quiet place to read beside a busy miniature Paris.

Follow each model as you would follow a line through an interchange. A numbered disc establishes rank, a coloured curve traces the years and the same colour identifies the model above the figures. A check marks the model running on the map.

**Key Characteristics:**
- A continuous enamel sign with a hand-drawn Métro gate.
- Bold humanist lettering and aligned timetable figures.
- Numbered discs, labelled lines and a visible selection mark.
- Moving trains underneath landmarks and station names.

## Colors

### Primary

Enamel navy carries the masthead, selected row and replay sign. Wayfinding yellow picks out the main action, active map section and replay year. The Jouer / Play link in the navigation uses a cream t+ ticket with a vertical TICKET mark, a dark magnetic strip and a serial carrying the years 2026 and 2055. The bottom corner folds back on hover or press. Keep the label clear of the crease, the hit area fixed and the response immediate with reduced motion.

### Secondary

Mint edges the masthead. Blue marks map actions and the time cursor. The tournament pairs a sea-green disc with a dark teal curve and a pink disc with a plum curve. A separate magenta line connects the three agent setup steps.

### Neutral

Ivory paper supports navy ink, slate captions and thin grey rules. White reverses the lettering on navy and fills form fields. A warmer sheet distinguishes player scores. Pale grey-green sets secondary run controls apart from the main action.

**The Line Identity Rule.** Pair service colours with codes or names. Keep each model’s chart key, curve and comparison heading in the same colour as the year changes.

## Typography

Source Sans 3 Variable with a sans-serif fallback carries both the site and canvas labels. Tight spacing gives short headings the weight of station lettering. Leave room for longer explanations and keep numerical columns steady.

- **Display** frames the home question. Keep “30 years?” together in teal. The invitation page uses the same weight and tracking with a smaller range (49–75px).
- **Headline** introduces numbered sections. **Title** heads the tournament board and drops to 26px on narrow screens.
- **Body** sets the site rhythm. Keep introductory copy within 49ch and reading paragraphs within 65ch. The standings use a denser setting (15px, 1.2 line height).
- **Label** identifies fields and selectors. **Station** uses a pale outline behind dark text. Route codes use a heavier weight (800) inside solid discs.
- **Clock** gives the time priority over seconds and the schedule caption.

**The Timetable Rule.** Use tabular figures for playback, rankings and comparisons. Align scores and paired values to the right.

## Layout

- **Home** divides the opening view between the headline and a live map (44/56). The split becomes equal at 970px and stacks at 740px, with the headline first. A centred column up to 900px wide holds the results, method, scoring and sources.
- **Tournament** reserves the left edge for independently scrolling standings (30vw bounded by 385–458px). Keep the playback dock below the map. At 990px the board narrows to 355px and the timeline wraps. At 810px and below, the board takes the lower 42% of the screen. On short phones up to 680px tall, the compact dock hides the chart while the board is open.
- **Agent play** puts the scenario and run controls beside a separate player board in a 1280px container. At 740px and below, scores follow the invitation. Allow the controls to wrap.
- Keep related controls close (6–12px gaps). Give the desktop board more room at its edges (25px horizontally). Separate sections with rules and open space.

## Elevation & Depth

Flat paper and navy bands divide the page. A soft shadow separates map tools, captions and the replay sign from the streets. The atlas draws ground, buildings, rails, rolling stock, landmarks and labels in that order. Preserve the 2D fallback and redraw moving trains independently.

**The Station Label Rule.** Reserve space for names and line discs together. Skip conflicting labels and keep the controls clear of central Paris.

## Shapes

The gate mirrors two iron stems around a yellow roundel with a hand-drawn M. Circles carry route codes, ranks, step numbers and playback. Use the Île-de-France Mobilités GTFS route and text colors in lib/metro.mjs for numbered roundels. Only the curves beside the podium use lighter tints on navy. Give rows, fields, tickets and floating panels small corners (3–6px). Strong straight bands frame the player board. Use fine horizontal rules between values.

## Components

### Station navigation

Keep the gate visible when the wordmark drops away. Site links turn mint on hover. The map marks its active section with yellow lettering and an underline. Preserve accessible names when replacing labels with icons. Map header buttons use an inset yellow focus outline.

### Tickets and fields

Use a yellow ticket for the next action. Pair it with a short verb and a simple line icon. Use navy for Pause or Resume and pale controls for code management. White fields have a thin grey border. Preserve a visible blue keyboard outline on light surfaces and dim unavailable tickets.

### Moving map

The home preview pairs a clock and pause control with an Explore map link. The full map adds station search, layer and region controls, a time slider and a crowding key. Keep the 2026 timetable identifiable when showing a future plan. With reduced motion, start paused, skip camera flights and use immediate page scrolling.

### Network changes

Show a route under construction as a dashed line with a white casing. On opening keep its colour, switch to a solid stroke and add moving trains and daily boardings. Use distinct text labels for each state. Place the project key beside the standings on desktop. On mobile the key scrolls horizontally above the playback dock.

### Tournament board

Open on the player list. Give each score a player name, short run number and agent mark. Show the model and reasoning setting only when reported. Keep the name editable next to New run, and keep the spectator map stationary until the first budget. Mark the original Codex run as a fixed timetable. Keep Qwen in the optional archive. Use Compare for two players in the same scenario. The scripted opening-day replay stays outside the rankings. Use a cream t+ ticket with a magnetic stripe for the archived score. Scenario and metric menus share a keyboard-accessible list with a selected check and room for French labels.

Rank models by adjusted daily trips across three scenarios. Selecting a row turns it navy, adds a yellow check and changes the map replay. Keep both models visible while scrubbing 2026–2055. A dashed cursor and white-edged dots locate the year. Support dragging, arrow keys, Home and End. Underline the active Decisions, Finances or Network view.

### Agent invitation and player scores

Before a run, connect the three numbered steps with a vertical magenta line. During a run, show scenario, year, connection state and progress together. Select the read-only invitation on focus. Put Copy prompt and its confirmation beside the expiry information. Keep pause, code and disconnect actions outside the prompt. Compare published scores with models in the same scenario.

## Do's and Don'ts

- **Do** keep service names or codes beside colour swatches.
- **Do** retain the pause control and keyboard access to time and year.
- **Do** keep the model selection visible while comparing both columns.
- **Don't** let trains or landmark art cover station names.
- **Don't** mix single-scenario scores with the tournament average.
- **Don't** put a live invitation code in a design example.


## Live play and languages

Keep the language link visible on both navigation bars. Allow additional width for French labels. Formatting follows the selected locale. The public player list shows ten results at a time and preserves scenario ranks during search. The map compares the two tournament models or follows one player. The live view uses the green cash curve with a year selector, an explicit live or paused state, and a separate link to return to the standings. Keep spectator and controller actions separate.


## Research and play

Use “Paris runs on prompts.” in English and “Métro, boulot, algo.” in French. Follow the map with the game and its departure board, the planning question, three playable steps, the X2 comparison, the original ticket, an editable challenge and further reading. Show route numbers alongside text in the methodology index. A reader should be able to compare X2 boardings and changes in network completions for the same year.

One **Copy prompt** action creates the run. Put connection details in the agent guide. The player sees the paste instruction and a separate link to the live map. Keep research permission, publication and live sharing independent. Link the author, credits, privacy and terms from the footer.
