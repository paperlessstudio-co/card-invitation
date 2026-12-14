# PS-SRTW7Q · W04 Wedding Wine Songket Hibiscus · Wine Red, Olive & Cream

Combo package. Needed by 18 Dec 2026.

| Stage | Files |
|---|---|
| Draft (watermarked "PREVIEW • paperlessstudio.co") | `output/draft/DRAFT_PS-SRTW7Q_Video.mp4`, `output/draft/DRAFT_PS-SRTW7Q_Card Invitation.png` |
| Final (after approval, no watermark) | `output/final/PS-SRTW7Q_Video_FINAL.mp4`, `output/final/PS-SRTW7Q_Card Invitation_FINAL.png` |

Both are 1080×1920; the video is 30 fps, 35.7 s, with music. Draft and final come from the same render; the only difference is the watermark.

## Please confirm with the customer

1. **Bride's name.** The form says "SITI NUR AISHAH **BIN** NORIZAN". A bride takes *binti*, so the card uses **Siti Nur Aishah binti Norizan**.
2. **Groom's side hosts.** Only the groom's parents were given, so the wording page reads *"JASNI BIN MD SAID & ISIZZATI BINTI ISHAK … ke majlis perkahwinan **putera** kami Muhammad Harith Danial bin Jasni dengan pasangannya Siti Nur Aishah binti Norizan"*. The groom is named first throughout, and the monogram is **H A** (Harith & Aishah). The template's line "puteri/putera kepada …" was dropped because the bride's parents weren't given.
3. **Day.** 2 January 2027 is a **Saturday (Sabtu)**.
4. **Phone numbers** are shown in local format: Isra 011-7259 9079 (given as +60 11 7259 9079), Hazim 016-768 9194, Hedzir 011-6451 4060, Isma 018-983 4962 (given as 018-9834962).
5. **Venue** is written as "No. 1, Kampung Lapis Laut Peserai, 83000 Batu Pahat, Johor". The cover scene uses the short form "Kampung Lapis Laut Peserai, Batu Pahat".
6. **Music.** The TikTok sound for *Aku Memilihmu* (Brisia Jodie & Fabio Asher) is 30 s long. To fill the 35.7 s video it repeats one musical phrase: it jumps from 19.21 s back to 7.37 s, where the chord progression repeats, with a 0.25 s crossfade. It fades out at the end. Have a listen around **0:19** in the video to check the join.

## Video running order
0:00 envelope opens → 0:06 cover page → 0:12 invitation wording (parents) → 0:19 date, time and venue → 0:25 contacts → 0:30 monogram wreath and doa.

The contacts scene is new: the template has no place for phone numbers, so it reuses the date scene's arch.

## Revisions
- **Rev 1:** removed the couple illustration scene ("gambar") at the customer's request (`order.json` → `video.omit_scenes: ["couple"]`). The full names still appear on the wording page. The video went from 41.9 s to 35.7 s and the music was trimmed to match. The static card has no illustration, so it is unchanged.
- **Rev 2:** (1) "Majlis Perkahwinan" → **Majlis Bertandang** on the video's envelope card and cover page, and the invitation line now reads "ke majlis bertandang cucunda dan putera kami". (2) Added the datuk and nenda, **Ishak bin Yacoob & Junaidah binti Md Yatim**, on the video's wording page, above the parents and joined to them by "bersama". (3) Times now show **Waktu Majlis 11.30 Pagi – 4.30 Petang** and **Waktu Bertandang 12.30 Tengahari**, side by side on the static card and stacked in the video's date scene. Kept as they were: the "Walimatulurus" heading on the static card and the envelope title. The static card has never listed parents, so the grandparents aren't on it either.
- **Rev 3 (video only):** added two more contacts to the video's contacts scene: **Jasni 017-789 7407** and **Nabila 018-794 4954** (given as 0177897407 and 018794 4954). The video now lists 6 numbers. The static card still shows the original 4. Data is in `card.contacts_video` in `order.json`.
- **Rev 4 (card only):** added **Jasni 017-789 7407** and **Nabila 018-794 4954** to the card too. The contacts block is now 3 columns × 2 rows, same styling, numbers 1 px smaller. Card and video now share the same 6 numbers (`card.contacts`). The video is unchanged.

## Status
- **2026-12-14: draft rev 2 approved, finals delivered:** `output/final/PS-SRTW7Q_Video_FINAL.mp4` and `output/final/PS-SRTW7Q_Card Invitation_FINAL.png`. Rendered from the same commit as the approved drafts, with no watermark.
- **2026-12-14: rev 3 draft video sent for approval.** `PS-SRTW7Q_Video_FINAL.mp4` is the approved rev 2 and does **not** yet have the two new numbers; it will be re-rendered once rev 3 is approved. The card final is unaffected.
- **2026-12-14: rev 3 approved.** `PS-SRTW7Q_Video_FINAL.mp4` re-rendered with all 6 contacts and no watermark. `PS-SRTW7Q_Card Invitation_FINAL.png` is unchanged (rev 2, 4 contacts). Both finals are ready to deliver.
- **2026-12-14: rev 4 draft card sent for approval.** `PS-SRTW7Q_Card Invitation_FINAL.png` still has 4 numbers until this is approved. `PS-SRTW7Q_Video_FINAL.mp4` is current.
- **2026-12-14: rev 4 approved.** `PS-SRTW7Q_Card Invitation_FINAL.png` re-rendered with all 6 contacts and no watermark. Both finals (video rev 3, card rev 4) now carry the same 6 numbers and are ready to deliver.
