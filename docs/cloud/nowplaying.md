# Now playing

Dithered artwork, title, progress and transport. A plays/pauses, swipes skip. Community precedent: @swairshah’s "Lapis Pod" iPod-style player shown on X (no public code yet).

![Now playing, Start](/docs/screens/nowplaying-1.png)
![Now playing, After swipe down twice, A](/docs/screens/nowplaying-2.png)
![Now playing, After swipe down twice, A, swipe right](/docs/screens/nowplaying-3.png)
![Now playing, A few seconds later](/docs/screens/nowplaying-4.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

from PIL import Image, ImageOps
def art_1bit(path, size=150):                # once per track, then cache
    im = ImageOps.fit(Image.open(path).convert("L"), (size, size))
    return ImageOps.autocontrast(im).convert("1")   # Floyd-Steinberg

def draw(img, d, st):
    img.paste(st.art, (12, 12))
    d.text((178, 22), st.title, font=F(20, True), fill=0)
    d.text((178, 50), st.artist, font=F(12), fill=0)
    d.rectangle((178, 120, 388, 122), fill=0)
    d.rectangle((178, 118, 178 + round(210 * st.progress), 124), fill=0)
# Audio goes through PipeWire on Lapis; see "lapis hw audio" on the device.
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

// Pre-dither artwork once into 1-bit rows, then copy whole bytes into the frame.
// Place it at a byte-aligned x (e.g. 16) so rows copy without bit shifting:
let stride = usize::from(FRAME_STRIDE);
for (row, bits) in art_rows.iter().enumerate() {
    let start = (12 + row) * stride + 2;          // x = 16 px
    lcd.0.as_mut_bytes()[start..start + bits.len()].copy_from_slice(bits);
}
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- Audio the device plays through its speaker, or a remote player.

## Avoid

- Dithering artwork every frame: do it once per track.

## References

- [@swairshah on X](https://x.com/swairshah/status/2123224192527331579)
