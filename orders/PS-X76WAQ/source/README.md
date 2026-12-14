# PS-X76WAQ — E03 Engagement Crimson Satin Rose · Navy Satin & Cream

Combo package (video + static image) for *Jemputan ke majlis tahlil, kesyukuran dan doa selamat* — Ahad, 3 Jan 2027.

Render (Python 3 + Pillow w/ raqm, numpy, opencv-python-headless, scipy, ffmpeg):

    python3 card.py  draft "../draft/DRAFT_PS-X76WAQ_Card Invitation.png"
    python3 video.py draft  ../draft/DRAFT_PS-X76WAQ_Video.mp4
    python3 card.py  final "../final/PS-X76WAQ_Card Invitation_FINAL.png"
    python3 video.py final  ../final/PS-X76WAQ_Video_FINAL.mp4

`draft` adds the small "PREVIEW • paperlessstudio.co" watermark; `final` is identical without it.
`work/base_clean.png` is the website's Navy Satin & Cream card with the sample text removed (see prep.py).
Fonts: Great Vibes, Cinzel, Cormorant Garamond (SIL OFL). Music: Liyakun yawmuka (The way of tears), first 60 s.
