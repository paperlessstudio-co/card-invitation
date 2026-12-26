// Pieces shared by the design editors (Catalogue & Designs and the Design Library): picture and video uploads,
// form sections and radio cards.
import { useRef, useState, type ReactNode } from 'react';
import { cx } from '../lib/util';
import { useToast } from './kit';
import { mediaUrl, uploadPicture, uploadVideo } from './media';

export interface Pic { image: string; thumb: string; alt?: string }
/** The pictures and video of a design being edited. */
export interface MediaValue { cover: Pic | null; pages: Pic[]; video: { src: string; aspect: string } | null }

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mb-7 border-b border-line pb-7 last:border-0"><h3 className="mb-3 font-serif text-[1.25rem]">{title}</h3>{children}</section>;
}
export function Radio({ checked, onChange, label, sub }: { checked: boolean; onChange: () => void; label: string; sub?: string }) {
  return (
    <label className={cx('flex cursor-pointer items-start gap-2.5 rounded-xl border p-3', checked ? 'border-mocha bg-[#fbf8f4]' : 'border-line bg-white')}>
      <input type="radio" checked={checked} onChange={onChange} className="mt-1 accent-[var(--color-ink)]" />
      <span><span className="block text-[0.94rem]">{label}</span>{sub && <span className="block text-[0.8rem] text-ink-soft">{sub}</span>}</span>
    </label>
  );
}
export function Media({ f, set }: { f: MediaValue; set: (k: 'cover' | 'pages' | 'video', v: any) => void }) {
  const toast = useToast();
  const [progress, setProgress] = useState<string>('');
  const coverIn = useRef<HTMLInputElement>(null), pagesIn = useRef<HTMLInputElement>(null), videoIn = useRef<HTMLInputElement>(null);
  const busy = !!progress;

  const pictures = async (files: FileList | null, as: 'cover' | 'pages') => {
    if (!files?.length) return;
    const list = [...files];
    try {
      let pages = f.pages, cover = f.cover;
      for (let i = 0; i < list.length; i++) {
        const up = await uploadPicture(list[i], (p) => setProgress(`Uploading picture ${i + 1} of ${list.length}… ${p}%`));
        const pic = { image: up.image, thumb: up.thumb };
        if (as === 'cover' && i === 0) cover = pic; else pages = [...pages, pic];
      }
      if (cover !== f.cover) set('cover', cover);
      if (pages !== f.pages) set('pages', pages);
      toast(list.length > 1 ? `${list.length} pictures uploaded. Remember to save.` : 'Picture uploaded. Remember to save.');
    } catch (e) { toast((e as Error).message, 'bad'); }
    setProgress('');
  };
  const video = async (file?: File) => {
    if (!file) return;
    try {
      const up = await uploadVideo(file, (p) => setProgress(`Uploading video… ${p}%`));
      set('video', { src: up.src, aspect: up.aspect });
      toast('Video uploaded. Remember to save.');
    } catch (e) { toast((e as Error).message, 'bad'); }
    setProgress('');
  };
  const movePage = (i: number, dir: -1 | 1) => { const p = [...f.pages]; const j = i + dir; if (j < 0 || j >= p.length) return; [p[i], p[j]] = [p[j], p[i]]; set('pages', p); };
  const makeCover = (i: number) => {
    const p = [...f.pages]; const [pic] = p.splice(i, 1);
    if (f.cover) p.splice(i, 0, { image: f.cover.image, thumb: f.cover.thumb });
    set('pages', p); set('cover', { image: pic.image, thumb: pic.thumb });
  };

  return (
    <div>
      <p className="mb-3 text-[0.84rem] text-ink-soft">JPG, PNG, WebP or iPhone photos. Pictures are resized for the web automatically (1080 px wide, same shape, never cropped). Videos: MP4 up to 25 MB.</p>
      <input ref={coverIn} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" onChange={(e) => { pictures(e.target.files, 'cover'); e.target.value = ''; }} data-testid="cover-input" />
      <input ref={pagesIn} type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only" onChange={(e) => { pictures(e.target.files, 'pages'); e.target.value = ''; }} data-testid="pages-input" />
      <input ref={videoIn} type="file" accept="video/mp4" className="sr-only" onChange={(e) => { video(e.target.files?.[0]); e.target.value = ''; }} data-testid="video-input" />
      {progress && <p role="status" className="mb-3 rounded-xl bg-[#f7ebd2] px-3 py-2 text-[0.88rem] text-[#765512]">{progress}</p>}

      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <div>
          <p className="sm-label">Cover picture (thumbnail)</p>
          {f.cover ? (
            <div>
              <a href={mediaUrl(f.cover.image)} target="_blank" rel="noopener"><img src={mediaUrl(f.cover.thumb || f.cover.image)} alt="Cover" className="w-full rounded-xl border border-line bg-ivory object-contain" /></a>
              <button type="button" className="sm-btn sm-btn-line sm-btn-sm mt-2 w-full" disabled={busy} onClick={() => coverIn.current?.click()}>Replace cover</button>
            </div>
          ) : (
            <button type="button" disabled={busy} onClick={() => coverIn.current?.click()} className="grid aspect-[4/5] w-full place-items-center rounded-xl border-2 border-dashed border-line bg-white text-[0.9rem] text-ink-soft hover:border-taupe">+ Upload cover</button>
          )}
        </div>
        <div>
          <p className="sm-label">More pages / previews (in this order)</p>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {f.pages.map((p, i) => (
              <li key={p.image + i} className="rounded-xl border border-line bg-white p-1.5">
                <a href={mediaUrl(p.image)} target="_blank" rel="noopener"><img src={mediaUrl(p.thumb || p.image)} alt={`Page ${i + 2}`} className="aspect-[4/5] w-full rounded-lg bg-ivory object-cover" /></a>
                <div className="mt-1 flex flex-wrap justify-center gap-1 text-[0.72rem]">
                  <button type="button" onClick={() => movePage(i, -1)} disabled={i === 0} className="rounded px-1.5 py-1 hover:bg-ivory disabled:opacity-30" aria-label="Move left">←</button>
                  <button type="button" onClick={() => movePage(i, 1)} disabled={i === f.pages.length - 1} className="rounded px-1.5 py-1 hover:bg-ivory disabled:opacity-30" aria-label="Move right">→</button>
                  <button type="button" onClick={() => makeCover(i)} className="rounded px-1.5 py-1 hover:bg-ivory">Cover</button>
                  <button type="button" onClick={() => { if (window.confirm('Remove this picture from the design?')) set('pages', f.pages.filter((_, j) => j !== i)); }} className="rounded px-1.5 py-1 text-[#8a3a1e] hover:bg-[#fbf1ec]" aria-label="Remove">✕</button>
                </div>
              </li>
            ))}
            <li><button type="button" disabled={busy} onClick={() => pagesIn.current?.click()} className="grid aspect-[4/5] w-full place-items-center rounded-xl border-2 border-dashed border-line bg-white text-[0.82rem] text-ink-soft hover:border-taupe">+ Add pictures</button></li>
          </ul>
        </div>
      </div>

      <div className="mt-5">
        <p className="sm-label">Preview video</p>
        {f.video ? (
          <div className="flex flex-wrap items-start gap-3">
            <video src={mediaUrl(f.video.src)} controls playsInline preload="metadata" className="max-h-72 rounded-xl border border-line bg-ink" style={{ aspectRatio: f.video.aspect.replace('/', ' / ') }} />
            <div className="grid gap-2">
              <button type="button" className="sm-btn sm-btn-line sm-btn-sm" disabled={busy} onClick={() => videoIn.current?.click()}>Replace video</button>
              <button type="button" className="sm-btn sm-btn-danger sm-btn-sm" onClick={() => { if (window.confirm('Remove the video from this design?')) set('video', null); }}>Remove video</button>
            </div>
          </div>
        ) : <button type="button" disabled={busy} className="sm-btn sm-btn-line" onClick={() => videoIn.current?.click()}>+ Upload MP4 video</button>}
      </div>
    </div>
  );
}
