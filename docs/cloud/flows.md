# Screen flows

Whole screens built from the components, each shown in two states with the inputs that move between them.

## KPI drilldown

Pocket version of a metric card that expands. Built from big readout, sparkline and detail card.

![KPI closed](/docs/screens/flows-1.png)
![KPI open](/docs/screens/flows-2.png)

### When to use

One number matters at a glance and three or four facts explain it.

### Built from

Big readout, Sparkline, Detail card, Page dots

### Interactions

| Input | Does |
| --- | --- |
| Swipe up | Raise the breakdown |
| Swipe down | Drop it |
| Swipe left, right | Change metric. The card stays open and shows the new metric |
| Select (A) | Page action, such as units |

## Pager dashboard

From can970/fusion-pocket-dash: seven gauge pages and a trip report.

![Dashboard boost](/docs/screens/flows-3.png)
![Dashboard temps](/docs/screens/flows-4.png)

### When to use

Several live readings, each worth a full page.

### Built from

Title band, Page dots, Big readout, Bar meter, Hint bar

### Interactions

| Input | Does |
| --- | --- |
| Swipe left, right | Previous or next page. Wraps to the report |
| Select (A) | Change units on gauge pages |
| Tap hold | Toggle sound |
| Light strip | Mirrors the hero value |

## List and detail

From Dhwanit2501/flight-app: LIST and DETAIL screens.

![List](/docs/screens/flows-5.png)
![Detail](/docs/screens/flows-6.png)

### When to use

A changing set of things, each with more facts than a row holds.

### Built from

Title band, List row, Stat pair, Hint bar

### Interactions

| Input | Does |
| --- | --- |
| Swipe up, down | Move selection |
| Tap | Open detail |
| Swipe left, right | Change screen |
| Back (B) | System switcher |

## Timer

From Dhwanit2501/pomodoro-app: Sediment Pomodoro.

![Timer ready](/docs/screens/flows-7.png)
![Timer running](/docs/screens/flows-8.png)

### When to use

Time passing is the content.

### Built from

Stepper, Big readout, Session dots, Animated field

### Interactions

| Input | Does |
| --- | --- |
| Swipe up, down | Change length while ready |
| Tap | Start, pause, resume |
| Double tap | Reset |
| Tilt | Moves the sand during a break |
| Light strip | Fills with progress |

## Ambient scene

From JohnLHolloway/lapis-weather: procedural views chosen by the weather.

![Ambient scene](/docs/screens/flows-9.png)
![Ambient details](/docs/screens/flows-10.png)

### When to use

The device sits on a desk and should be worth a glance.

### Built from

Full-bleed dithered scene, Title band as footer, Detail card

### Interactions

| Input | Does |
| --- | --- |
| Select (A), swipe left, right | Next or previous view |
| Tap | Hide the words |
| Swipe up, down | Small card of details |
| Back (B) | System |

## Game table

From TianqiYe/pocket-guandan: four seats, 27-card hand.

![Game table](/docs/screens/flows-11.png)
![Game table choice](/docs/screens/flows-12.png)

### When to use

Turn-based play with a hand to manage.

### Built from

Card stack, Seat labels, Hint bar

### Interactions

| Input | Does |
| --- | --- |
| Swipe left, right | Move to another stack |
| Tap | Next card in the stack |
| Swipe up, down | Add or remove a card |
| Select (A) | Play, or pass with nothing selected |
| Hold A | Cycle meanings of an ambiguous play |

## Summary report

From can970/fusion-pocket-dash: the trip report page.

![Summary report](/docs/screens/flows-13.png)
![Summary empty](/docs/screens/flows-14.png)

### When to use

A session ended and the facts fit in six rows.

### Built from

Title band, Label and value rows, Hint bar

### Interactions

| Input | Does |
| --- | --- |
| Select (A) | Read it aloud, if voice is installed |
| Swipe left, right | Back to the gauges |
