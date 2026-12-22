# Toasts & dialogs

A modal confirm with two choices, or a toast that slides in and times out. A dithered scrim behind a dialog makes the layer read.

![Toasts & dialogs, Dialog](/docs/screens/dialogs-1.png)
![Toasts & dialogs, Toast](/docs/screens/dialogs-2.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def dialog(d, title, body, focus):
    shade(d, (0, 0, 400, 215), 5)            # scrim (Foundations > Shades)
    d.rectangle((60, 50, 339, 169), fill=1, outline=0, width=2)
    d.text((200, 66), title, font=F(16, True), fill=0, anchor="mt")
    d.text((200, 90), body, font=F(12), fill=0, anchor="mt")
    for i, label in enumerate(["Cancel", "Delete"]):
        button(d, 80 + i * 124, 124, 112, 30, label, focus == i, F(12, True))
# Toast: st.toast_until = time.monotonic() + 2, and mark dirty from a timer so it disappears.
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

Rectangle::new(Point::new(60, 50), Size::new(280, 120))
    .into_styled(PrimitiveStyleBuilder::new().fill_color(BinaryColor::Off).stroke_color(BinaryColor::On).stroke_width(2).build())
    .draw(&mut lcd)?;
Text::with_alignment("Delete 3 messages?", Point::new(200, 80), MonoTextStyle::new(&FONT_10X20, BinaryColor::On), Alignment::Center).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Dialog for destructive or irreversible actions.
- Toast for confirmations; hide after ~2 s.

## Avoid

- Stacked toasts.
- Dialog text longer than two lines.
