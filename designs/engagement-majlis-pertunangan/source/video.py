"""Builds video.html: the front and back artwork as layers plus a time-driven animation (window.render(t))."""
import os
import random
import build

HERE = build.HERE
import sys
MODE = sys.argv[1] if len(sys.argv) > 1 else "a4"
W = 1080
S = W / 1240                      # artwork -> frame scale
if MODE == "tiktok":
    H = 1920                      # 9:16
    CH = round(H / S)             # canvas height in artwork px
    OY = 180                      # A4 content sits a little above centre (clear of TikTok's caption area)
    DURATION = 55.5               # matches the music, which ends at ~55.2 s
    PAPER = "paper_tall.jpg"
    # piecewise map: [new_start, new_end, old_start, old_end] (old = the 36 s A4 timeline)
    REMAP = [[0, 9.3, 0, 9.3], [9.3, 14.7, 9.3, 12.3], [14.7, 16.0, 12.3, 13.6],
             [16.0, 31.5, 13.6, 27.1], [31.5, 43.5, 27.1, 30.0], [43.5, 44.7, 30.0, 31.2],
             [44.7, 54.0, 31.2, 34.6], [54.0, 55.5, 34.6, 36.0]]
    CAM = [16.0, 44.7, 55.5]      # real-time ends of front / back / closing (slow push-in)
else:
    H = 1528                      # A4 ratio
    CH, OY, DURATION, PAPER = 1754, 0, 36.0, "paper.jpg"
    REMAP = [[0, 36, 0, 36]]
    CAM = [13.6, 31.2, 36.0]

def sparkles(n=26, seed=11):
    rnd = random.Random(seed)
    out = []
    for i in range(n):
        size = rnd.choice([10, 14, 18, 24, 30, 38])
        out.append(dict(x=rnd.uniform(0, 1240), y=rnd.uniform(0, CH), s=size,
                        vy=rnd.uniform(6, 18), vx=rnd.uniform(-5, 5),
                        ph=rnd.uniform(0, 6.28), sp=rnd.uniform(0.6, 1.4), a=rnd.uniform(0.45, 0.95)))
    return out

CSS = f"""
html,body{{width:{W}px;height:{H}px;overflow:hidden;background:#f3f2ee}}
.paper{{height:{CH}px!important}}
#stage{{position:absolute;left:0;top:0;width:1240px;height:{CH}px;transform-origin:0 0;
        transform:scale({S})}}
#cam{{position:absolute;inset:0;transform-origin:50% 50%}}
.sheet{{position:absolute;inset:0;mix-blend-mode:multiply}}
.sheet>*{{will-change:opacity,transform}}
#glow{{position:absolute;inset:0;mix-blend-mode:screen;pointer-events:none}}
.orb{{position:absolute;border-radius:50%;
      background:radial-gradient(circle,rgba(255,251,238,1) 0%,rgba(255,248,228,.75) 35%,rgba(255,246,222,0) 70%)}}
#veil{{position:absolute;inset:0;background:#fbfaf6}}
"""

