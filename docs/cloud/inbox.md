# Notification inbox

Notifications with unread dots, source icon and age. A marks read, swipe left dismisses (like the switcher’s swipe-left to end an app).

![Notification inbox, Start](/docs/screens/inbox-1.png)
![Notification inbox, After swipe down](/docs/screens/inbox-2.png)
![Notification inbox, After swipe down twice, A](/docs/screens/inbox-3.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def ellipsize(d, s, font, max_w):
    if d.textlength(s, font=font) <= max_w:
        return s
    while s and d.textlength(s + "…", font=font) > max_w:
        s = s[:-1]
    return s + "…"

def row(d, y, n, focused):
    ink = 1 if focused else 0
    if focused:
        d.rectangle((4, y, 395, y + 32), fill=0)
    d.text((40, y + 2), n.source, font=F(12, True), fill=ink)
    d.text((40, y + 17), ellipsize(d, n.title, F(12), 300), font=F(12), fill=ink)
    d.text((372, y + 3), n.age, font=F(10), fill=ink, anchor="ra")
    if n.unread:
        d.ellipse((382, y + 6, 388, y + 12), fill=ink)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

if n.unread {
    Circle::with_center(Point::new(385, y + 9), 7).into_styled(PrimitiveStyle::with_fill(ink)).draw(&mut lcd)?;
}
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Agent results, connector alerts, reminders.

## Avoid

- Bodies longer than one line in the list.
