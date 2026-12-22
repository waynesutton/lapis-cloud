# App-window protocol

Check packet fields against [Pamir’s window protocol](https://docs.pamir.ai/hardware/window-protocol) and the installed `/usr/share/lapis-hwserviced/app-window/protocol.json`. These notes include [community observations](https://github.com/JohnLHolloway/lapis-app-window-notes) from lapis-hwserviced 0.10.0.

## D-Bus interface

System bus. Service `ai.pamir.Lapis1`, object `/ai/pamir/Lapis1/AppWindowManager`, interface `ai.pamir.Lapis1.AppWindowManager`.

| Method | In | Out |
|---|---|---|
| GetCapabilities | | protocol_version u32, width u16, height u16, stride u16, pixel_format str, max_fps u8, max_title_bytes u16, max_windows u8, icon_catalog_version u16, catalog_sha256 str |
| GetChromeCapabilities | | safe_area_inset, toolbar_x, toolbar_y, toolbar_width, toolbar_height (all u16) |
| GetInputCapabilities | | u32 bitfield. Bit 0 BACK, bit 1 FOCUS |
| ListIcons | | array of icon names |
| CreateWindow | title str, icon str, frame socket fd (`ssh`) | object path |
| ListWindows | | array of (path, window_generation, pid, title, icon) |
| GetPresentationState | | generation, mode, target_path, window_generation, owner_pid, title, icon |

Observed: 400 x 240, stride 50, `MONO_1BPP_MSB_FIRST`, 40 fps, 30 title bytes, 24 windows, chrome `(4, 0, 215, 400, 25)`, input capabilities 3, 54 icons. The official docs do not list icon names. Seen in apps: `sun`, `moon`, `clock`, `terminal`, `globe`, `gamepad`.

The caller must be root or in the `lapis-display-client` group. The shipped `lapis` user is. A missing group shows up only as a D-Bus AccessDenied, so log uid and groups at startup.

## Opening a window

1. Connect to the system bus with unix fd passing enabled.
2. Create `socketpair(AF_UNIX, SOCK_SEQPACKET)`, both ends non-blocking and close-on-exec. A stream socket is refused.
3. Call `CreateWindow(title, icon, fd)` passing one end. Close that end locally afterwards.
4. The reply is `/ai/pamir/Lapis1/AppWindows/w<window_id>/g<generation>`. Parse both numbers. Every packet you send repeats them.
5. Wait. Creating the window is enough to be presented.

The title is what the app switcher shows. The icon must come from ListIcons or the call is refused. The window object path has no methods. All traffic uses the socket.

## The LPFW header

Little-endian, 56 bytes. Python: `struct.Struct("<4sHHHHIIIQQQII")`.

| Offset | Field | Type |
|---|---|---|
| 0 | magic `LPFW` | 4 bytes |
| 4 | version = 1 | u16 |
| 6 | kind | u16 |
| 8 | header_len = 56 | u16 |
| 10 | flags (per kind) | u16 |
| 12 | window_id | u32 |
| 16 | window_generation | u32 |
| 20 | visibility_generation | u32 |
| 24 | sequence | u64 |
| 32 | visibility_token | u64 |
| 40 | argument | u64 |
| 48 | payload_len | u32 |
| 52 | reserved = 0 | u32 |

## Packet kinds

| Kind | Name | Direction |
|---|---|---|
| 1 | client_frame | app to daemon |
| 2 | visibility_changed | daemon to app |
| 3 | frame_requested | daemon to app |
| 4 | frame_presented | daemon to app |
| 5 | frame_dropped | daemon to app |
| 6 | closing | daemon to app |
| 7 | back_pressed | daemon to app |
| 8 | input | daemon to app |

### client_frame

Exactly 12,056 bytes: header plus 12,000 bytes of pixels. Row 0 first, MSB first in each byte, 50 bytes per row, 1 = white.

| Flag bit | Meaning |
|---|---|
| 0 | Full frame. Required |
| 1 | This screen handles B. One B arrives as `back_pressed`. A second B within 350 ms opens the switcher |
| 2 | This screen leaves B to the system. One B opens the switcher |
| 3 | This screen takes input. A, the fingerprint button and sensor gestures arrive as `input` packets |

Bits 1 and 2 are mutually exclusive according to the notes. Use bit 2 for a single-screen app and bit 1 only when B means "back" inside your app. Check GetInputCapabilities first. A daemon that does not advertise a bit closes windows that set the matching flag.

`visibility_generation`, `visibility_token` come from the last visible `visibility_changed`. `sequence` starts at 1 for each grant and must increase. `argument` is 0. `payload_len` is 12,000.

With Pillow, a mode `"1"` image of 400 x 240 gives the payload directly through `image.tobytes()`. With numpy, `np.packbits(bits, axis=1).tobytes()` where `bits` is a `(240, 400)` bool array.

### visibility_changed

No payload. Flags bit 0 = visible. Bits 8 to 15 = reason.

| Reason | Meaning |
|---|---|
| 1 | selected, you are on screen |
| 2 | picker, the switcher is up |
| 3 | system_scene |
| 4 | suspended |
| 5 | display_degraded |
| 6 | deselected |

Visible means a nonzero token and a higher visibility_generation. Hidden means token zero, and anything sent is discarded.

### frame_dropped reasons

1 superseded, 2 rate_limited, 3 stale_visibility, 4 non_increasing_sequence, 5 display_unavailable.

## Frame cycle

```text
visibility_changed(visible, token)
frame_requested(serial, token)   -> send client_frame(sequence 1)
frame_presented(sequence 1)
frame_requested(serial + 1)      -> send client_frame(sequence 2)
```

`frame_requested.argument` is the CLOCK_MONOTONIC time the daemon would like the frame by. Your frame rate is your render speed, because the next request only comes after the last frame is resolved.

## Input

Input packets (kind 8): low byte of flags is the code, bit 8 is canceled, sequence is a serial within the grant, argument is CLOCK_MONOTONIC nanoseconds.

| Code | Event |
|---|---|
| 1 / 2 | Select (A) down / up |
| 3 / 4 | Fingerprint button down / up |
| 5 | Swipe up |
| 6 | Swipe down |
| 7 | Swipe left |
| 8 | Swipe right |
| 9 | Tap |
| 10 | Tap hold. May repeat while the finger rests |

Every down has an up. An up with canceled set means focus was lost during the press, so do not act on it. A fingerprint button click also touches the sensor, and a tap usually follows the up by 0.2 to 0.35 s. Use the button or taps, not both. A gap in the serial means inputs were dropped.

One app reports that some pads send both a tap and an upward swipe for one motion. Debounce swipe-first if both are bound.

## Closing

`closing` flags: 1 client_requested, 2 process_exited, 3 socket_closed, 4 protocol_violation, 5 service_shutdown, 6 user_closed. After a user close the daemon sends SIGTERM, then SIGKILL two seconds later. Save state and exit. Do not reconnect on service_shutdown.

There is one window per process and no call to close another process's window. Use a lock file and check ListWindows for your title before creating one.

## Other hardware interfaces

All on the system bus under service `ai.pamir.Lapis1`. Summarised from the official pages, so check them for signatures.

**Light strip** (`/hardware/led-control`). Object `/ai/pamir/Lapis1/LedControl`, interface `ai.pamir.Lapis1.LedControl`.

- `Acquire(window_id, window_generation, ttl_ms)` returns a token. TTL is 1000 to 60000 ms. Acquire after your first `frame_presented`.
- `SetPixels(token, a(yyy))` takes exactly 8 RGB triples. Also `StartPreset(token, level, color, loop_forever)` with color blue, amber or red, `StartPresetHsv`, `SetBrightness`, `SetStepInterval` (5 to 50 ms), `Renew`, `Release`.
- The grant belongs to the caller's displayed, unobstructed window. It is lost on focus change, disconnect, expiry, Stealth or suspend, and revoked effects are not replayed. Treat AccessDenied as temporary and retry after a short sleep.
- Community apps report that hardware pixel order runs opposite to the screen's left to right. The OBD dashboard uses a 15 s TTL and renews every 8 s.

**Motion sensor** (`/hardware/imu`). Object `/ai/pamir/Lapis1/Imu`, interface `ai.pamir.Lapis1.Imu`. `ClaimSensor(interval_ms)` returns a token and `ReleaseSensor(token)` gives it back. Properties: `Accel` (g), `Gyro` (deg/s), `Orientation` (w, x, y, z), `DieTemperature`, `MountMatrix`. The `Samples` signal reaches claim holders only. 10 ms gives 104 Hz and 20 ms gives 52 Hz.

**Audio** (`/hardware/audio`). Object `/ai/pamir/Lapis1/Audio`. Properties `Volume`, `Muted`, `MicMuted`, sinks and sources. Methods `GetVolume`, `SetVolume`, `SetMute`, `SetMicMuted`, `SelectSink`, `SelectSource` with endpoints Auto, Builtin, Display, Bluetooth. Play and record through PipeWire with `gst-launch-1.0`. Never use ALSA `hw:` or `plughw:`. Check `MicMuted` before recording, because the mic records silence while muted.

**NFC tag** (`/hardware/nfc`). Object `/ai/pamir/Lapis1/Nfc`. `ReadNdef()`, `WriteNdef(bytes)` up to 503 bytes, signal `TagDetected(uid, records)`, property `DeviceAvailable`. The device is a passive tag, not a reader.

**FP sensor gestures** (`/hardware/fingerprint`). Object `/ai/pamir/Lapis1/Fingerprint`, signal `NavigationGesture(gesture, monotonic_usec, source)` with gestures Up, Down, Left, Right, Press, LongPress, Wake. This is the global signal. It goes quiet while a window holds input focus through flag bit 3, so a focused app should read `input` packets instead.

**Rust.** Crate `device_gui_app_window_sdk`, a path dependency at `/usr/share/lapis-hwserviced/app-window/sdk-rust/crates/device_gui_app_window_sdk`. `AppWindowManagerClient::connect_system()`, then `create_window(title, AppWindowIcon::Terminal)`.

**Not offered to apps.** Power button, fan speed, GPIO power, fingerprint enrollment and matching.

**Seen in community apps only.** `lapis_sdk.hwsd.LapisClient` with `lapis.led.set_pixels`, `lapis.led.stop`, `lapis.imu.claim`, `lapis.imu.accel` (pomodoro timer). `lapis background run --session-id <id> --description "Weather" -- sh ./run.sh` to keep an app running as a managed child (weather app).
