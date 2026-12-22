# Skill and protocol

A Lapis One app is a normal Linux process that asks the system daemon for a window and answers frame requests with 12,000 bytes of 1-bit pixels. There is no toolkit, no web view and no touch screen. Everything the user sees is something you painted, and everything they can do is a button, a swipe on the fingerprint sensor, or a tilt.

That changes how to work. Most of the effort goes into the picture and the input map, and almost none into framework code. Design the screens first, render them offline, then attach the window.

## What you are drawing on

| | |
|---|---|
| Panel | 400 x 240, 1 bit per pixel, reflective, no backlight |
| Usable area | 400 x 215. The system toolbar covers y 215 to 239. Keep 4 px clear at the edges |
| Pixel format | MONO_1BPP_MSB_FIRST, stride 50 bytes, 1 = white, 0 = black |
| Frame rate | Up to 40 fps, pull-based. Real apps report 12 to 15 fps with numpy rendering |
| Input | Select (A), back (B), the FP sensor button, sensor swipes (4 directions), tap, tap hold. Power stays with the system |
| Extras | 8-pixel RGB light strip, motion sensor (LSM6DS3TR-C), speaker and mics, NFC tag, four USB-C ports. Community apps also use a USB knob and an external monitor |
| Windows | Up to 24, one per process, title 1 to 30 printable ASCII bytes, icon from a fixed catalog |

Pamir documents all of this for Lapis OS v1.0.0. Read the official pages before trusting any summary, including this one:

- Hardware API overview: https://docs.pamir.ai/hardware
- Build a screen app: https://docs.pamir.ai/hardware/screen
- Build with Python (raw D-Bus with `dbus_fast`): https://docs.pamir.ai/hardware/app-window-manager
- Build with Rust (`device_gui_app_window_sdk`): https://docs.pamir.ai/hardware/windows
- Window API and protocol: https://docs.pamir.ai/hardware/window-protocol
- Light strip, motion sensor, audio, NFC, FP gestures: `/hardware/led-control`, `/hardware/imu`, `/hardware/audio`, `/hardware/nfc`, `/hardware/fingerprint`
- Index for agents: https://docs.pamir.ai/llms.txt, with the full text at https://docs.pamir.ai/llms-full.txt
- Changelog: https://docs.pamir.ai/changelog

## Check the current API first

Do not work from memory, and treat every number in this skill as something to verify.

- **On the device.** Run `lapis hw`, then `lapis hw app-window-manager`, and `lapis hw fingerprint`, `lapis hw led-control` or `lapis hw imu` if the app needs them. These are generated from the installed daemon. `GetCapabilities`, `GetChromeCapabilities` and `GetInputCapabilities` return the live numbers.
- **Off the device.** Fetch `llms-full.txt` and read "Custom screen app", "Build a screen app", "Build with Python", "Build with Rust" and "Window API and protocol". Check the changelog for anything newer than v1.0.0.
- **Wire format.** `/usr/share/lapis-hwserviced/app-window/protocol.json` on the device. The Rust SDK is beside it in `sdk-rust/`.
- **Optional frame flags.** Set back_input, leaves_back or takes_input only when `GetInputCapabilities()` advertises them (bit 0 back, bit 1 focused input).

The official docs cover the API. They give no design guidance beyond "shades are drawn with patterns of dots", which is why [guide](/docs/guide) is built from what community apps do.

## Workflow

1. **Name the one job.** A 400 x 215 screen holds one idea per page. Write the job as a sentence ("show boost and RPM at a glance") before drawing.
2. **Pick a block.** Read [guide](/docs/guide) and choose the closest block: pager dashboard, KPI drilldown, list and detail, timer, ambient scene, or game table. Start from it and remove what you do not need.
3. **Map the input.** Fill in the input table from the UI guide before writing render code. Every app in the wild uses the same grammar, and users will expect it.
4. **Render offline first.** Write `render(state) -> 400x240 1-bit image` as a pure function. Save PNG previews at 3x for every state, including empty, stale and error. Shipping apps all do this, and it means the design can be reviewed without a device.
5. **Attach the window.** For Python, start from [skeleton](/docs/skeleton) (`dbus_fast` plus Pillow). It handles CreateWindow, the frame loop, visibility grants and input packets. Get the dependencies from a Nix shell (`python3.withPackages` with dbus-fast and pillow), because apt is turned off on the device. For Rust, use `device_gui_app_window_sdk` with tokio and wrap `NativeMonoFrame` in an embedded-graphics `DrawTarget` for text and shapes. In any other language, implement the protocol from `protocol.json`, validate every header and reject unknown packets. Read [protocol](/docs/protocol) if anything is refused or dropped.
6. **Add hardware last.** Light strip, tilt and sound are optional layers. Each one must fail quietly, because firmware and permissions vary. See [playbook](/docs/playbook).
7. **Ship it.** Lock file, clean exit on `closing`, a README whose screenshots say whether they are offline renders or device photos. The playbook has the checklist.

