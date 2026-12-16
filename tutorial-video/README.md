# “How to Order with Paperless Studio” tutorial video

A 1080×1920 vertical phone-POV tutorial built from real captures of
https://card-invitation.paperlessstudioco.workers.dev.

## Layout
| Folder | What it is |
|---|---|
| `capture/capture.js` | Captures every screen from the live site at iPhone size (3×). **All `/api/*` calls are answered inside the browser with mock data**, so no draft, upload, order or payment ever reaches the server. Writes `assets/screens/*.png` and `meta.json`/`meta.js` (element positions for the finger taps). |
| `composition/index.html` | The animation engine (phone, browser UI, keyboard, finger, captions, confirmation, background). |
| `composition/timeline.js` | The scene script: timing, taps, swipes, typed text and **all caption wording**. Edit this to change text or pacing. |
| `render/render.js` | Renders stills or the video frame by frame through headless Chromium and ffmpeg. |
| `audio/make_audio.py` | Synthesises the sound effects at the composition’s cue times, plus an original music bed. |
| `render/mux.sh` | Combines video and audio, normalised to −14 LUFS. |
| `storyboard/` | Storyboard for approval and a motion test. |

## Commands (from this folder)
```bash
node capture/capture.js                                  # refresh screens from the live site
node render/render.js --stills 10,20,30                  # preview frames -> output/stills
node render/render.js --out output/video-only.mp4        # full video (about 10 min)
python3 audio/make_audio.py --out output/audio.wav       # soundtrack (needs numpy + scipy)
render/mux.sh output/video-only.mp4 output/audio.wav output/paperless-studio-how-to-order.mp4
```
Live preview in a browser: `python3 -m http.server`, then open
`http://localhost:8000/composition/?t=20` (a still at 20 s) or `?play` (real time).

Sample customer data is fictional (see `capture/capture.js`).