JS = r"""
const $ = id => document.getElementById(id);
const clamp = x => Math.max(0, Math.min(1, x));
const eo = x => 1 - Math.pow(1 - x, 3);                 // ease-out cubic
const eio = x => x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3)/2;
const k = (t, a, b, f = eo) => f(clamp((t - a) / (b - a)));
const ALL = [...document.querySelectorAll('.sheet [id^="f_"]:not(linearGradient), .sheet [id^="b_"]')];
function hideAll(){ ALL.forEach(e => { e.style.opacity = 0; }); }

// fade + rise + un-blur
function rise(id, p, dy = 18, blur = 6){
  const e = $(id); if(!e) return;
  e.style.opacity = p;
  e.style.transform = `translateY(${(1 - p) * dy}px)`;
  e.style.filter = p < 1 ? `blur(${(1 - p) * blur}px)` : 'none';
}
// soft wipe, top -> bottom (y0..y1 in artwork px)
function wipe(id, p, y0 = 0, y1 = CH, soft = 160){
  const e = $(id); if(!e) return;
  const y = y0 + (y1 - y0 + soft) * p;
  const m = `linear-gradient(to bottom, #000 ${y - soft}px, transparent ${y}px)`;
  e.style.opacity = p > 0 ? 1 : 0;
  e.style.webkitMaskImage = m; e.style.maskImage = m;
  if (p >= 1) { e.style.webkitMaskImage = 'none'; e.style.maskImage = 'none'; }
}
// grow horizontally from a centre point
function growX(id, p, cx, cy){
  const e = $(id); if(!e) return;
  e.style.opacity = Math.min(1, p * 1.6);
  e.style.transformOrigin = `${cx}px ${cy}px`;
  e.style.transform = `scaleX(${0.05 + 0.95 * p})`;
}
function pop(id, p, ox, oy, from = .7){
  const e = $(id); if(!e) return;
  e.style.opacity = p;
  e.style.transformOrigin = `${ox}px ${oy}px`;
  e.style.transform = `scale(${from + (1 - from) * p})`;
}
function setSheet(id, op, blur = 0){
  const e = $(id); e.style.opacity = op; e.style.filter = blur > 0.05 ? `blur(${blur}px)` : 'none';
}

function front(t, full){
  if (full) { ALL.filter(e => e.id.startsWith('f_')).forEach(e => {
      e.style.opacity = 1; e.style.transform = 'none'; e.style.filter = 'none';
      e.style.webkitMaskImage = 'none'; e.style.maskImage = 'none'; }); return; }
  wipe('f_damask', k(t, .3, 3.2, eio));
  wipe('f_rules', k(t, .5, 2.6, eio), 0, CH, 90);
  wipe('f_lace', k(t, .8, 3.3, eio), 0, CH, 120);
  rise('f_title1', k(t, 2.2, 3.6));
  rise('f_title2', k(t, 2.7, 4.1));
  wipe('f_mono', k(t, 3.8, 6.2, eio), 480, 1110, 70);
  const pn = k(t, 5.9, 7.6);
  rise('f_names', pn, 10, 4);
  if ($('f_names')) $('f_names').style.letterSpacing = `${7 + (1 - pn) * 16}px`;
  growX('f_div1', k(t, 7.1, 8.3), 870, 1306);
  growX('f_div2', k(t, 7.3, 8.5), 870, 1566);
  rise('f_drules', k(t, 7.7, 8.6), 0, 0);
  rise('f_day', k(t, 7.9, 8.9), 0, 5);
  if ($('f_day')) $('f_day').style.transform = `translateX(${(1 - k(t, 7.9, 8.9)) * -24}px)`;
  rise('f_month', k(t, 8.1, 9.0), -12);
  pop('f_date', k(t, 8.2, 9.3), 901, 1440, .82);
  rise('f_year', k(t, 8.3, 9.3), 0, 5);
  if ($('f_year')) $('f_year').style.transform = `translateX(${(1 - k(t, 8.3, 9.3)) * 24}px)`;
}

function back(t){
  const T = t - 13.6;                     // local time
  const corners = [[34,34],[1206,34],[34,CH-34],[1206,CH-34]];
  corners.forEach(([x, y], i) => pop('b_c' + i, k(T, .2 + i * .18, 1.9 + i * .18), x, y, .55));
  rise('b_t0', k(T, 1.4, 2.6), 14, 8);                          // jawi header
  rise('b_t1', k(T, 2.3, 3.2)); rise('b_t2', k(T, 2.55, 3.45));
  rise('b_t3', k(T, 3.3, 4.2)); rise('b_t4', k(T, 3.55, 4.4)); rise('b_t5', k(T, 3.8, 4.7));
  rise('b_t6', k(T, 4.6, 5.5)); rise('b_t7', k(T, 4.85, 5.75));
  growX('b_rule', k(T, 5.6, 6.5), 635, 649);
  rise('b_t8', k(T, 6.0, 6.9));
  rise('b_t9', k(T, 6.7, 7.8), 14, 8);
  rise('b_t10', k(T, 7.3, 8.1));
  rise('b_t11', k(T, 7.7, 8.8), 14, 8);
  pop('b_box', k(T, 8.8, 9.9), 620, 1118, .94);
  [12, 13, 14, 15].forEach((n, i) => rise('b_t' + n, k(T, 9.4 + i * .2, 10.3 + i * .2), 10));
  for (let n = 16; n <= 23; n++) rise('b_t' + n, k(T, 9.8 + (n - 16) * .16, 10.6 + (n - 16) * .16), 8);
  rise('b_t24', k(T, 11.3, 12.1));
  pop('b_qr', k(T, 11.7, 12.6), 620, 1424, .8);
  rise('b_t25', k(T, 12.2, 13.0)); rise('b_t26', k(T, 12.45, 13.25)); rise('b_t27', k(T, 12.7, 13.5));
}

function glow(t){
  ORBS.forEach((o, i) => {
    const e = $('orb' + i);
    let y = (o.y - o.vy * t * 2) % (CH + 150); if (y < -100) y += CH + 150;
    const x = o.x + o.vx * t + Math.sin(t * .4 + o.ph) * 18;
    const tw = .55 + .45 * Math.sin(t * o.sp * 1.6 + o.ph);
    e.style.transform = `translate(${x}px, ${y}px)`;
    // dim the light over the text-heavy back so it never hides the details
    const tt = remap(t);
    const dim = 1 - .7 * k(tt, 14.5, 16, eio) + .7 * k(tt, 30.2, 31.4, eio);
    e.style.opacity = o.a * tw * dim;
  });
}

function remap(tr){
  for (const [a, b, c, d] of REMAP) if (tr <= b) return c + (d - c) * Math.max(0, (tr - a) / (b - a));
  return REMAP[REMAP.length - 1][3];
}
window.render = function(tr){
  const t = remap(tr);
  hideAll();
  // camera: slow push-in on each sheet (real time)
  let z;
  if (tr < CAM[0]) z = 1 + .035 * k(tr, 0, CAM[0], x => x);
  else if (tr < CAM[1]) z = 1 + .025 * k(tr, CAM[0], CAM[1], x => x);
  else z = 1.0 + .03 * k(tr, CAM[1], CAM[2], x => x);
  $('cam').style.transform = `scale(${z})`;

  // sheets
  if (t < 13.6) {
    front(t, false);
    const out = k(t, 12.3, 13.6, eio);
    setSheet('front', 1 - out, out * 6); setSheet('back', 0);
  } else if (t < 31.2) {
    setSheet('front', 0);
    const out = k(t, 30.0, 31.2, eio);
    setSheet('back', 1 - out, out * 6);
    ALL.filter(e => e.id.startsWith('b_')).forEach(e => e.style.opacity = 0);
    back(t);
  } else {
    setSheet('back', 0);
    front(0, true);
    const p = k(t, 31.0, 32.4, eio);
    setSheet('front', p, (1 - p) * 6);
  }
  ALL.filter(e => e.id.startsWith('b_') && t < 13.6).forEach(e => e.style.opacity = 0);
  glow(tr);
  // opening veil and closing fade
  $('veil').style.opacity = 1 - k(t, 0, 1.2, eio) + k(t, 34.6, 36, eio);
};
"""

