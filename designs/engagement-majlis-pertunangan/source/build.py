"""Builds front.html and back.html (A4, 1240 x 1754 CSS px; rendered at 2x = 2480 x 3508)."""
import os
import sys
import orn

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "fonts")

D = {
    # front
    "short_1": "HANA", "short_2": "AIMAN",
    # monogram: Jawi initials, top letter then bottom letter (Hana = هنا, Aiman = أيمن)
    "mono_top": "ه", "mono_bottom": "أ",
    "title_1": "MAJLIS", "title_2": "PERTUNANGAN",
    "day": "SABTU", "date": "16", "month": "JANUARI", "year": "2027",
    # back
    "jawi": "مجليس ڤرتوناڠن",
    "intro": ["Syukur ke hadrat-Nya kerana dengan", "limpah keredhaan &amp; keizinan-Nya, kami"],
    "father": "ZULKIFLI BIN AHMAD", "mother": "NORAINI BINTI HASSAN",
    "invite": ["Dengan segala hormatnya menjemput", "Dato’ / Datin / Tuan / Puan / Encik / Cik"],
    "to": "sekeluarga ke majlis pertunangan puteri kami",
    "bride": "NUR HANA INSYIRAH BINTI ZULKIFLI",
    "with": "dengan pasangannya",
    "groom": "MUHAMMAD AIMAN BIN KAMARUL ARIFFIN",
    "hijri": "8 Syaaban 1448H",
    "venue": "DEWAN SERI KENANGA",
    "address": ["Lot 12, Jalan Kenanga 3, Taman Seri Kenanga,", "43000 Kajang, Selangor Darul Ehsan"],
    "aturcara": [("11.00 PG", "Ketibaan rombongan pihak lelaki"),
                 ("11.30 PG", "Majlis merisik &amp; sarung cincin"),
                 ("12.30 TGH", "Jamuan makan"),
                 ("04.00 PTG", "Majlis bersurai")],
    "qr_line": "SCAN QR CODE UNTUK LOKASI MAJLIS",
    "contacts": [("ZULKIFLI", "012-345 6789"), ("NORAINI", "019-876 5432")],
}

# Ink colours are given for multiply over the paper (paper ~ #f3f2ee).
# Colour sets: pick one with the THEME environment variable (THEME=brown or THEME=maroon).
THEMES = {
    "taupe":  dict(ORN="#bfb4a0", MONO=("#aaa58f", "#a29d88", "#99947d"), TITLE="#928c72", DATE="#7d765b",
                   INK="#2b2722", HEAD="#1d1a17", BOX="#d6d0c3", BOXLINE="#9a9283", RULE="#b9b1a5"),
    "brown":  dict(ORN="#c19a74", MONO=("#9a6b47", "#87593a", "#74492e"), TITLE="#7f5232", DATE="#6a4126",
                   INK="#3a2416", HEAD="#2e1b10", BOX="#e6d3bd", BOXLINE="#a98564", RULE="#c9ab8b"),
    "maroon": dict(ORN="#a2545c", MONO=("#8e3440", "#7a2733", "#661d29"), TITLE="#73202c", DATE="#5e1823",
                   INK="#3a1117", HEAD="#2e0b10", BOX="#e8cfcf", BOXLINE="#9a5a61", RULE="#c2898f"),
}
THEME = os.environ.get("THEME", "brown")
_c = THEMES[THEME]
ORN, MONO, TITLE, DATE = _c["ORN"], _c["MONO"], _c["TITLE"], _c["DATE"]
INK, HEAD, BOX, BOXLINE, RULE = _c["INK"], _c["HEAD"], _c["BOX"], _c["BOXLINE"], _c["RULE"]
# monogram letter placement relative to its centre: (top x, y, size, bottom x, y, size)
MONO_POS = (-22, -205, 230, 10, 280, 360)

def fontface():
    faces = [("CinzelDeco", "CinzelDeco-400.ttf", 400), ("CinzelDeco", "CinzelDeco-700.ttf", 700),
             ("Cinzel", "Cinzel-400.ttf", 400), ("Cinzel", "Cinzel-600.ttf", 600),
             ("Cinzel", "Cinzel-700.ttf", 700), ("Amiri", "Amiri-700.ttf", 700),
             ("Nastaliq", "NotoNastaliqUrdu-700.ttf", 700),
             ("Tinos", "Tinos-400.ttf", 400), ("Tinos", "Tinos-700.ttf", 700)]
    css = "".join(f"@font-face{{font-family:{n};src:url('file://{FONTS}/{f}');font-weight:{w}}}"
                  for n, f, w in faces)
    css += f"@font-face{{font-family:Tinos;src:url('file://{FONTS}/Tinos-400i.ttf');font-style:italic}}"
    return css

