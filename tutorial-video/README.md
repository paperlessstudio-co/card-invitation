# “How to Order with Paperless Studio” tutorial video

A 1080×1920 vertical phone-POV tutorial built from real captures of
https://card-invitation.paperlessstudioco.workers.dev.

## Layout
| Folder | What it is |
|---|---|
| `capture/capture.js` | Captures every screen from the live site at iPhone size (3×). **All `/api/*` calls are answered inside the browser with mock data**, so no draft, upload, order or payment ever reaches the server. Writes `assets/screens/*.png` and `meta.json`/`meta.js` (element positions for the finger taps). |
| `sprites3d/` | three.js scene that renders the cute 3D hand (7 press frames) and the 3D decorations (bow, envelope, heart, gift, coin…) to transparent PNGs in `assets/sprites/`. Run `npm install` here once, then `node sprites3d/make_sprites.js`. |
| `composition/index.html` | The animation engine (phone, browser UI, keyboard, 3D hand, captions, stickers, decorations, chat illustration, confirmation, background). |
| `composition/timeline.js` | The scene script: timing, taps, swipes, typed text and **all caption, sticker and chat wording**. Edit this to change text or pacing. |
| `render/render.js` | Renders stills or the video frame by frame through headless Chromium and ffmpeg. |
| `audio/make_audio.py` | Synthesises the sound effects at the composition’s cue times, plus an original music bed (electric piano + music-box melody). `--no-music` gives an effects-only track. |
| `final/` | The finished MP4 (sound effects only, no music). |
| `render/mux.sh` | Combines video and audio, normalised to −14 LUFS. |
| `storyboard/` | Storyboard for approval and a motion test. |

## Commands (from this folder)
```bash
node capture/capture.js                                  # refresh screens from the live site
node render/render.js --stills 10,20,30                  # preview frames -> output/stills
node render/render.js --out output/video-only.mp4        # full video (about 10 min)
python3 audio/make_audio.py --out output/audio.wav       # soundtrack (needs numpy + scipy)
render/mux.sh output/video-only.mp4 output/audio.wav output/paperless-studio-how-to-order.mp4
# final/ uses the effects-only version (no music), at -16 LUFS:
python3 audio/make_audio.py --no-music --out output/audio-sfx-only.wav
ffmpeg -i output/video-only.mp4 -i output/audio-sfx-only.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-16:TP=-3:LRA=11" -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart \
  final/paperless-studio-how-to-order.mp4
```
Live preview in a browser: `python3 -m http.server`, then open
`http://localhost:8000/composition/?t=20` (a still at 20 s) or `?play` (real time).

Sample customer data and order number `PS-7K2M4Q` are fictional (see `capture/capture.js`).

Step 07 (Approve Your Draft) shows the real Track page in the *Awaiting Approval* stage
(mocked), then a generic chat illustration: the site has no approve button; drafts are
approved or revised by replying on Threads, as the Terms describe (reply within 24 hours,
up to 2 minor revisions, final files on Google Drive for 7 days).
