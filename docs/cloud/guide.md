# Lapis One UI guide

How to design for a 400 x 240, 1-bit, reflective panel with no touch screen. Pamir's docs (https://docs.pamir.ai/hardware/screen) define the canvas and input. The patterns here come from five community apps and one set of field notes read on 12 Dec 2026. Where a rule comes from one app, it says so.

## Canvas

| Zone | Rows | Use |
|---|---|---|
| Content | y 0 to 214 | Yours. Keep 4 px clear on every edge |
| System toolbar | y 215 to 239 | Covered by the system. Paint it, but put nothing there |

Design at 400 x 215. Lay out on a 4 px grid, since the safe inset is 4 px and the device fonts sit on 22 px lines. A 392 x 207 box is the real working area.

One idea per page. The apps that read best give a page one hero element (a number, a scene, a hand of cards) and at most two supporting lines.

## Ink and paper

The panel is reflective. Brightness belongs to the room, so contrast is the only lever. Think in ink (0, black) and paper (1, white).

- Default to ink on paper. Use an inverted band (paper on ink) for a header, footer or the selected item.
- Selection is inversion. The card game inverts selected cards, and lists invert the active row. Do not use a thin outline as the only selection cue.
- Give shapes a 1 px contour where they meet a dithered area. The weather app outlines mountains and clouds so they read at a glance.
- Rules and borders are 1 px. Use 2 px only for the hero element.

## Tone without grey

Every tone is a pattern.

| Tone | Pattern | Use |
|---|---|---|
| 0% | paper | backgrounds |
| 12% | 1 pixel in 8 | subtle fill, disabled |
| 25% | 1 in 4, staggered | secondary fill |
| 50% | checkerboard | meter track, mid tone |
| 75% | inverse of 25% | deep fill |
| 100% | ink | text, bands, selection |

- Use an 8x8 ordered (Bayer) dither for gradients and photos. Error diffusion shimmers when the picture moves.
- Push values to the ends before dithering. Near-white becomes white, near-black becomes black. Large areas stay clean.
- Never put text on a 50% pattern. Clear a paper box behind it, give it a 1 px halo, or move it to a solid band.
- Dither patterns must not scroll with the content. Anchor the pattern to screen coordinates or it crawls.
- To judge a frame the way an eye sees it, blur it slightly. The weather app ships a `review.py` that does this.

## Type

Three bitmap families ship on the device, in `/usr/share/lapis-hwserviced/gui/mono/font/` as BMFont `.fnt` descriptors with `.mono` atlases.

| Family | Glyphs | Use |
|---|---|---|
| Avicenna 18 | 95, serif | Body text and labels. 12 px capitals, 22 px line height |
| Kohi Mono 20 Medium | 101, monospaced | Numbers that change, tables, code |
| Kohi 11 | digits only | Tiny counters such as battery percent |

- Single weight. No bold, no italic. Hierarchy comes from size and position.
- Scale by whole numbers. 1x for labels, 2x for a reading, 3x for a clock. Fractional scaling of a bitmap font smears.
- The atlases have no degree sign, arrows or bullet. Draw them by hand. The weather app draws a 5 px ring for degrees.
- Using the device fonts is what makes an app look native. They are device assets, so read them at runtime and do not commit them.
- Vector fonts work too. Apps use DejaVu Sans Bold, Liberation Sans Bold and Noto Sans CJK through Pillow or Cairo. Turn anti-aliasing off or threshold the result, because soft edges dither into fuzz. Below about 14 px, prefer a bitmap font.
- Use tabular or monospaced digits for any value that updates, so the layout does not jitter.
- At 1x Avicenna, a full-width line holds about 30 characters (xadvance is around 13 px). Write copy to fit.

## Input grammar

There is no pointer. The same bindings recur across apps, so users will try them first.

| Input | Convention | Seen in |
|---|---|---|
| Swipe left / right | Previous / next page or item | weather, dashboard, flight, card game |
| Swipe up / down | Raise or dismiss a detail card, or change a value or selection | weather, flight, pomodoro, card game |
| Tap | Primary toggle: start or pause, open details, hide the text | pomodoro, flight, weather |
| Tap hold | Secondary toggle such as mute | dashboard |
| Select (A) | Confirm, next, or the page's one action | dashboard, card game, weather |
| Hold A, release | Cycle options without committing | card game |
| Back (B) | Leave to the system switcher. Bind it only if the app has real back navigation. A double press always opens the switcher | all |

Rules:

- One action per input per page. If A changes units on gauge pages, it should not start something destructive on another page without a prompt.
- Put a hint on screen for anything that is not a swipe. A short legend such as `A units` in the footer is enough.
- Multi-tap is expensive. The pomodoro timer uses a 0.75 s window, which delays every single tap. Use it only when there are no buttons left.
- The sensor cannot measure hold duration. A long press is one event with no release.
- Act on up, not down, for A and the fingerprint button, and ignore a canceled up.
- Wrap or stop at page ends deliberately. The dashboard wraps from the first page to the trip report.

## Components

Each component is a drawing recipe, since there is no widget library. Sizes are in panel pixels.

**Title band.** A 22 to 26 px ink band across the top or bottom with paper text. Holds the page name, a clock or a caption. The weather app keeps its clock and captions on a solid ink footer so text never fights the scene.

**Hint bar.** One line at the bottom of the content area (baseline near y 208) naming the active inputs: a boxed key glyph plus a verb. Maximum three hints.

**Page dots.** A row of 5 px dots, 6 px apart, centred or right-aligned in the title band. Filled for the current page. Above seven pages, switch to `3/9`.