BASE_CSS = """
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1240px;height:1754px;overflow:hidden;background:#f3f2ee}
.paper{position:absolute;inset:0;width:1240px;height:1754px}
.ink{position:absolute;inset:0;mix-blend-mode:multiply}
.ink svg{position:absolute;left:0;top:0}
.lay{position:absolute;left:0;top:0}
.t{position:absolute;white-space:nowrap;text-align:center;line-height:1}
"""

def page(body, extra_css=""):
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{fontface()}{BASE_CSS}{extra_css}</style></head>
<body><img class="paper" src="file://{HERE}/paper.jpg"><div class="ink">{body}</div>
<script>
// shrink any .fit element until it fits its data-w width
document.fonts.ready.then(()=>{{document.querySelectorAll('.fit').forEach(e=>{{
  const w=+e.dataset.w; let s=parseFloat(getComputedStyle(e).fontSize);
  while(e.getBoundingClientRect().width>w && s>8){{s-=1;e.style.fontSize=s+'px'}}
  const cx=+e.dataset.cx; if(!isNaN(cx)) e.style.left=(cx-e.getBoundingClientRect().width/2)+'px';
}});document.body.dataset.ready=1;}});
</script></body></html>"""

def ctext(cx, y, text, css, w=None, cls="t", id=""):
    """Centred text at x=cx, top=y. With w, the element shrinks to fit."""
    i = f' id="{id}"' if id else ""
    if w:
        return (f'<div{i} class="{cls} fit" data-w="{w}" data-cx="{cx}" style="left:{cx}px;top:{y}px;{css}">'
                f'{text}</div>')
    return (f'<div{i} class="{cls}" style="left:{cx - 600}px;width:1200px;top:{y}px;{css}">{text}</div>')

def layer_h(svg, H):
    """Stretch a full-page layer's canvas to height H (content keeps its coordinates)."""
    return svg.replace('height="1754" viewBox="0 0 1240 1754"', f'height="{H}" viewBox="0 0 1240 {H}"', 1)

def shifted(oy, inner):
    return f'<div class="a4" style="position:absolute;left:0;top:{oy}px;width:1240px;height:1754px">{inner}</div>'

def layer(id, inner, fill=None):
    """One full-page SVG layer, so the video can animate it on its own."""
    f = f' fill="{fill}"' if fill else ""
    return (f'<svg id="{id}" class="lay" width="1240" height="1754" viewBox="0 0 1240 1754">'
            f'<g{f}>{inner}</g></svg>')


# ------------------------------------------------------------------ FRONT
def front(p="f_"):
    return page(front_body(p))

