import base64, io, os
from PIL import Image
S = 'output/storyboard'
def img(t, w=300):
    p = f'{S}/t{t:06.2f}.png'
    im = Image.open(p).convert('RGB'); im = im.resize((w * 2, int(w * 2 * 1920 / 1080)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=80); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
scenes = [
 ('1', 'Intro', '0:00 – 0:06', [3.0, 5.2],
  ['Logo lockup fades in on the brand’s paper background, then the phone rises into frame showing the real homepage.'],
  ['“Your perfect invitation is just a few <em>clicks</em> away.”', '“Here’s how to order with <em>Paperless Studio!</em>”'],
  'Soft rise / whoosh, music fades in'),
 ('2', 'Step 01 — Visit Our Website', '0:07 – 0:14', [9.9],
  ['A blank browser tab. The finger taps the address bar, the keyboard slides up and the camera zooms in.',
   '“card-invitation.paperlessstudioco.workers.dev” is typed out with key highlights, then the finger taps <b>go</b>.',
   'Loading bar, then the real homepage appears (“Thoughtfully designed invitations for life’s special moments.”).'],
  ['STEP 01 · Visit Our <em>Website</em>', 'card-invitation.paperlessstudioco.workers.dev'],
  'Tap, soft key clicks, load chime'),
 ('3', 'Step 02 — Choose Your Design', '0:14 – 0:26', [18.2, 24.6],
  ['Swipe down the homepage to “The collections”. Each category card scrolls by: <b>Wedding (07 designs), Engagement (06), Birthday (02), Baby &amp; Family (03)</b>, with the matching chip highlighted.',
   'Swipe back up and tap <b>Wedding → Browse collection</b>. The real Wedding page opens; swipe past the ALL WEDDING / FLORAL / FAIRY TALE filters.',
   'Tap <b>W01 · Wedding Blush Rose Garden (from RM8)</b>.'],
  ['STEP 02 · Choose Your <em>Design</em>', 'Category chips: Wedding · Engagement · Birthday · Baby &amp; Family'],
  'Swipe swooshes, taps'),
 ('4', 'Step 03 — Choose Your Package', '0:27 – 0:39', [34.7, 37.6],
  ['Zoom in on the W01 preview, then swipe to the title, description and <b>Choose your colour theme</b> (tap <b>Blush &amp; Ivory</b>).',
   'Swipe to <b>Package</b> and zoom in: Static Image RM8 · Video RM12 · <b>Combo · Video + Image <s>RM15</s> RM10 (Promo)</b>. Tap Combo; the summary updates to “Selected: Combo Package … RM10”.',
   'Tap <b>ORDER THIS DESIGN · RM10</b>.'],
  ['STEP 03 · Choose Your <em>Package</em>', 'Preview the design, pick a colour theme &amp; package'],
  'Taps, soft “select” bell'),
 ('5', 'Step 04 — Fill In Your Details', '0:39 – 1:03', [41.2, 51.0, 57.3],
  ['Order form <b>Step 1 of 6 · Your details</b>: type Full name, Contact number (numeric keypad) and Threads username. Tap <b>Continue</b>.',
   '<b>Step 2 · Design</b> (W01, Blush &amp; Ivory) → Continue. <b>Step 3 · Package</b> (Combo already selected) → Continue.',
   '<b>Step 4 · Invitation details</b>: tap <b>Event type → Kahwin / Wedding</b>. Bride’s and Groom’s name fields appear and are typed in; then Event date (20/03/2027 · Saturday), Event time and Venue &amp; full address. Swipe to “When do you need your invitation?”, then tap <b>Review Order</b>.'],
  ['STEP 04 · Fill In Your <em>Details</em>', 'Names · Date · Time · Venue'],
  'Keyboard clicks, taps'),
 ('6', 'Step 05 — Complete Your Payment', '1:03 – 1:18', [66.4, 69.8, 75.6, 77.9],
  ['<b>Step 5 · Review &amp; payment</b>: swipe through the summary, then tick <b>“I have read and agree to the Terms &amp; Conditions.”</b>',
   'Swipe to <b>Payment details · Scan to pay</b>: Amount to pay RM10 and order number for the payment reference. Zoom in on the <b>DuitNow QR</b>. Tap <b>Continue</b>.',
   '<b>Step 6 · Payment receipt</b>: tap “Tap to choose your receipt”, the photo picker opens, then pick the <b>sample receipt</b> (clearly marked SAMPLE). The row shows “sample-receipt.png ✓ Uploaded”.'],
  ['STEP 05 · Complete Your <em>Payment</em>', 'Scan the DuitNow QR · upload your receipt'],
  'Taps, pop, upload ding'),
 ('7', 'Order confirmation', '1:19 – 1:24', [81.6],
  ['Tap <b>SUBMIT ORDER</b>. The real “Thank you for choosing paperlessstudio.co!” page loads, the screen softly blurs, and a check badge draws itself with a small burst of rose, mocha and sage sparkles.'],
  ['“You’re all <em>set!</em>”', '“Once your payment is verified, we’ll start preparing your invitation.”'],
  'Success chime'),
 ('8', 'Step 06 — Track Your Order', '1:24 – 1:36', [87.6, 93.6],
  ['From the success page, tap <b>Track your order</b>. Order number and phone number are already filled in, as the site does. Zoom in on the fields, then tap <b>TRACK ORDER</b>.',
   'The result shows the order number, a <b>PAYMENT VERIFICATION</b> badge and the order summary. Swipe to <b>Progress</b> (Order Received → Payment Verification → Payment Confirmed → In Design → Draft Sent → Completed → Delivered).'],
  ['STEP 06 · Track Your <em>Order</em>', 'Your order number + phone number'],
  'Taps, swipe'),
 ('9', 'Outro', '1:36 – 1:45', [98.2, 104.0],
  ['The phone returns to the homepage and settles lower; the logo lockup appears above it.'],
  ['“Simple. Easy. <em>All in one place.</em>”', '“Your moments, <em>beautifully invited.</em>”', '“Order yours <em>today!</em>”, then the website URL pill and “Threads · @paperlessstudio.co”'],
  'Chime, music fades out'),
]
rows = []
for n, title, time, ts, actions, text, sound in scenes:
    frames = ''.join(f'<figure><img src="{img(t)}"><figcaption>{int(t//60)}:{t%60:04.1f}</figcaption></figure>' for t in ts)
    rows.append(f'''<section class="scene"><div class="meta"><div class="num">{n}</div><div><h2>{title}</h2><div class="time">{time}</div></div></div>
<div class="body"><div class="frames">{frames}</div><div class="notes">
<h3>What happens</h3><ul>{''.join(f'<li>{a}</li>' for a in actions)}</ul>
<h3>On-screen text</h3><ul class="txt">{''.join(f'<li>{x}</li>' for x in text)}</ul>
<h3>Sound</h3><p>{sound}</p></div></div></section>''')
sw = [('Ink', '#33251d'), ('Ink soft', '#6b5a4e'), ('Mocha', '#8a6a56'), ('Rose', '#c4948b'), ('Blush', '#ead2c9'), ('Cream', '#efe6d8'), ('Paper', '#fbf8f3')]
html = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Storyboard — How to Order with Paperless Studio</title>
<style>
body{{margin:0;background:#fbf8f3;color:#33251d;font:16px/1.55 Jost,system-ui,sans-serif}}
.wrap{{max-width:1180px;margin:0 auto;padding:40px 24px 80px}}
.eb{{letter-spacing:.3em;font-size:12px;text-transform:uppercase;color:#8a6a56}}
h1{{font:400 52px/1.05 "Instrument Serif",Georgia,serif;margin:.3em 0 .2em}} h1 em,h2 em{{color:#8a6a56}}
h2{{font:400 30px/1.1 "Instrument Serif",Georgia,serif;margin:0}} h3{{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#8a6a56;margin:18px 0 6px}}
.lead{{max-width:760px;color:#6b5a4e}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;margin:24px 0 40px}}
.card{{background:#fff;border:1px solid #e2d7c8;padding:18px 20px}} .card b{{display:block;margin-bottom:4px}}
.sw{{display:flex;gap:8px;flex-wrap:wrap}} .sw span{{width:58px;font-size:11px;color:#6b5a4e;text-align:center}} .sw i{{display:block;height:44px;border:1px solid #e2d7c8;margin-bottom:4px}}
.scene{{border-top:1px solid #e2d7c8;padding:28px 0}} .meta{{display:flex;gap:16px;align-items:center;margin-bottom:16px}}
.num{{width:44px;height:44px;border-radius:50%;background:#33251d;color:#fbf8f3;display:flex;align-items:center;justify-content:center;font-weight:500}}
.time{{color:#8a6a56;font-size:14px;letter-spacing:.05em}}
.body{{display:flex;gap:28px;flex-wrap:wrap}} .frames{{display:flex;gap:12px;flex-wrap:wrap}} figure{{margin:0}}
figure img{{width:200px;display:block;border:1px solid #e2d7c8;box-shadow:0 8px 24px rgba(51,37,29,.08)}} figcaption{{font-size:12px;color:#a8998a;margin-top:4px}}
.notes{{flex:1;min-width:300px}} .notes ul{{margin:0;padding-left:18px}} .notes li{{margin:4px 0}} .txt li{{font-family:"Instrument Serif",Georgia,serif;font-size:20px;list-style:none;margin-left:-18px}}
.txt em{{color:#8a6a56}} .q{{background:#fff;border:1px solid #33251d;padding:22px 26px;margin-top:40px}} .q li{{margin:8px 0}}
</style></head><body><div class="wrap">
<div class="eb">Storyboard · for approval</div>
<h1>How to Order with <em>Paperless Studio</em></h1>
<p class="lead">A vertical (1080×1920, 30 fps) phone point-of-view tutorial, about 1 min 45 s long. Every screen inside the phone is a real capture of card-invitation.paperlessstudioco.workers.dev, taken at iPhone size, with real text, prices and layout. The fictional customer is “Nur Aisyah Rahman / Muhammad Danial bin Hakim”. Nothing was submitted or paid: all order steps were captured with the server calls blocked inside the browser. The frames below are rendered from the actual video project.</p>
<div class="grid">
<div class="card"><b>Look</b>The brand’s paper background with slowly drifting blush and cream light, a fine grain and a warm, soft-shadowed phone. Calm and premium, no stickers or cartoon effects.</div>
<div class="card"><b>Typography</b>The site’s own fonts: <i>Instrument Serif</i> for headlines with an italic mocha accent word (like the homepage), <i>Jost</i> for step pills and sub-lines. Titles are 104 px on a 1080 px frame, so they read easily on a phone.</div>
<div class="card"><b>Motion</b>A hand taps with a press-in and soft ripple, swipes with flick-scrolling, the keyboard slides up and keys light up as text is typed, and the camera gently zooms in on the detail that matters. Pages load with a quick bar and a fade.</div>
<div class="card"><b>Sound</b>Soft UI ticks, swipes and a success chime on every action, plus an original gentle electric-piano bed at 84 bpm (made for this video, nothing to license). Loudness is −14 LUFS for TikTok and Reels.</div>
</div>
<div class="sw">{''.join(f'<span><i style="background:{c}"></i>{name}<br>{c}</span>' for name, c in sw)}</div>
{''.join(rows)}
<div class="q"><h2>Points to confirm before the final render</h2><ol>
<li><b>DuitNow QR:</b> your real payment QR (and the name shown under it) is visible in Step 05. I recommend lightly blurring the QR code in the video so nobody pays by scanning it from a TikTok, but I can show it as-is.</li>
<li><b>Order number:</b> the demo uses the obviously fictional “PS-SAMPLE”. Real numbers look like “PS-393ZV9”. Keep PS-SAMPLE, or use a realistic-looking fake?</li>
<li><b>Track Order progress list:</b> the status names come from your site’s code, but the list itself is returned by your server. The demo shows Order Received → Payment Verification → Payment Confirmed → In Design → Draft Sent → Completed → Delivered. Is that what customers see?</li>
<li><b>Length:</b> about 1:45. I can tighten it to about 75 s (faster typing, shorter holds) if you prefer it punchier.</li>
<li><b>Music:</b> keep the original bed, or also export a version without music so you can add a trending sound in TikTok or Instagram?</li>
</ol></div>
</div></body></html>'''
open('storyboard/storyboard.html', 'w').write(html)
print('ok', os.path.getsize('storyboard/storyboard.html') // 1024, 'KB')
