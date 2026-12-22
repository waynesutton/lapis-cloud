# Community apps

A snapshot of community projects from December 12, 2026. Check each repository for its latest code, screenshots and license.

## [Lapis Weather](https://github.com/JohnLHolloway/lapis-weather)

Ambient weather window: solar and lunar geometry, Open-Meteo data, five procedurally drawn dithered scenes, type on a solid footer. Reads the device’s own bitmap fonts.

Python · D-Bus (Gio) · numpy · pushed Nov 20 · licence: MIT

Input: A / swipe ◀▶ change view, tap hides words, swipe ▲▼ info card

## [Lapis app-window notes](https://github.com/JohnLHolloway/lapis-app-window-notes)

Unofficial field notes and a reference client for the app-window protocol: input codes, device fonts (.fnt + .mono atlases), gotchas. Verified against lapis-hwserviced 0.10.0.

Python · docs · pushed Nov 20 · licence: unclear

## [Pocket Guandan](https://github.com/TianqiYe/pocket-guandan)

Four-player partnership card game with bots; stacked-rank hand, wildcard chooser, multiplayer between Lapis devices over tailcat. English and Chinese.

Python · dbus_fast · Cairo · pushed Nov 25 · licence: none

Input: FP swipes move, A selects

## [Flight App](https://github.com/Dhwanit2501/flight-app)

Live flight tracking: PATH, TRAFFIC, LIST, DETAIL, MODEL, STATS; tilt-controlled 3D aircraft (IMU); optional mirror to an external monitor; systemd user services.

Python 3.13 · Pillow · dbus-fast · C · pushed Nov 30 · licence: mixed (GPL assets)

Input: swipe pages, tilt to select or rotate, Up/Down zoom

## [Sediment Pomodoro](https://github.com/Dhwanit2501/pomodoro-app)

Focus timer with procedural falling sand, dune completion art, session dots, persistence, chime, tilt sandbox on breaks; systemd --user installer.

Python · Pillow · dbus_fast · C · pushed Dec 4 · licence: none

Input: FP gestures and multi-tap; optional USB knob

## [Fusion Pocket Dash](https://github.com/can970/fusion-pocket-dash)

OBD-II dashboard for a 2013 Ford Fusion over BLE: boost/vacuum, load, spark, fuel trims, a spoken trip report; the light strip shows boost.

Python · dbus_fast · BLE · pushed Dec 9 · licence: none

Input: swipe ◀▶ gauges, A °F/°C, hold toggles sound

## [LapisOne DOOM](https://github.com/K95M65/LapisOne_Doom)

Unofficial DOOM port (doomgeneric / Chocolate Doom): Playdate-style 1-bit rendering, Atkinson dithering, USB Xbox controllers, sound. Demoed on X by @RsThrive.

C · static aarch64 · GPL-2.0 · pushed Nov 24

Input: USB or Bluetooth gamepads, keyboards

Several of these repos have no licence, so learn the patterns and write new code. Licence tags were read from each repo on 12 Dec.

## Seen on X

[Lapis Pod music player](https://x.com/swairshah/status/2123224192527331579) @swairshah · Nov 18

iPod-style player with a "Lapis Pod" menu, music from the SD card. Repo swairshah/lapis-stuff is empty.

[DOOM + Xbox controller](https://x.com/RsThrive/status/2125389317384151210) @RsThrive · Nov 24

Video demo; matches the K95M65/LapisOne_Doom repo (same person not confirmed).

[Harmux fleet monitor](https://x.com/useharmux/status/2127994961169981599) @useharmux · Dec 1

Sessions / running / waiting / stopped counters and a session list on the Lapis screen. Third-party product.

[OBD2 car gauge app](https://x.com/pamir_ai/status/2130795709532078082) @pamir_ai · Dec 9

"FUSION // ENGINE LOAD" gauge with coolant temperature and a LIVE badge, which the agent wrote.

[Tile game demo](https://x.com/pamir_ai/status/2123601114797072604) @pamir_ai · Nov 19

Captioned "play poker with agent"; the thumbnail shows a tile game on the Lapis screen.

["Detailed SDK for the custom app screen"](https://x.com/pamir_ai/status/2123230495886790819) @pamir_ai · Nov 18

Reply saying v1.0.0 would come with a screen-app SDK. The docs now describe Python, Rust and the window protocol.

[Post by @BennyKokMusic](https://x.com/BennyKokMusic/status/2130954486764171701) @BennyKokMusic

Praises onboarding and build quality, calls it a full Linux environment with 8 CPU cores and 8 GB RAM

[Post by @coffeedev](https://x.com/coffeedev/status/2125431643515297906) @coffeedev

Had a local agent SSH into the device

[Post by @openclaw](https://x.com/openclaw/status/2126111260316172472) @openclaw

Builders at ClawCon Shenzhen wired OpenClaw into Lapis One

Post summaries were written by search tools and were not checked against each post.

## Related repos

| Repo | Note |
| --- | --- |
| [pamir-ai-pkgs/lapis-open-source](https://github.com/pamir-ai-pkgs/lapis-open-source) | Source and licence notices for open-source parts of Lapis products. README only, pushed 10 Dec |
| [pamir-ai-pkgs/manifest](https://github.com/pamir-ai-pkgs/manifest) | RK3576 Linux 6.1 BSP manifest for the OS image. Not an app |
| [pamir-ai-pkgs/distiller-sdk](https://github.com/pamir-ai-pkgs/distiller-sdk) | Python SDK for the older Distiller boards (e-ink, CM5, Radxa). Last pushed April. Not used by Lapis One apps |
| [nikolmedo/DailyTasks](https://github.com/nikolmedo/DailyTasks) | Task appliance on distiller_sdk for the older Distiller e-ink device |
| [waefrebeorn/distiller-c11](https://github.com/waefrebeorn/distiller-c11) | C11 rewrite of the Distiller One e-ink SDK |
| [swairshah/lapis-stuff](https://github.com/swairshah/lapis-stuff) | Named for Lapis One apps and scripts. Empty on 12 Dec |

## Official references

- [Hardware API overview](https://docs.pamir.ai/hardware)
- [Build a screen app](https://docs.pamir.ai/hardware/screen)
- [Build with Python](https://docs.pamir.ai/hardware/app-window-manager)
- [Build with Rust](https://docs.pamir.ai/hardware/windows)
- [Window API and protocol](https://docs.pamir.ai/hardware/window-protocol)
- [Light strip](https://docs.pamir.ai/hardware/led-control)
- [Motion sensor](https://docs.pamir.ai/hardware/imu)
- [Speaker and microphone](https://docs.pamir.ai/hardware/audio)
- [NFC tag](https://docs.pamir.ai/hardware/nfc)
- [FP sensor gestures](https://docs.pamir.ai/hardware/fingerprint)
- [Custom screen app](https://docs.pamir.ai/device/custom-screen-app)
- [Index for agents](https://docs.pamir.ai/llms.txt)
