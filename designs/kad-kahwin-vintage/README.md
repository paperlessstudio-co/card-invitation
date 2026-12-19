# Kad Kahwin: 3 Vintage-Sketch Concepts

Each concept has three files: a front and a back (PNG, 2160×3840) and a video (MP4, 1080×1920, 30 fps, 32 s, H.264 with AAC audio).

| Concept | Look | Video motion |
|---|---|---|
| **Design 1: Bingkai Diraja** | Olive damask, maroon velvet oval, gilded baroque frame, side bouquets, songket border | Frame unveils with a gold shimmer, names are written in, then the camera zooms through the frame into the details |
| **Design 2: Taman Senja** | Deep forest green, burgundy and marigold garland, line-art chandelier and pillars, gold script | Pillars and chandelier draw themselves, the candles light, the garland drops in, then the view scrolls down to the details |
| **Design 3: Taman Orkid** | Sage damask, ivory arch window, orchid columns, gold butterflies | The arch draws itself, the orchids grow up and butterflies flutter in, then the details slide in as cards inside the arch |

**All names, dates, venues, phone numbers and programmes are fictional sample content. Each design has its own set:**

| Design | Couple | Date | Venue |
|---|---|---|---|
| 1 | Aisyah & Haziq | Sabtu, 12 Jun 2027 | Dewan Seri Melati, Shah Alam |
| 2 | Sofea & Irfan | Ahad, 19 Sep 2027 | Laman Seri Kenanga, Kajang |
| 3 | Alya & Danish | Sabtu, 4 Dis 2027 | Dewan Orkid Permai, Bandar Baru Bangi |

Edit them in `source/lib/info.js` (one block per design). Each QR code opens a Google Maps search for that design's sample venue.
To rebuild: serve `source/` over HTTP on port 8765. Run `node tools/shot.js "designs/static.html?d=N&v=front|back" out.png 1080 1920 2` for the statics and `node tools/record.js N out.mp4 30` for a video.
Then combine the video with music in ffmpeg. The delivered videos use the songs the owner supplied: one per design, the first 32 s of each, with fade-in and fade-out, normalised to -16 LUFS. `tools/music.py` can still generate an original royalty-free alternative.
**Flowers:** real historical botanical art. The plates are by Redouté and others, from 1800–1830, and come from the Cleveland Museum of Art Open Access collection (CC0, public domain). See `CREDITS.md` for the full list.
To rebuild the flower arrangements: download the plates by their CMA ids into `hi/`, then run `source/tools/botanical/cutout.py` to cut out the backgrounds (output goes to `cut/`).
Then run `source/tools/botanical/build.py d1|d2|d3`, which composes the cut-outs into the `d*_*.png` assets.
**Ornaments:** the gilded frame, songket, chandelier and pillars are drawn in code (`source/lib/orn.js`). Fonts are Google Fonts under the OFL.