**Big readout.** The hero number at 3x, with a 1x unit beside its baseline and a 1x label above. One per page. Right-align digits if the width changes.

**Stat pair.** Two readouts at 2x side by side with a 1 px divider. The dashboard uses it for short-term and long-term fuel trim.

**Bar meter.** A 1 px outlined track, 12 to 16 px tall, with an ink fill. Add tick marks every 25%. For a signed value, put zero in the middle and fill from it.

**Arc gauge.** A 180 or 270 degree arc with a 2 px needle and a readout inside. Draw ticks as 1 px lines. Costs more to render than a bar, so use it for the one reading the page is about.

**Session dots.** A row of small circles, filled when complete. The pomodoro timer uses it for finished focus sessions.

**List row.** 22 px tall, text at 1x, a right-aligned value. The selected row is inverted across the full width. Nine rows fit under a title band. Show a 3 px scroll thumb at the right edge when the list is longer.

**Detail card.** A paper sheet with a 1 px border and a 2 px ink shadow line, rising from the bottom to cover about 60% of the content. Swipe up opens, swipe down dismisses. Holds four or five label and value rows.

**Toast.** An inverted pill, 20 px tall, centred near the top, for two seconds. Used for mode changes such as `units: C`.

**Confirm dialog.** A centred box, 240 x 96, 2 px border, one question and two choices. The focused choice is inverted. A confirms and B or a swipe moves.

**Stepper.** A value with small up and down chevrons. Swipe up and down changes it through presets. The pomodoro timer steps through 1, 5, 10, 15, 30, 45, 60, 90 and 120 minutes.

**Segmented toggle.** Two or three boxed labels in a row with the active one inverted.

**Sparkline.** A 1 px polyline in a 120 x 32 box, no axes, with the last value as a 3 px dot and a label beside it.

**Plot field.** A map or radar area with 1 px grid lines at 25% tone, markers as 5 px glyphs and the selected marker boxed. The flight tracker uses it for traffic.

**Card stack.** Playing cards 26 px wide, overlapped vertically so each suit corner stays visible. The card game stacks matching ranks this way to fit 27 cards.

**Status glyphs.** 9 x 9 marks for battery, link, mute and stale data, in the title band.

## Blocks

Blocks are whole screens made from the components above.

**Pager dashboard.** Title band with page dots, one big readout, one supporting meter, hint bar. Swipe left and right changes page. A does the page action. From the OBD dashboard, which has seven pages plus a report.

**KPI drilldown.** A big readout with a sparkline. Swipe up raises a detail card with the breakdown rows (peak, low, average, since). Swipe down returns. Left and right still change the metric underneath, so the card shows the next metric's detail without closing. This is the pocket version of a metric card that expands.

**List and detail.** A list of rows with one inverted. Swipe up and down moves selection, tap opens a full detail page, B or swipe right returns. From the flight tracker's LIST and DETAIL pages.

**Timer.** A 3x countdown, a state label, session dots, and an animated field behind or below it. Tap starts and pauses. From the pomodoro timer.

**Ambient scene.** A full-bleed procedural picture with an ink footer for the clock and caption. Tap hides the words. A vertical swipe raises a small detail card. From the weather app.

**Game table.** Seats at the four edges with the current seat inverted, played cards in the centre labelled with who played them, the player's hand along the bottom. From the card game.

**Summary report.** A title band, four to six label and value rows, and one action hint. From the dashboard's trip report.

## Light strip

Eight RGB pixels, addressed as one list. Hardware order runs opposite to the screen's left to right, so reverse once at the boundary.

- Treat it as a second, colour display for one value: a level, progress, or a state.
- Map level to fill length and state to hue. The dashboard uses teal for boost and indigo for vacuum. The timer uses warm for focus and cool for break.
- A gentle pulse on the leading pixel shows something is running. Hold it steady when paused.
- Drive it only while the window is visible, and release or stop it on hide and exit.
- Colour here is decoration. Do not make it the only carrier of a warning.

## Motion and tilt

- Frame rate is render speed. Budget 25 ms per frame for anything animated. Move inner loops to numpy or a small C library, as the sand and aircraft apps do.
- Animate with purpose: falling sand for time passing, rain for weather. Static pages should not redraw more than they need to.
- Tilt works as a rate, not a position. The flight tracker turns tilt into rotation speed and returns to the default view when level.
- Smooth the IMU. The timer blends the gravity angle, treats a flat device as "down", and separates a jerk from a tilt.
- Tilt must be optional. Fall back to normal behaviour when the IMU is missing.

## States every app needs

Render and save a preview of each one.

| State | What to show |
|---|---|
| First run | What the app does and the one input to start |
| Loading | The layout with dashes in place of values |
| Live | The normal page |
| Stale | Dashes where a reading expired, plus a stale glyph |
| Offline or error | One line saying what is missing. Keep the last layout |
| Paused or hidden | Nothing drawn, polling stopped |
| Complete | A distinct picture, as the timer's dune screen is |

## Review checklist

- [ ] Nothing important below y 215 or within 4 px of an edge
- [ ] One hero element per page
- [ ] Selection shown by inversion
- [ ] No text on a dither pattern without a clear box, halo or band
- [ ] Bitmap type at whole-number scales
- [ ] Every non-swipe input has an on-screen hint
- [ ] Swipe left and right pages, vertical swipe drills, tap toggles, B leaves
- [ ] Previews exist for loading, stale and error states
- [ ] Polling, IMU and LEDs stop when hidden
- [ ] Light strip is not the only carrier of a warning
- [ ] README says whether screenshots are offline renders or device photos