def html():
    orbs = sparkles()
    orb_divs = "".join(f'<div class="orb" id="orb{i}" style="width:{o["s"]}px;height:{o["s"]}px;'
                       f'margin:{-o["s"] / 2}px 0 0 {-o["s"] / 2}px"></div>' for i, o in enumerate(orbs))
    import json
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>{build.fontface()}{build.BASE_CSS}{CSS}</style>
</head><body><div id="stage"><div id="cam">
<img class="paper" src="file://{HERE}/{PAPER}">
<div class="sheet" id="front">{build.front_body('f_', CH, OY)}</div>
<div class="sheet" id="back">{build.back_body('b_', CH, OY)}</div>
<div id="glow">{orb_divs}</div>
</div><div id="veil"></div></div>
<script>
const ORBS = {json.dumps(orbs)};
const CH = {CH}, REMAP = {json.dumps(REMAP)}, CAM = {json.dumps(CAM)};
{JS}
document.fonts.ready.then(()=>{{document.querySelectorAll('.fit').forEach(e=>{{
  const w=+e.dataset.w; let s=parseFloat(getComputedStyle(e).fontSize);
  while(e.getBoundingClientRect().width/{S}>w && s>8){{s-=1;e.style.fontSize=s+'px'}}
  const cx=+e.dataset.cx; if(!isNaN(cx)) e.style.left=(cx-e.getBoundingClientRect().width/{S}/2)+'px';
}});document.body.dataset.ready=1;}});
</script></body></html>"""

if __name__ == "__main__":
    name = "video_tiktok.html" if MODE == "tiktok" else "video.html"
    open(os.path.join(HERE, name), "w").write(html())
