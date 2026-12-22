# Lapis One app playbook

The order to build in, and what each shipped app did at each step.

## 1. Decide if it belongs on the device

Good fits share three traits: glanceable, one job, useful while the device sits on a desk or dash. The apps that exist are a weather window, a car telemetry dashboard, a pomodoro timer, a flight tracker and a card game.

Poor fits need text entry, colour, or a pointer. Send those to a phone or laptop and give the Lapis the glanceable part.

## 2. Write the page map

List the pages, the hero element of each, and the input table. Keep it to one screen of text. Example from the OBD dashboard:

| Page | Hero | A | Tap hold |
|---|---|---|---|
| Boost | boost or vacuum + RPM | units | mute |
| Load | load % + coolant | units | mute |
| Trip report | peaks and codes | read aloud | mute |

Swipe left and right moves between pages on all of them.

## 3. Split the code in three

Every app that held up has the same shape.

| Layer | Job | Needs a device |
|---|---|---|
| Core | State, rules, data fetching. Pure Python with tests | No |
| Render | `render(state) -> 1-bit 400x240 image`. Pure function | No |
| Shell | D-Bus window, frame loop, input, LEDs, IMU | Yes |

The card game has `guandan.py` (rules), `hand_view.py` and `ink.py` (drawing), and `lcd_app.py` (shell). The timer has `pomodoro_core.py`, `pomodoro_ui.py` and `lapis_pomodoro_app.py`. Keep the shell thin so most of the app is testable on a laptop.

## 4. Render offline

- Add a `--preview out.png --scale 3` flag that renders one frame with no D-Bus.
- Script the stills and a looping GIF for the README from the real renderer with seeded data.
- Test frames: assert on state transitions and on a few pixel regions, not whole-image hashes.
- Pick one rendering stack. Pillow in mode `"1"` is the least code. numpy is fastest for full-frame scenes. Cairo is good for vector shapes and CJK text.

## 5. Attach the window

Start from [skeleton](/docs/skeleton).

- The official Python example uses `dbus_fast`, which the docs say is installed for your agent. Check with `python3 -c "import dbus_fast"`. Community apps also use Pillow, numpy, Cairo and PyGObject, which are not guaranteed.
- Read https://docs.pamir.ai/hardware/app-window-manager and its `square.py` example first. It is the official reference client.
- Pick a title of 1 to 30 ASCII characters and an icon from ListIcons.
- Take a lock file and refuse to start if ListWindows already has your title.
- Log uid and groups at startup. Display access comes from the `lapis-display-client` group.

## 6. Wire the input

- Set frame flag bit 3 to receive input packets while focused.
- Set bit 2 so B leaves to the switcher, unless the app has its own back stack.
- Redraw on every input, even if only a hint changes. The daemon stops delivering presses to a window that does not draw.
- If you bind taps, ignore the fingerprint button, and the reverse.

## 7. Add the optional layers

Each one in a `try` that logs and carries on.

**Light strip.** Compute eight RGB values from the same state as the screen. Send only when they change. Acquire after the first presented frame, renew before the TTL runs out, release on hide. It will not light with Stealth on.

**Tilt.** Claim the motion sensor (`ClaimSensor`) only while the page that uses it is visible, and release it after. Apply `MountMatrix`, smooth, and treat flat as "down".

**Sound.** Short synthesized cues through PipeWire with `gst-launch-1.0`. The official docs say never to use ALSA `hw:` devices. Add a `--mute` flag and an on-device mute gesture. Speech with Piper is possible if the model is installed. Do not bundle voice models.

**Network.** Poll only while visible. Back off on failure. Prefer keyless sources, as the weather app does with Open-Meteo.

## 8. Run it

| Way | Command | When |
|---|---|---|
| Foreground | `python3 app.py` | Developing over SSH |
| Managed child | `lapis background run --session-id <id> --description "Name" -- sh ./run.sh` | Keep it alive from a session |
| User service | a systemd `--user` unit, installed by a script that dry-runs by default | Always-on apps |

An installer should print what it will do, refuse to overwrite an existing unit, and leave `enable --now` to the person. Keep state in `~/.local/state/<app>/`.

On `closing`, save and exit within two seconds. On SIGTERM, the same.

## 9. Write the README

The community has settled on a form worth keeping.

- First line: what it shows, and that it is for the 400 x 240 Lapis screen.
- A GIF from the real renderer, labelled as an offline render. Say plainly when no hardware was used.
- A controls table with input and action columns.
- "Try it without the hardware" using a `--demo` flag where the app needs a sensor or adapter.
- Requirements with the versions you tested, and what is device-provided.
- Data sources and asset licences. Device fonts and product photos are not yours to redistribute.
- A licence for your own code. Three of the five apps reviewed have none, which blocks reuse.

## 10. Before you share it

- [ ] Ran on a real device, on the firmware version named in the README
- [ ] Hidden window uses no network, IMU or LEDs
- [ ] Survives the switcher opening and closing mid-press
- [ ] Exits cleanly on user close
- [ ] Second launch refuses instead of opening a duplicate window
- [ ] Stale and offline states look deliberate
- [ ] No secrets, VINs, locations or personal config committed
