# Input map

No touch screen. With focused input (frame flag takes_input = 8) an app gets A (select), the FP button, and the FP sensor swipes, tap and hold. B (back) depends on the frame flags. Try the pad or your keyboard.

![Input map, Start](/docs/screens/input-1.png)
![Input map, After swipe down](/docs/screens/input-2.png)
![Input map, After swipe down twice, A](/docs/screens/input-3.png)
![Input map, After swipe down twice, A, swipe right](/docs/screens/input-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

A_DOWN, A_UP, FP_DOWN, FP_UP = 1, 2, 3, 4
SWIPE_UP, SWIPE_DOWN, SWIPE_LEFT, SWIPE_RIGHT, TAP, HOLD = 5, 6, 7, 8, 9, 10
BACK_INPUT, LEAVES_BACK, TAKES_INPUT = 2, 4, 8     # frame flags, OR with FULL_FRAME = 1

last_fp_up = 0
def on_input(st, flags, when_ns):                  # input packet (kind 8)
    global last_fp_up
    if flags & 256:                                # canceled release: do nothing
        return False
    code = flags & 255
    if code == FP_UP:
        last_fp_up = when_ns
    if code == TAP and when_ns - last_fp_up < 400_000_000:
        return False                               # tap caused by the button press
    if code in (A_UP, FP_UP): st.activate()
    elif code == SWIPE_UP: st.move(-1)
    elif code == SWIPE_DOWN: st.move(+1)
    return True                                    # redraw
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

client.set_back_handled(false)?;          // Back opens the switcher
if client.focus_input() { client.set_takes_input(true)?; }
// in the event loop:
// AppWindowClientEvent::StateChanged(ServerPacket::Input(ev)) => { /* ev.code: ADown, AUp,
//     FingerprintDown, FingerprintUp, SwipeUp, SwipeDown, SwipeLeft, SwipeRight, Tap, TapHold */ }
// AppWindowClientEvent::StateChanged(ServerPacket::BackPressed(_)) => { /* only with set_back_handled(true) */ }
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Swipe up/down moves focus, left/right changes page or value, A or FP press selects.
- Tap for a light secondary action, hold for reset or confirm.
- Single-screen apps set leaves_back (4); set back_input (2) only when a screen has its own Back.

## Avoid

- Acting on a tap right after an FP-button release (the press also touches the sensor).
- Global Button/Fingerprint D-Bus signals for window input.
- Assuming delivery: at most 4 inputs arrive until you send another frame.
