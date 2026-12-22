# Drawing recipes

Smaller patterns with sizes, the input each answers to, and the community app it was seen in. They have no code tabs; the recipe line under each screen gives the measurements.

## Foundations

![Canvas diagram](/docs/screens/recipes-1.png)

### Canvas and safe area

400 x 240 panel. Design in the 392 x 207 box. The system status bar covers rows 215 to 239.

**Source** docs.pamir.ai/hardware/screen

![Dither ramp](/docs/screens/recipes-2.png)

### Tone ramp

There is no grey. Six tones, each a fixed dot pattern anchored to the screen.

**Source** weather app, field notes

![Type scale](/docs/screens/recipes-3.png)

### Type scale

One weight. Scale bitmap type by whole numbers: 1x labels, 2x readings, 3x a clock.

**Source** field notes (Avicenna 18, Kohi Mono 20)

![Inversion](/docs/screens/recipes-4.png)

### Selection is inversion

Mark the active thing by swapping ink and paper. A thin outline alone gets lost.

**Source** card game, flight tracker

## Structure

![Title band](/docs/screens/recipes-5.png)

### Title band

A solid ink band for the page name, clock or caption, so text never fights the picture.

**Input** none · **Seen in** weather, dashboard

**Recipe** 22 to 26 px tall, full width, paper text at 1x, 8 px left inset. Top for navigation, bottom for ambient captions.

![Hint bar](/docs/screens/recipes-6.png)

### Hint bar

Names the inputs that do something on this page. Swipes need no hint. Buttons do.

**Input** none · **Seen in** dashboard (trip report prompt)

**Recipe** One line, baseline near y 208. A 16 px boxed key glyph plus one verb. Three hints at most.

![Page dots](/docs/screens/recipes-7.png)

### Page dots

Where you are in a set of pages. Filled dot for the current page.

**Input** swipe left, right · **Seen in** dashboard (7 pages), flight tracker (6)

**Recipe** 5 px dots, 11 px pitch, right-aligned in the title band. Over seven pages, switch to a 3/9 counter.

![Status glyphs](/docs/screens/recipes-8.png)

### Status glyphs

9 px marks for battery, link, mute and stale data, kept in the title band.

**Input** none · **Seen in** weather (battery), dashboard (link)

**Recipe** Draw each by hand on a 9 x 9 grid. The device font has no arrows or bullets.

## Data

![Big readout](/docs/screens/recipes-9.png)

### Big readout

The one number the page is about. Label above, unit beside the baseline.

**Input** none · **Seen in** dashboard, pomodoro, weather

**Recipe** Digits at 3x in a monospaced face so width never jitters. One per page.

![Stat pair](/docs/screens/recipes-10.png)

### Stat pair

Two related readings side by side with a hairline between.

**Input** none · **Seen in** dashboard (fuel trim)

**Recipe** Two columns at 2x, 1 px divider, labels at 1x above each.

![Bar meter](/docs/screens/recipes-11.png)

### Bar meter

A level against a range. For signed values, zero sits in the middle.

**Input** none · **Seen in** dashboard, flight tracker

**Recipe** 1 px outlined track 12 to 16 px tall, ink fill, ticks every 25%.

![Arc gauge](/docs/screens/recipes-12.png)

### Arc gauge

A dial for the single reading that deserves it. Costs more to draw than a bar.

**Input** none · **Seen in** dashboard (boost and RPM)

**Recipe** 180 degree arc, 2 px stroke, 1 px ticks, 2 px needle, readout inside the arc.

![Sparkline](/docs/screens/recipes-13.png)

### Sparkline

Shape of the last few minutes beside the current value. No axes.

**Input** none · **Seen in** flight tracker (stats), weather card

**Recipe** 1 px polyline in a 120 x 32 box, last point as a 3 px dot.

![Session dots](/docs/screens/recipes-14.png)

### Session dots

Counts completed units toward a small goal.

**Input** triple tap clears (pomodoro) · **Seen in** pomodoro

**Recipe** 8 px circles, 16 px pitch. Filled when complete. Group in fours.

## Navigation

![List row](/docs/screens/recipes-15.png)

### List row

Rows of label and value. The selected row is inverted edge to edge.

**Input** swipe up, down moves. Tap opens · **Seen in** flight tracker (LIST)

**Recipe** 22 px rows at 1x, right-aligned monospaced value, 3 px scroll thumb when the list runs longer than eight rows.

![Detail card](/docs/screens/recipes-16.png)

### Detail card

A sheet that rises over the page for four or five extra facts, then drops away.

**Input** swipe up opens, swipe down dismisses · **Seen in** weather

**Recipe** Covers about 60% of content. 1 px border, 2 px ink shadow, a 40 px grab mark, label and value rows at 22 px.

## Feedback

![Toast](/docs/screens/recipes-17.png)

### Toast

Confirms a mode change for two seconds without taking the page.

**Input** none · **Seen in** dashboard (units, sound)

**Recipe** Inverted pill 20 to 24 px tall, centred, 8 px under the title band.

![Confirm dialog](/docs/screens/recipes-18.png)

### Confirm dialog

One question, two answers. Used before anything that loses data.

**Input** swipe moves focus. Select (A) confirms. Back (B) cancels · **Seen in** pattern (pomodoro uses multi-tap instead)

**Recipe** 240 x 96 box, 2 px border, on a 25% scrim. Focused answer inverted.

![Stale state](/docs/screens/recipes-19.png)

### Stale and empty states

When a reading expires, show dashes in the same layout. Never fill in demo values.

**Input** none · **Seen in** dashboard

**Recipe** Keep the page geometry. Replace digits with dashes and add one line saying what is missing.

## Input

![Stepper](/docs/screens/recipes-20.png)

### Stepper

Pick from a short list of presets with vertical swipes.

**Input** swipe up, down · **Seen in** pomodoro (1 to 120 min)

**Recipe** Value at 3x between two 10 px chevrons. Show neighbours at 1x so the range is visible.

![Segmented toggle](/docs/screens/recipes-21.png)

### Segmented toggle

Two or three exclusive choices in one row. The active one is inverted.

**Input** Select (A) or tap cycles · **Seen in** dashboard (F / C), card game (Hard / Classic)

**Recipe** Boxed labels sharing 1 px borders, 26 px tall.

## Spatial

![Plot field](/docs/screens/recipes-22.png)

### Plot field

A map or radar: markers on a faint grid, with the selected one boxed.

**Input** swipe up, down selects. Tilt selects (flight tracker) · **Seen in** flight tracker (TRAFFIC, PATH)

**Recipe** Grid at 25% tone, 5 px marker glyphs, 1 px range ring, 13 x 13 selection box, label on a cleared paper box.

![Card stack](/docs/screens/recipes-23.png)

### Card stack

Many small items in little width. Matching ranks stack vertically so each corner stays readable.

**Input** swipe left, right picks a stack. Swipe up adds, down removes · **Seen in** card game (27-card hand)

**Recipe** 26 x 36 cards, 12 px vertical overlap, 30 px stack pitch. Selected cards lift 8 px and invert.
