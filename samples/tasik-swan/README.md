# Tasik Swan: sample invitation (static + video)

A swan-lake ("tasik") wedding invitation drawn in the whimsical watercolour-and-ink storybook style.
All artwork here is original and drawn in code. Nothing is traced or copied from the reference.

| File | What |
|---|---|
| `out/tasik-swan-invitation.png` / `.jpg` | Static card, 1080 × 1920 (9:16, same as the site's cards) |
| `out/tasik-swan-invitation.mp4` | 28 s animated invitation with music, 1080 × 1920, 30 fps |
| `out/tasik-swan-invitation-720p.mp4` | The same video at 720 × 1280, the size used for `preview.mp4` on the site |

---

## 1. The style: what makes it look this way

The look comes from a few rules you can repeat.

**1. It is a theatre stage.** The art is a **frame**, not a background. Drapes come down both sides and a chandelier
hangs at the top. Flowers fill the two bottom corners. The text sits in the open "window" of sky in the
middle. Nothing important goes behind the text.

**2. There are three depth planes.**
- *Far*: a soft sky with clouds, and misty pine trees fading into the lake. This plane is low contrast, pale, and has no ink lines.
- *Middle*: the stage set (drapes, chandelier, swans).
- *Near*: the flowers in the corners. These have the strongest colours and the darkest ink.

The far plane is washed out so the near plane pops.

**3. Watercolour fill and ink line are separate passes.** Every object gets a flat, slightly blotchy wash of colour.
On top of that goes a loose dark-brown ink outline (not black: `#3d2c2c`). The line and the fill don't line up
exactly, which is what makes it look hand-made. Fold and feather lines are *broken*, not continuous.

**4. The watercolour shows its texture.** You can see four things:
- wobbly edges
- pigment granulation (speckle)
- uneven density (blotches)
- a slightly **darker rim** where the paint dried

Finish with cold-press paper grain over everything.

**5. Use a limited palette with one strong accent.**

| Role | Colour |
|---|---|
| Ivory drape | `#f3ead9` |
| Dusty rose drape | `#d59aa2` |
| Powder-blue sky and lake | `#9fb7d8` → `#eef0ef` |
| Sage leaves | `#9aae86` |
| Blush lilies | `#f2c6cf` |
| **Accent:** wine/burgundy (roses, bows, names) | `#7a2134` |
| Gold (chandelier, ampersand, small rules) | `#c49a54` |

The accent colour is repeated three times (bows, roses, names) so the eye travels around the card.

**6. The words sit on frosted glass.** Behind the text is an arched panel of "frosted glass":
- The painting behind it is blurred (Gaussian, 22 px) and washed with ivory (about 60 %).
- Its edge is feathered (about 26 px), so the panel melts into the art without a hard box.
- A thin double gold hairline traces the arch.

The scene stays visible, but every word now sits on a calm, light surface. When text gets hard
to read on a busy illustration, this is the fix: don't shrink the art, put a soft panel behind the words.

**7. Typography is romantic but quiet.**
- Names: one flourished script, *Pinyon Script*, in the accent colour.
- Everything else: a soft italic serif (*Cormorant Garamond*, medium weight) in deep olive and mauve.
- Size floor for phone viewing at 1080 px wide: body lines at least 34 px, names 160 px or more.
- Small letterspaced caps for labels (WALIMATULURUS, TEMPAT).
- Arabic in *Amiri*, in gold.

**8. The motif tells the story.** For "Tasik Swan": two swans whose necks make a heart, water lilies (teratai) on
the lake, and pines reflected in the water. To make a new theme, change the motif and keep the stage.

## 2. The motion: how the video is paced

It follows the same structure as the site's existing previews:

| Time | Page | Motion |
|---|---|---|
| 0–4 s | Opening | Fade in from ivory, curtains gather open, camera dollies back, chandelier swings, swans glide in, the frosted panel fades up |
| 2.4–9 s | Bismillah · Walimatulurus · names | Text appears with a soft top-to-bottom "ink" wipe |
| 9.4–16 s | Invitation (parents, couple) | Petals drift, the crystals twinkle |
| 16–22.5 s | Simpan Tarikh · Atur Cara · Tempat | Swans bob, ripples spread on the water |
| 22.6–28 s | Closing doa + names | Holds on the final frame (a good thumbnail) |

Keep the motion **small and continuous**: a sway of 0.6–1°, a bob of 4 px, slow cloud drift. A whimsical
card should feel like breathing, not bouncing.

## 3. How it's built (so you can make more)

```
scene.html / scene.js   the illustration: SVG drawn by code + the text pages (HTML/CSS)
render_layers.js        Playwright: renders the card and each element as a transparent PNG layer
music.py                synthesises an original music-box waltz (D major, 3/4)
compose.py              animates the layers frame by frame and encodes the MP4 with ffmpeg
fonts/                  Pinyon Script, Cormorant Garamond, Amiri, Great Vibes (all SIL Open Font License)
```

The watercolour look comes from three SVG filters in `scene.html`:
- `#wc`: displaced edges, granulation, blotchy density and a darkened drying rim
- `#ink`: wobbly hand-drawn line
- `#paper`: embossed cold-press grain

`washS()` puts an opaque paper-coloured base under a wash, so foreground objects stay solid.
The frosted text panel is made in `compose.py` (`frosted_panel()`): it blurs whatever is already
drawn behind it, so the card and every video frame use the same panel.

Rebuild everything:

```bash
node render_layers.js                                # build/*.png (card + layers + text pages)
python3 music.py build/music.wav 28
python3 compose.py build out/tasik-swan-invitation.mp4
python3 compose.py build out/tasik-swan-invitation.png --card   # static card
python3 compose.py build preview.png --preview 12    # single frame at 12 s, for checking
```

To customise:
- **Names, date, venue:** edit the text pages (`#T-card`, `#T-p1` … `#T-p4`) in `scene.html`.
- **Colourway:** edit `PAL` in `scene.js`. For example, a sage-and-ivory version: set `rose` to sage and `wine` to deep green.
- **Timing:** edit `TEXT_TIMES` in `compose.py`.
