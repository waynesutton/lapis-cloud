# App skeleton

Open a window over D-Bus, wait for a frame request and send the pixels. These snippets show the window loop and drawing target. Start with Pamir’s runnable [Python](https://docs.pamir.ai/hardware/app-window-manager) or [Rust](https://docs.pamir.ai/hardware/windows) example for a complete client.

![App skeleton](/docs/screens/skeleton-1.png)


```python
import asyncio, socket, struct
from dbus_fast import BusType
from dbus_fast.aio import MessageBus
from PIL import Image, ImageDraw

SERVICE = "ai.pamir.Lapis1"
PATH = "/ai/pamir/Lapis1/AppWindowManager"
IFACE = SERVICE + ".AppWindowManager"
HEADER = struct.Struct("<4sHHHHIIIQQQII")         # 56 bytes, little-endian
CLIENT_FRAME, VISIBILITY, REQUEST, PRESENTED, DROPPED, CLOSING, BACK, INPUT = 1, 2, 3, 4, 5, 6, 7, 8
FULL_FRAME, BACK_INPUT, LEAVES_BACK, TAKES_INPUT = 1, 2, 4, 8

def render(st):
    img = Image.new("1", (400, 240), 1)             # 1 = white
    d = ImageDraw.Draw(img); d.fontmode = "1"
    draw(d, st)                                      # your screen
    return img.tobytes()                             # 12,000 bytes, MSB first

async def main(st):
    client, daemon = socket.socketpair(socket.AF_UNIX, socket.SOCK_SEQPACKET)
    client.setblocking(False)
    bus = await MessageBus(bus_type=BusType.SYSTEM, negotiate_unix_fd=True).connect()
    wm = bus.get_proxy_object(SERVICE, PATH, await bus.introspect(SERVICE, PATH)).get_interface(IFACE)
    caps = await wm.call_get_input_capabilities()
    flags = FULL_FRAME | (LEAVES_BACK if caps & 1 else 0) | (TAKES_INPUT if caps & 2 else 0)
    icons = await wm.call_list_icons()
    await wm.call_create_window("My App", icons[0], daemon.fileno())
    daemon.close()
    loop, seq, pending, dirty = asyncio.get_running_loop(), 0, None, True
    while True:
        pkt = await loop.sock_recv(client, HEADER.size + 1)
        if not pkt:
            return
        _, _, kind, _, fl, win, gen, vis, _, tok, _, _, _ = HEADER.unpack(pkt)
        if kind == VISIBILITY: pending, dirty = None, True
        elif kind == REQUEST: pending = (win, gen, vis, tok)
        elif kind == DROPPED: dirty = True
        elif kind == CLOSING: st.save(); return
        elif kind == INPUT and not fl & 256: dirty = st.on_input(fl & 255) or dirty
        if pending and dirty:
            px = render(st); seq += 1
            win, gen, vis, tok = pending
            hdr = HEADER.pack(b"LPFW", 1, CLIENT_FRAME, HEADER.size, flags,
                              win, gen, vis, seq, tok, 0, len(px), 0)
            await loop.sock_sendall(client, hdr + px)  # one packet per frame
            pending, dirty = None, False
# Validate headers and handle timers as in the official example:
# https://docs.pamir.ai/hardware/app-window-manager
```

```rust
// Cargo.toml
// device_gui_app_window_sdk = { path = "/usr/share/lapis-hwserviced/app-window/sdk-rust/crates/device_gui_app_window_sdk" }
// tokio = { version = "1", features = ["macros", "net", "rt"] }
// embedded-graphics = "0.8"   # optional, third-party
use device_gui_app_window_sdk::{AppWindowClientEvent, AppWindowIcon, AppWindowManagerClient,
    FRAME_STRIDE, NativeMonoFrame, ServerPacket, SubmitOutcome};
use embedded_graphics::{pixelcolor::BinaryColor, prelude::*};

struct Lcd(NativeMonoFrame);
impl OriginDimensions for Lcd { fn size(&self) -> Size { Size::new(400, 240) } }
impl DrawTarget for Lcd {
    type Color = BinaryColor;
    type Error = core::convert::Infallible;
    fn draw_iter<I: IntoIterator<Item = Pixel<BinaryColor>>>(&mut self, px: I) -> Result<(), Self::Error> {
        let stride = usize::from(FRAME_STRIDE);
        for Pixel(p, c) in px {
            if !(0..400).contains(&p.x) || !(0..240).contains(&p.y) { continue; }
            let i = p.y as usize * stride + p.x as usize / 8;
            let bit = 0x80u8 >> (p.x % 8);
            let b = &mut self.0.as_mut_bytes()[i];
            if c.is_on() { *b &= !bit } else { *b |= bit }   // On = black (0 bit)
        }
        Ok(())
    }
}
// main: AppWindowManagerClient::connect_system(), create_window(title, icon),
// then loop on receive_event(); on FrameRequested and redraw: client.submit_frame(&lcd.0).
// Full example: https://docs.pamir.ai/hardware/windows
```

## Test a frame on your computer

This Python example uses the standard library. It writes a 400 × 240 frame to memory and checks its size without opening a device window. Each byte holds eight pixels. The first byte below turns the top-left pixel black.

```python
width, height = 400, 240
frame = bytearray([0xff]) * (width // 8 * height)
frame[0] = 0b01111111
assert len(frame) == 12_000
print(len(frame))
```

The frame travels with a separate 56-byte header. See the [window protocol](/docs/protocol).

## When to use

- Draw only when the daemon requests a frame and something changed (pull model, up to 40 fps).
- Stop drawing when hidden; save state and exit on closing.

## Avoid

- Sending frames on a timer or while hidden.
- Two windows with the same title from two processes: check ListWindows() first.
