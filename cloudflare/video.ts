/// <reference types="@cloudflare/workers-types" />
// Design preview videos (see "run_worker_first" in wrangler.jsonc and cloudflare/worker.ts).
//
// Why: Safari on iPhone first asks for a small part of a video ("Range: bytes=0-1") and expects a
// "206 Partial Content" answer. Cloudflare's static file serving answers with the whole file (200), which can
// stop videos playing on iPhones. This Worker answers range requests with exactly the bytes asked for.

export async function serveVideo(request: Request, env: { ASSETS: Fetcher }) {
    const res = await env.ASSETS.fetch(request);
    const range = request.headers.get('Range');
    if (request.method !== 'GET' || !range || res.status !== 200) return acceptRanges(res);

    const size = Number(res.headers.get('Content-Length'));
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim()); // one range only; anything else gets the whole file
    if (!m || (!m[1] && !m[2])) return acceptRanges(res);

    // Size unknown (should not happen for static files): read the file to measure it.
    if (!Number.isFinite(size) || size <= 0) {
      const buf = await res.arrayBuffer();
      const r = parse(m, buf.byteLength);
      if (!r) return unsatisfiable(res, buf.byteLength);
      return partial(res, buf.slice(r.start, r.end + 1), r, buf.byteLength);
    }

    const r = parse(m, size);
    if (!r) { res.body?.cancel(); return unsatisfiable(res, size); }
    return partial(res, slice(res.body!, r.start, r.end), r, size);
}

type Range = { start: number; end: number };

function parse(m: RegExpExecArray, size: number): Range | null {
  let start: number, end: number;
  if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; } // "bytes=-500": last 500 bytes
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  return start <= end && start < size ? { start, end } : null;
}

// Pass through only bytes start..end (inclusive) of a stream, then stop reading.
function slice(body: ReadableStream<Uint8Array>, start: number, end: number) {
  let pos = 0;
  return body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, ctrl) {
      const from = pos, to = pos + chunk.byteLength; pos = to;
      if (to > start && from <= end) ctrl.enqueue(chunk.subarray(Math.max(0, start - from), Math.min(chunk.byteLength, end - from + 1)));
      if (to > end) ctrl.terminate();
    },
  }));
}

function partial(res: Response, body: BodyInit, r: Range, size: number) {
  const h = new Headers(res.headers);
  h.set('Content-Range', `bytes ${r.start}-${r.end}/${size}`);
  h.set('Content-Length', String(r.end - r.start + 1));
  h.set('Accept-Ranges', 'bytes');
  return new Response(body, { status: 206, headers: h });
}

function unsatisfiable(res: Response, size: number) {
  const h = new Headers(res.headers);
  h.delete('Content-Length');
  h.set('Content-Range', `bytes */${size}`);
  return new Response(null, { status: 416, headers: h });
}

function acceptRanges(res: Response) {
  if (res.status !== 200 || res.headers.get('Accept-Ranges')) return res;
  const h = new Headers(res.headers);
  h.set('Accept-Ranges', 'bytes');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

/** Answers a request for a file held in memory, honouring a single "Range: bytes=…" (iPhone video playback). */
export function bufferResponse(buf: ArrayBuffer, headers: Headers, range: string | null, method = 'GET') {
  headers.set('Accept-Ranges', 'bytes');
  const size = buf.byteLength;
  const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (!m || (!m[1] && !m[2])) {
    headers.set('Content-Length', String(size));
    return new Response(method === 'HEAD' ? null : buf, { status: 200, headers });
  }
  const r = parse(m, size);
  if (!r) { headers.set('Content-Range', `bytes */${size}`); return new Response(null, { status: 416, headers }); }
  headers.set('Content-Range', `bytes ${r.start}-${r.end}/${size}`);
  headers.set('Content-Length', String(r.end - r.start + 1));
  return new Response(method === 'HEAD' ? null : buf.slice(r.start, r.end + 1), { status: 206, headers });
}