## Layout, type and input in brief

[guide](/docs/guide) has the full version. These are the defaults to start from.

- **Layout.** Draw inside x 4 to 395 and y 4 to 210, on an 8 px grid. Header rows 0 to 30, body 36 to 186, hint row 192 to 210.
- **Type.** No anti-aliasing (Pillow `ImageDraw.fontmode = "1"`). With vector fonts: 10 px hints, 12 body, 16 bold titles, 20 to 32 values, 56 for a hero number. Check font paths and fall back if one is missing.
- **Focus.** A fully inverted row or button. One primary action per screen, and a hint row that names the controls.
- **Icons.** 16 px with 2 px strokes, solid where possible.
- **Input.** Swipe up and down moves focus or scrolls detail, left and right changes page or value, A or an FP press selects, tap is a light secondary action, hold resets or confirms. Ignore a tap that arrives right after an FP-button release, and never act on a canceled release (bit 256).
- **Leave to the system.** Do not draw battery or Wi-Fi, since the system bar shows them. Hand long text to the agent chat, the phone app or a QR code.

## Rules that save an evening

These are the failures community developers wrote down. Each has a reason, so apply judgment when the reason does not hold.

- **Never push a frame.** Send exactly one frame per `frame_requested`, and only while visible. An unrequested frame is a protocol violation and the daemon closes the window.
- **Reset on every show.** Each `visibility_changed(visible)` starts a new grant. Sequence goes back to 1 and the old token is dead.
- **One send per frame.** Header and pixels go in a single `send()` on the SOCK_SEQPACKET socket, 12,056 bytes, with no ancillary data.
- **Draw above y 215.** The toolbar covers the rest. One developer put a clock at y 200 and lost half of it.
- **Answer input by drawing.** A window that stops sending frames gets at most four more presses, then nothing.
- **Pause when hidden.** Stop polling APIs, sampling the IMU and driving LEDs when the window is not visible. The flight tracker pauses data and tile requests while hidden.
- **Dither, do not grey.** There is no grey. Use an 8x8 ordered dither for tone and push near-black to black and near-white to white so large areas stay clean.
- **Stamp type after dither.** Text drawn before dithering breaks up. Draw it last, with a 1 px halo or on a solid band.
- **Render on change.** Mark the state dirty from input or a timer, and still send only when a frame is requested.
- **Exit on closing.** On `closing` (user_closed or service_shutdown), save state and exit. Never reconnect automatically.
- **One copy only.** Check `ListWindows()` or take a lock file, so a second launch does not add a duplicate entry to the switcher.
- **Light strip is borrowed.** A LedControl grant is valid only while your window is shown, and Stealth wins.
- **Show stale data as dashes.** Never substitute demo values in live mode. The OBD dashboard shows dashes when a reading expires.

## Test

- Offline PNGs of every state at 1x and 2x. Assert the buffer is exactly 12,000 bytes and the image mode is "1".
- Overlay the status bar and the safe area, and check that nothing important is hidden.
- On the device: every control, a canceled press (open the switcher mid-press), hide and show, delete from What's open (the app must exit within 2 s), a restart that restores state, a duplicate launch, and an hour of CPU and temperature.

## Run and deploy

1. Run `python3 app.py` or `cargo run` as a user in the `lapis-display-client` group. The app appears in What's open (press B twice).
2. "Registering" is `CreateWindow`. The title and icon are what users see. There is no manifest and no app store.
3. To keep it running, write a systemd user unit at `~/.config/systemd/user/<app>.service` with `ExecStart` pointing at the Python that has the dependencies, then `systemctl --user daemon-reload` and `systemctl --user enable --now <app>.service`. Ask before starting or replacing a user's services.
4. To end it, swipe left on its row in What's open, then press A or FP. Ctrl-C or `kill` also work (hold on the row to see its PID).
