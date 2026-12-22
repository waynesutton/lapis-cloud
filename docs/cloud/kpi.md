# KPI drilldown

After uiarc’s KPI drilldown: a 2×2 grid of KPI cards with sparklines. A expands the focused card into a full chart and breakdown; B or A folds it back.

![KPI drilldown, Start](/docs/screens/kpi-1.png)
![KPI drilldown, After swipe down](/docs/screens/kpi-2.png)
![KPI drilldown, After swipe down twice, A](/docs/screens/kpi-3.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

def card(d, x, y, kpi, focused):
    d.rectangle((x, y, x + 193, y + 86), outline=0, width=3 if focused else 1)
    d.text((x + 10, y + 8), kpi.label, font=F(12), fill=0)
    d.text((x + 10, y + 24), kpi.value, font=F(20, True), fill=0)
    d.text((x + 184, y + 10), kpi.delta, font=F(12, True), fill=0, anchor="ra")
    sparkline(d, (x + 10, y + 54, x + 184, y + 78), kpi.series)   # Components > Charts

def draw(d, st):
    if st.open is None:
        for i, k in enumerate(st.kpis[:4]):
            card(d, 4 + (i % 2) * 197, 30 + (i // 2) * 91, k, i == st.focus)
    else:
        k = st.kpis[st.open]
        d.text((10, 26), k.value, font=F(32, True), fill=0)
        sparkline(d, (10, 80, 260, 170), k.series)
# Swipes move focus in the 2x2 grid, A opens; set BACK_INPUT (2) so a single B can close.
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

for (i, k) in st.kpis.iter().take(4).enumerate() {
    let (x, y) = (4 + 197 * (i as i32 % 2), 30 + 91 * (i as i32 / 2));
    let w = if i == st.focus { 3 } else { 1 };
    Rectangle::new(Point::new(x, y), Size::new(194, 87)).into_styled(PrimitiveStyle::with_stroke(BinaryColor::On, w)).draw(&mut lcd)?;
    Text::new(&k.value, Point::new(x + 10, y + 40), MonoTextStyle::new(&FONT_10X20, BinaryColor::On)).draw(&mut lcd)?;
}
// client.set_back_handled(true) makes a single B arrive as BackPressed: fold the card.
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Metrics you glance at: signups, MRR, deploys, error rate.
- Fold and unfold in place instead of navigating.

## Avoid

- More than 4 cards per screen.
- Numbers that change every second.
