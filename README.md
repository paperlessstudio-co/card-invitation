# card-invitation

## Majlis Pertunangan: Nor Sakinah & Mohd Norhisham

Based on catalogue design **E01 (Engagement Burgundy Rose Arch)**. It keeps the same layout, roses and animation, recoloured to **soft pink & champagne**.

| File | What |
|---|---|
| `final_output/Kad_Pertunangan_Sakinah_Norhisham.png` | Static card, 1080×1920: the video's opening layout (Sakinah & Hisham, date) plus the venue name |
| `final_output/Kad_Pertunangan_Sakinah_Norhisham.pdf` | Static card as a 1-page PDF |
| `final_output/Jemputan_Pertunangan_Sakinah_Norhisham.pdf` | The video as a 5-page PDF, one page per scene (title, invitation, calendar, doa, monogram) |
| `final_output/Jemputan_Pertunangan_Sakinah_Norhisham.mp4` | Video, 1080×1920, 35 s, with music (Penjaga Hati, Nadhif Basalamah, from the TikTok link) |

Details used:
* Nor Sakinah (puteri kepada Saiful bin Syahadan & Ayang binti Yusof)
* Mohd Norhisham (putera kepada Mohd Alaudin bin Suud & Sadarwati @ Andi Wati binti A Mohd Noor)
* Sabtu, 12 Disember 2026 / 3 Rejab 1448H (on the card and in every date scene of the video), jam 10.00 pagi
* Lot 80, Lorong Bahagia 2, Homestay Taman Bahagia 2, Batu 7, Sandakan, Sabah

Video scenes: title (Sakinah & Hisham) → invitation with parents' names → December 2026 calendar with
date/time/venue → doa → S & H monogram.

### Source (`source/`)
* `index.html` + `scenes.js`: the card as layers (pattern background, arch, two rose clusters, text, petals).
  Open `index.html?mode=static` for the card, or call `render(t)` for any video frame.
* `assets/`: arch and rose layers lifted from the original E01 artwork and recoloured
  (`tools/extract.py`, `tools/build_layers.py`, `tools/recolour.py`).
* `tools/render.js <out.mp4>` renders the 35 s video (30 fps, no audio; audio muxed with ffmpeg),
  `tools/snap.js static 0` renders the card, `tools/pages.js <dir>` renders the PDF pages at 2x.
