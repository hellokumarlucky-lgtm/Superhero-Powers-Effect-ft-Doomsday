<img width="1808" height="1365" alt="architecture" src="https://github.com/user-attachments/assets/6ded5b82-3cc4-4eb0-b1cd-4553d7f1e221" />
[super.md](https://github.com/user-attachments/files/36791196/super.md)
# Ridohero webeffect by HAMFER

A Chrome extension that gives your video calls superpowers on Google Meet and WhatsApp Web.

![How Ridohero webeffect works](docs/architecture.png)

## Powers

| Key | Power |
|-----|-------|
| 1 | Laser Eyes |
| 2 | Web Shooter |
| 3 | Titan Visor |
| 4 | Mystic Magic |
| 0 | Off |

Use `Shift` + arrows to move an effect, and `Shift` + plus or minus to resize it.

## Technology

| Technology | What it does here |
|------------|-------------------|
| Chrome Extension, Manifest V3 | Packages the popup and content scripts |
| JavaScript, HTML, CSS | All the code; no frameworks or build step |
| Content scripts (isolated and `MAIN` world) | `bridge.js` receives popup messages; `main.js` works with the page's camera |
| `getUserMedia` wrapper | Intercepts the camera request made by the call |
| Canvas 2D | Draws each frame and effect (gradients, glow, particles) |
| `canvas.captureStream()` | Turns the canvas back into a video track |
| `chrome.storage.local` | Remembers the last power picked in the popup |
| CSS animations | Animates the popup |

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Refresh your call page and allow camera and microphone access.

## Limitations

- Effects do not track your face or hands.
- Some versions of Meet or WhatsApp Web may set up the camera in a way the extension cannot intercept.
- After a page reload, pick your power again. The popup may still highlight the previous one.

## Privacy

Video is processed in your browser. The extension does not upload it; your call service receives the finished stream as usual.
