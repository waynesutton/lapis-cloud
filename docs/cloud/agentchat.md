# Agent chat transcript

A read-only glance at an agent conversation: your messages right in solid bubbles, the agent left in outlines, tool calls as small rows, an approval card at the end. Swipe to scroll.

![Agent chat transcript, Start](/docs/screens/agentchat-1.png)
![Agent chat transcript, After swipe down](/docs/screens/agentchat-2.png)
![Agent chat transcript, After swipe down twice, A](/docs/screens/agentchat-3.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

import textwrap
def bubble(d, text, y, mine):
    lines = textwrap.wrap(text, 34)
    w = max(d.textlength(t, font=F(12)) for t in lines) + 16
    h = len(lines) * 15 + 8
    x = 388 - w if mine else 12
    d.rounded_rectangle((x, y, x + w, y + h), radius=6, outline=0, fill=0 if mine else 1)
    for i, t in enumerate(lines):
        d.text((x + 8, y + 4 + i * 15), t, font=F(12), fill=1 if mine else 0)
    return y + h + 6
# Where the transcript comes from is up to you (a file or API your agent writes);
# the docs do not describe a chat API for screen apps.
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

let style = if mine { PrimitiveStyle::with_fill(BinaryColor::On) } else { PrimitiveStyle::with_stroke(BinaryColor::On, 1) };
RoundedRectangle::with_equal_corners(Rectangle::new(Point::new(x, y), Size::new(w, h)), Size::new(6, 6))
    .into_styled(style).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Status of a long-running agent task; approve or decline with A/B.
- Hand long replies to the Lapis app or a QR code.

## Avoid

- Typing on-device; full markdown.
