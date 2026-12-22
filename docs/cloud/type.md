# Typography scale

1-bit text has no anti-aliasing, so size and weight do all the work. These previews use DejaVu Sans rendered by PIL in mode "1", as the community apps do.

![Typography scale, Scale](/docs/screens/type-1.png)
![Typography scale, Sample](/docs/screens/type-2.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

from PIL import ImageFont
DEJAVU = "/usr/share/fonts/truetype/dejavu/"
def F(size, bold=False):
    return ImageFont.truetype(DEJAVU + ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"), size)

def draw(d, st):
    d.fontmode = "1"                       # no anti-aliasing
    d.text((10, 8), "Good morning", font=F(20, True), fill=0)
    d.text((10, 40), "3 agents ran overnight.", font=F(12), fill=0)
# Check the font path exists on the device; flight-app and pomodoro-app fall back
# between DejaVu and Liberation for that reason.
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

use embedded_graphics::mono_font::{ascii::{FONT_6X10, FONT_10X20}, MonoTextStyle};
use embedded_graphics::text::Text;
Text::new("Good morning", Point::new(10, 24), MonoTextStyle::new(&FONT_10X20, BinaryColor::On)).draw(&mut lcd)?;
Text::new("3 agents ran overnight.", Point::new(10, 44), MonoTextStyle::new(&FONT_6X10, BinaryColor::On)).draw(&mut lcd)?;
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- 10 px hints, 12 px body, 16 px bold titles, 20 to 32 px values, 56 px hero numbers.
- The device ships its own bitmap fonts (Avicenna 18, Kohi Mono 20, Kohi 11 digits) in /usr/share/lapis-hwserviced/gui/mono/font/ (per lapis-app-window-notes).

## Avoid

- Text under 10 px, thin weights, italics.
- Paragraphs: one idea per screen.
