# Final output

| Deliverable | Where it lives |
|---|---|
| **Catalogue website** (source) | repository root — `src/`, `public/`, `index.html`; production build: `npm run build` → `dist/` |
| **Invitation artwork** (36 designs × 3 colourways) | `public/assets/<collection>/<CODE>/invitation.webp`, `colourway-2.webp`, `colourway-3.webp` |
| **Mockups** (3 per design: flat lay, standing editorial, close-up) | `public/assets/<collection>/<CODE>/mockup-01.webp` … `mockup-03.webp` |
| **Video previews** (1 per design, 7 s, 720×900, H.264 MP4) | `public/assets/<collection>/<CODE>/preview.mp4` (+ `poster.webp`) |
| **Overview sheets** | `overview-invitations.jpg`, `overview-mockups.jpg` (this folder) |

Assets are kept in one place (`public/assets/`) so the website and these deliverables never drift apart.
Full-resolution 2000×2800 PNG masters can be regenerated any time with `cd studio && npm run invitations`
(they are written to `studio/out/cards/`).
