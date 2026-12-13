# card-invitation

Production files for paperless.co digital invitations (static card + video).

```
fonts/                     self-hosted Google Fonts (Pinyon Script, Cormorant Garamond/SC, Amiri, Jost)
templates/<CODE>/
  src/                     the catalogue's template image + preview video
  plates/                  clean art layers cut from the template (text removed) + manifest.json
  clean_static.py          rebuilds the static card's background without the sample text
  extract_*.py             cut the video's art layers out of src/preview.mp4
  static.html              static card layout (1080x1920), filled from order.json
  video.html               video timeline (720x1280 layout, rendered at 1080x1920) driven by render(t)
orders/<ORDER>/
  order.json               the order as received + the text used on the card
  audio/                   music (not committed; see below)
  output/                  delivered files
tools/
  render_static.js         node tools/render_static.js orders/<ORDER> --mode draft|final
  render_video.js          node tools/render_video.js orders/<ORDER> --mode draft|final [--stills 1,5.5,12]
  delivery.js              file naming + draft watermark ("PREVIEW • paperlessstudio.co")
  loop_audio.py            extend a short sound clip by repeating one musical phrase
```

## Re-rendering an order

```
pip install yt-dlp numpy scipy opencv-python-headless
# music: download the sound the customer linked, then extend it to the video length
yt-dlp -o orders/PS-SRTW7Q/audio/tt.mp4 "https://vt.tiktok.com/ZSGBXbHyS/"
ffmpeg -i orders/PS-SRTW7Q/audio/tt.mp4 -vn -ac 2 -ar 44100 orders/PS-SRTW7Q/audio/source.wav
python3 tools/loop_audio.py orders/PS-SRTW7Q/audio/source.wav orders/PS-SRTW7Q/audio/music.wav --jump-from 19.21 --lag 11.8403
node tools/render_static.js orders/PS-SRTW7Q --mode draft   # or --mode final once approved
node tools/render_video.js orders/PS-SRTW7Q --mode draft
```

Draft files: `output/draft/DRAFT_<ORDER>_Video.mp4`, `output/draft/DRAFT_<ORDER>_Card Invitation.png` (watermarked).
Final files: `output/final/<ORDER>_Video_FINAL.mp4`, `output/final/<ORDER>_Card Invitation_FINAL.png` (clean).

To rebuild the W04 plates: `python3 templates/W04/clean_static.py`, `python3 templates/W04/extract_bg.py`, `python3 templates/W04/extract_all.py`.
