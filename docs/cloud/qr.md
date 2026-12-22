# QR code

Hand a link from the device to a phone. Use 3 to 4 px modules and a white quiet zone. The preview pattern is illustrative and not scannable; generate real codes with the qrcode package.

![QR code](/docs/screens/qr-1.png)


```python
# Uses the app skeleton (Foundations > App skeleton): render(st) builds
# img = Image.new("1", (400, 240), 1); d = ImageDraw.Draw(img)  # 1 = white, 0 = black
# and sends img.tobytes() (12,000 bytes, MSB first) when the daemon asks for a frame.
# F(size, bold) loads DejaVu Sans (Foundations > Typography).

import qrcode                          # third-party, pure Python

def draw_qr(d, x, y, data, module=4):
    q = qrcode.QRCode(border=2, error_correction=qrcode.constants.ERROR_CORRECT_M)
    q.add_data(data)
    q.make(fit=True)
    for r, row in enumerate(q.get_matrix()):
        for c, dark in enumerate(row):
            if dark:
                d.rectangle((x + c * module, y + r * module,
                             x + c * module + module - 1, y + r * module + module - 1), fill=0)
```

```rust
// Uses the Rust skeleton (Foundations > App skeleton): Lcd wraps NativeMonoFrame
// and implements embedded-graphics DrawTarget<Color = BinaryColor> (On = black ink).
// embedded-graphics is a third-party crate, not part of the Lapis SDK.

// e.g. the qrcode crate: let code = qrcode::QrCode::new(url)?;
let width = code.width();
for (i, c) in code.to_colors().iter().enumerate() {
    if *c == qrcode::Color::Dark {
        let (cx, cy) = ((i % width) as i32, (i / width) as i32);
        Rectangle::new(Point::new(20 + cx * 4, 20 + cy * 4), Size::new(4, 4))
            .into_styled(PrimitiveStyle::with_fill(BinaryColor::On)).draw(&mut lcd)?;
    }
}
```

These are drawing examples. Use the [app skeleton](/docs/skeleton) for the window and [typography](/docs/type) for fonts. Check the [Pamir window protocol](https://docs.pamir.ai/hardware/window-protocol) for your device.

## When to use

- 3+ px per module, 2+ module quiet zone, short URLs.

## Avoid

- A QR on dither or under the status bar.
