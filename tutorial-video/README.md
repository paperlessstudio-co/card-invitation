# “How to Order with Paperless Studio” tutorial video

A 1080×1920 vertical phone-POV tutorial built from real captures of
https://card-invitation.paperlessstudioco.workers.dev.

## Layout
| Folder | What it is |
|---|---|
| `capture/capture.js` | Captures every screen from the live site at iPhone size (3×). **All `/api/*` calls are answered inside the browser with mock data**, so no draft, upload, order or payment ever reaches the server. Writes `assets/screens/*.png` and `meta.json`/`meta.js` (element positions for the taps). `--only order` refreshes just the order form, `--only drafts` just the draft stages. |
| `sprites3d/` | three.js scene that renders the 3D decorations (bow, envelope, heart, gift, coin…) to transparent PNGs in `assets/sprites/`. It also made the 3D hand, which the video no longer uses (owner, 2026-12-23). Run `npm install` here once, then `node sprites3d/make_sprites.js`. |
| `draft-card/` | The two sample drafts in Step 07 (W01 with the tutorial's sample names; draft 2 has the changed time): `node draft-card/make.js` → `assets/draft-1.jpg`, `draft-2.jpg`. |
| `composition/index.html` | The animation engine (phone, browser UI, keyboard, taps, captions, stickers, decorations, confirmation, background). |
| `composition/timeline.js` | The scene script: timing, taps, swipes, typed text and **all caption and sticker wording**. Edit this to change text or pacing. |
| `render/render.js` | Renders stills or the video frame by frame through headless Chromium and ffmpeg. |
| `audio/make_audio.py` | Synthesises the few, soft sound effects (a music-box note per step, a soft tap, a "ding", a chime) plus an optional original music bed. `--no-music` gives the effects-only track. Levels are set by hand, so don't normalise them louder. |
| `final/` | `paperless-studio-how-to-order.mp4` (soft effects only) and `paperless-studio-how-to-order-with-music.mp4` (same, with the soft music bed). |
| `render/render_all.sh` | Renders the full silent video in 4 parts at the same time and joins them. |
| `storyboard/` | Storyboard for approval and a motion test. |

## Commands (from this folder)
```bash
node capture/capture.js                                  # refresh screens from the live site
node render/render.js --stills 10,20,30                  # preview frames -> output/stills
render/render_all.sh output/video-only.mp4                # full silent video
python3 audio/make_audio.py --no-music --out output/sfx.wav   # needs numpy + scipy
python3 audio/make_audio.py --out output/music.wav
ffmpeg -i output/video-only.mp4 -i output/sfx.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest \
  -movflags +faststart final/paperless-studio-how-to-order.mp4   # same with music.wav for the music version
```
Live preview in a browser: `python3 -m http.server`, then open
`http://localhost:8000/composition/?t=20` (a still at 20 s) or `?play` (real time).

Sample customer data and order number `PS-7K2M4Q` are fictional (see `capture/capture.js`).

Step 06 also shows the expected draft date on Track Order (1–2 working days after the payment is confirmed; website
update 2026-12-23).

Step 07 (Approve Your Draft) shows the real Track Order page with mocked stages: the draft appears there, the
customer taps *Request changes* or *Approve draft* there, within 3 days (no reply = approved, up to 2 minor
revisions). Drafts are not sent by chat (owner, 2026-12-23), so the video has no chat scene.
