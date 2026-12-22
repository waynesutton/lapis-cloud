# Hardware

Look up an input code or a hardware interface. Check [Pamir’s hardware API](https://docs.pamir.ai/hardware) for the current permissions and service names.

## Input

| Code | Event | Notes |
| --- | --- | --- |
| 1 / 2 | Select (A) down / up | Act on up. Ignore an up marked canceled |
| 3 / 4 | FP sensor button down / up | A tap usually follows within 0.35 s |
| 5 | Swipe up |  |
| 6 | Swipe down |  |
| 7 | Swipe left |  |
| 8 | Swipe right |  |
| 9 | Tap | A light touch on the sensor |
| 10 | Tap hold | May repeat while the finger rests |
| kind 7 | Back (B) | Only if the frame sets back_input. A double press always opens the switcher |
| none | Power | Always the system's |

An app receives these on its own socket when its frames set takes_input. At most four presses queue before the app must draw again.

## Input grammar across apps

| Input | Convention | Seen in |
| --- | --- | --- |
| Swipe left / right | Previous or next page or item | weather, dashboard, flight, card game |
| Swipe up / down | Open or dismiss details, or change a value or selection | weather, flight, pomodoro, card game |
| Tap | Primary toggle | pomodoro, flight, weather |
| Tap hold | Secondary toggle such as mute | dashboard |
| Select (A) | Confirm, or the page's one action | dashboard, card game, weather |
| Back (B) | Leave to the switcher | all |

## Light strip

Eight RGB pixels, the only colour on the device. An app acquires it for its displayed window after the first presented frame, and loses it on focus change, expiry, Stealth or suspend.

Boost, 12 psi Teal fill, length is magnitude. Dashboard

Vacuum, 8 psi Same meter, indigo for the other sign. Dashboard

Coolant, warm Each pixel steps toward red as the reading rises. Dashboard

Focus, 60% done Warm fill with a pulsing lead pixel. Pomodoro

Break, draining Cool colour, drains the other way. Pomodoro

Ready Dim end markers only. Pomodoro

Complete Five white flashes, then dim. Pomodoro

Colours are taken from the two apps that drive the strip. Community code reverses the pixel order to match the screen's left to right.

## Other hardware an app can use

| Part | Interface | What an app gets |
| --- | --- | --- |
| Motion sensor | ai.pamir.Lapis1.Imu | ClaimSensor(interval_ms), Accel, Gyro, Orientation, MountMatrix. 52 or 104 Hz |
| Speaker and mics | ai.pamir.Lapis1.Audio | Volume, mute, sink and source selection. Play through PipeWire with gst-launch-1.0 |
| NFC tag | ai.pamir.Lapis1.Nfc | ReadNdef, WriteNdef up to 503 bytes, TagDetected signal. Passive tag, not a reader |
| FP gestures | ai.pamir.Lapis1.Fingerprint | Global NavigationGesture signal. Quiet while a window has focus |
| Light strip | ai.pamir.Lapis1.LedControl | Acquire, SetPixels (8 triples), StartPreset, SetBrightness, Renew, Release |
| Screen | ai.pamir.Lapis1.AppWindowManager | CreateWindow, ListIcons, GetCapabilities, ListWindows |

For current access rules see [GPIO power](https://docs.pamir.ai/hardware/gpio-expansion), [temperature and fan](https://docs.pamir.ai/hardware/thermal) and [sensor gestures](https://docs.pamir.ai/hardware/fingerprint).

## The device

Check [Pamir’s specs](https://www.pamir.ai/specs) before buying parts. The table reflects [launch coverage](https://www.hackster.io/news/pamir-ai-launches-the-lapis-one-linux-computer-2c5446b94a23).

| Fact | Value | Source |
| --- | --- | --- |
| Screen | Sharp monochrome memory LCD, 400 x 240, reflective | Hackster, docs |
| Compute | Rockchip RK3576, 8 GB RAM, 64 GB eMMC, M.2 2230, microSD | Hackster |
| Ports and radios | Four USB-C, 12-pin magnetic GPIO, Wi-Fi 6, Bluetooth 5.4 | Hackster |
| Battery | 3,300 mAh | Hackster |
| OS | Debian 13-based Lapis OS with Nix | Hackster |
