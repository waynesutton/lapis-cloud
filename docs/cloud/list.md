# List & menu

The workhorse. Swipe up/down moves an inverted focus row, the list scrolls to keep it visible, A opens. Six 29 px rows fit above the status bar.

![List & menu, Inverted rows](/docs/screens/list-1.png)
![List & menu, Side bar](/docs/screens/list-2.png)
![List & menu, Icons](/docs/screens/list-3.png)
![List & menu, After swipe down](/docs/screens/list-4.png)
![List & menu, After swipe down twice, A](/docs/screens/list-5.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

ROW, TOP, VISIBLE = 29, 33, 6

def draw(d, st):
    d.text((10, 8), "Menu", font=F(16, True), fill=0)
    d.line((4, 30, 395, 30), fill=0)
    for r in range(VISIBLE):
        k = st.top + r
        y = TOP + r * ROW
        on = k == st.focus
        if on:
            d.rectangle((4, y, 383, y + ROW - 2), fill=0)
        d.text((16, y + 6), st.items[k], font=F(16, True) if on else F(12), fill=1 if on else 0)
    h = 174 * VISIBLE // len(st.items)
    y0 = TOP + 174 * st.top // len(st.items)
    d.rectangle((391, y0, 393, y0 + h), fill=0)       # scroll indicator

def move(st, delta):                                 # SWIPE_UP -1, SWIPE_DOWN +1
    n = len(st.items)
    st.focus = max(0, min(n - 1, st.focus + delta))
    if st.focus < st.top + 1: st.top = max(0, st.focus - 1)
    if st.focus > st.top + 4: st.top = min(n - VISIBLE, st.focus - 4)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

for r in 0..6 {
    let k = st.top + r;
    let y = 33 + 29 * r as i32;
    let on = k == st.focus;
    if on {
        Rectangle::new(Point::new(4, y), Size::new(380, 28))
            .into_styled(PrimitiveStyle::with_fill(BinaryColor::On)).draw(&mut lcd)?;
    }
    let ink = if on { BinaryColor::Off } else { BinaryColor::On };
    Text::new(&st.items[k], Point::new(16, y + 19), MonoTextStyle::new(&FONT_10X20, ink)).draw(&mut lcd)?;
}
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Rows 24 to 30 px, chevrons for drill-in, a scroll indicator on the right.
- Keep the focused row one row away from the edge while scrolling.

## Avoid

- Wrap-around focus in long lists.
- Rows thinner than 20 px.