def front_body(p="f_", H=1754, oy=0):
    """H: canvas height; oy: vertical offset of the A4 content (taller canvases, e.g. TikTok)."""
    tile = orn.damask_tile()
    L = []
    g = []
    for k in range(-1, H // 290 + 2):
        cy = 150 + 290 * k
        g.append(f'<g transform="translate(195,{cy})">{tile}</g>')
        g.append(f'<path d="{orn.lozenge(195, cy + 145, 36, 12)}"/>')
        # four-petal star between tiles at the panel's right edge
        star = "".join(f'<path transform="rotate({a})" d="{orn.leaf((4, 0), (24, 0), 7, 0, 0.5)}"/>'
                       for a in (0, 90, 180, 270))
        g.append(f'<g transform="translate(372,{cy + 145}) rotate(45)">{star}</g>')
        g.append(f'<g transform="translate(18,{cy + 145}) rotate(45)">{star}</g>')
    L.append(layer(p + "damask", "".join(g), ORN))
    g = []
    # rules + dotted line + lace strip
    g.append(f'<rect x="418" y="0" width="4.6" height="{H}"/>')
    g.append("".join(f'<circle cx="432" cy="{y}" r="2.4"/>' for y in range(4, H, 11)))
    g.append(f'<rect x="441.5" y="0" width="2.6" height="{H}"/>')
    L.append(layer(p + "rules", "".join(g), ORN))
    g = []
    lace = orn.lace_unit()
    g.append("".join(f'<path transform="translate(449,{y}) scale(1.2)" d="{lace}"/>'
                     for y in range(-40, H, 86)))
    L.append(layer(p + "lace", "".join(g), ORN))
    full = [layer_h(x, H) for x in L]
    L = []
    # dividers
    half = orn.divider_half()
    for i, y in enumerate((1306, 1566)):
        L.append(layer(f"{p}div{i + 1}", f'<g transform="translate(870,{y})">{orn.mirror2(half)}</g>', ORN))
    # date block rules
    L.append(layer(p + "drules", '<rect x="789" y="1350" width="2.6" height="148"/>'
                   '<rect x="1012" y="1350" width="2.6" height="148"/>', ORN))
    L.append(layer(p + "mono", f'<defs><linearGradient id="{p}mg" x1="0" y1="0" x2="1" y2="1">'
               f'<stop offset="0" stop-color="{MONO[0]}"/><stop offset="0.5" stop-color="{MONO[1]}"/>'
               f'<stop offset="1" stop-color="{MONO[2]}"/></linearGradient></defs>'
               f'<g transform="translate(872,835)" fill="url(#{p}mg)" font-family="Nastaliq" '
               f'font-weight="700" text-anchor="middle">'
               f'<text x="{MONO_POS[0]}" y="{MONO_POS[1]}" font-size="{MONO_POS[2]}">{D["mono_top"]}</text>'
               f'<text x="{MONO_POS[3]}" y="{MONO_POS[4]}" font-size="{MONO_POS[5]}">{D["mono_bottom"]}</text>'
               f'</g>'))
    svg_orn = "".join(L)
    return "".join(full) + shifted(oy, svg_orn + "".join(front_text(p)))

def front_text(p):
    t = []
    title_css = f"font-family:CinzelDeco;font-weight:700;font-size:92px;color:{TITLE};letter-spacing:1px"
    t.append(ctext(872, 205, D["title_1"], title_css, w=640, id=p + "title1"))
    t.append(ctext(872, 315, D["title_2"], title_css, w=640, id=p + "title2"))
    names = f'{D["short_1"]} &amp; {D["short_2"]}'
    t.append(ctext(870, 1180, names,
                   f"font-family:CinzelDeco;font-weight:400;font-size:58px;letter-spacing:7px;color:{DATE}",
                   w=640, id=p + "names"))
    dcss = f"font-family:Cinzel;font-weight:700;color:{DATE}"
    t.append(ctext(686, 1404, D["day"], dcss + ";font-size:40px", w=190, id=p + "day"))
    t.append(ctext(901, 1354, D["month"], dcss + ";font-size:27px;letter-spacing:1px", w=200, id=p + "month"))
    t.append(ctext(901, 1388, D["date"], dcss + ";font-size:104px", w=200, id=p + "date"))
    t.append(ctext(1106, 1402, D["year"], dcss + ";font-size:44px", w=170, id=p + "year"))
    return t


# ------------------------------------------------------------------ BACK
def qr_frame(cx, cy, s):
    """'SCAN ME' bracket frame (empty slot for the venue QR code)."""
    h = s / 2
    L = 34
    p = []
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        x, y = cx + sx * h, cy + sy * h
        p.append(f'<path d="M{x},{y - sy * L} L{x},{y} L{x - sx * L},{y}" fill="none" stroke="{INK}" '
                 f'stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>')
    lab = 'font-family:Tinos;font-weight:700;font-size:13px;letter-spacing:4px'
    txt = []
    for ang, x, y in ((0, cx, cy - h), (90, cx + h, cy), (180, cx, cy + h), (270, cx - h, cy)):
        txt.append(f'<text x="0" y="0" transform="translate({x},{y}) rotate({ang})" text-anchor="middle" '
                   f'dominant-baseline="central" style="{lab}" fill="{INK}">SCAN ME</text>')
    return "".join(p) + "".join(txt)

def back(p="b_"):
    return page(back_body(p))

def back_body(p="b_", H=1754, oy=0):
    c, cd = orn.corner()
    cg = f'<path d="{c}"/><path transform="matrix(0,1,1,0,0,0)" d="{c}"/><path d="{cd}"/>'
    L = []
    for i, tf in enumerate(("translate(34,34)", "translate(1206,34) scale(-1,1)",
                            f"translate(34,{H - 34}) scale(1,-1)", f"translate(1206,{H - 34}) scale(-1,-1)")):
        L.append(layer_h(layer(f"{p}c{i}", f'<g transform="{tf} scale(0.94)">{cg}</g>', ORN), H))
    full = L
    L = []
    L.append(layer(p + "rule", f'<rect x="255" y="648" width="760" height="2" fill="{RULE}"/>'))
    L.append(layer(p + "box", f'<rect x="108" y="968" width="1024" height="300" rx="44" fill="{BOX}"/>'
                   f'<rect x="508" y="992" width="2" height="252" fill="{BOXLINE}"/>'
                   f'<rect x="508" y="1104" width="520" height="2" fill="{BOXLINE}"/>'))
    L.append(layer(p + "qr", qr_frame(620, 1424, 168)))
    svg = "".join(L)
    body = f"font-family:Tinos;color:{INK};font-size:30px;letter-spacing:1.6px"
    bold = f"font-family:Tinos;font-weight:700;color:{INK};font-size:36px;letter-spacing:0.5px"
    cin = f"font-family:Cinzel;font-weight:700;color:{INK};font-size:40px;letter-spacing:1px"
    t = []
    t.append(ctext(620, 70, D["jawi"], f"font-family:Amiri;font-weight:700;font-size:76px;color:{HEAD};"
                   f"line-height:1.4", w=560))
    t.append(ctext(620, 198, D["intro"][0], body))
    t.append(ctext(620, 246, D["intro"][1], body))
    t.append(ctext(620, 318, D["father"], bold, w=760))
    t.append(ctext(620, 374, "&amp;", bold))
    t.append(ctext(620, 428, D["mother"], bold, w=760))
    t.append(ctext(620, 506, D["invite"][0], body + ";font-size:31px"))
    t.append(ctext(620, 552, D["invite"][1], body + ";font-size:31px"))
    t.append(ctext(620, 672, D["to"], body + ";font-size:29px"))
    t.append(ctext(620, 752, D["bride"], cin, w=900))
    t.append(ctext(620, 826, D["with"], body + ";font-style:italic;font-size:26px;letter-spacing:2.5px"))
    t.append(ctext(620, 884, D["groom"], cin, w=900))
    # box, left column
    tb = f"font-family:Tinos;font-weight:700;color:{INK}"
    t.append(ctext(310, 994, D["day"], tb + ";font-size:40px;letter-spacing:3px"))
    t.append(ctext(310, 1042, D["date"], tb + ";font-size:100px"))
    t.append(ctext(310, 1150, f'{D["month"]} {D["year"]}', tb + ";font-size:37px;letter-spacing:2px", w=360))
    t.append(ctext(310, 1204, D["hijri"], f"font-family:Tinos;font-style:italic;color:{INK};font-size:29px;"
                   "letter-spacing:2px"))
    # box, right column
    rc = f'position:absolute;left:536px;color:{INK};font-family:Tinos;white-space:nowrap;line-height:1'
    t.append(f'<div style="{rc};top:992px;font-weight:700;font-size:22px;letter-spacing:2px">{D["venue"]}</div>')
    for i, line in enumerate(D["address"]):
        t.append(f'<div style="{rc};top:{1028 + i * 32}px;font-size:21px;letter-spacing:1px">{line}</div>')
    t.append(f'<div style="{rc};top:1120px;font-weight:700;font-size:22px;letter-spacing:2px">ATURCARA MAJLIS</div>')
    for i, (tm, what) in enumerate(D["aturcara"]):
        t.append(f'<div style="{rc};top:{1154 + i * 28}px;font-size:20px;letter-spacing:0.8px">'
                 f'<span style="display:inline-block;width:118px">{tm}</span>{what}</div>')
    t.append(ctext(620, 1292, D["qr_line"], body + ";font-size:28px;letter-spacing:2.4px"))
    t.append(ctext(620, 1530, "UNTUK DIHUBUNGI", tb + ";font-size:26px;letter-spacing:2.5px"))
    for i, (n, ph) in enumerate(D["contacts"]):
        t.append(ctext(620, 1574 + i * 40, f"{n} : {ph}", f"font-family:Tinos;color:{INK};font-size:25px;"
                       "letter-spacing:0.6px"))
    t = [x.replace("<div", f'<div id="{p}t{i}"', 1) for i, x in enumerate(t)]
    return "".join(full) + shifted(oy, svg + "".join(t))


if __name__ == "__main__":
    open(os.path.join(HERE, "front.html"), "w").write(front())
    open(os.path.join(HERE, "back.html"), "w").write(back())
