// Checks the phone-notification code (cloudflare/push.ts) without a phone:
// 1. encryption gives exactly the example result in the Web Push standard (RFC 8291, appendix A);
// 2. a message encrypted for a new random "phone" key can be decrypted by that phone;
// 3. the signed note (VAPID) verifies with the studio's public key.
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ps-push-')), 'push.mjs');
await build({ entryPoints: [path.join(root, 'cloudflare/push.ts')], bundle: true, format: 'esm', platform: 'neutral', outfile: out, logLevel: 'warning' });
const m = await import(out);
const u = (s) => Uint8Array.from(Buffer.from(s, 'base64url'));
const b = (x) => Buffer.from(x).toString('base64url');
const subtle = globalThis.crypto.subtle;
let failures = 0;
const ok = (c, msg) => { console.log(`  ${c ? '✓' : '✗'} ${msg}`); if (!c) failures++; };

// 1. RFC 8291 appendix A
const vec = await m.encryptPayload(new TextEncoder().encode('When I grow up, I want to be a watermelon'),
  'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg',
  { salt: u('DGv6ra1nlYgDCS1FRnbzlw'), publicRaw: u('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8'), d: u('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw') });
ok(b(vec) === 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN', 'encryption matches the RFC 8291 example');

// 2. Round trip with a random phone key
const ua = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const uaPub = new Uint8Array(await subtle.exportKey('raw', ua.publicKey));
const auth = globalThis.crypto.getRandomValues(new Uint8Array(16));
const text = JSON.stringify({ title: 'New order PS-ABC123', body: 'Aisyah · E05 · RM37' });
const body = await m.encryptPayload(new TextEncoder().encode(text), b(uaPub), b(auth));
const salt = body.slice(0, 16), idlen = body[20], asPub = body.slice(21, 21 + idlen), sealed = body.slice(21 + idlen);
const hk = async (salt, ikm, info, n) => new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
const shared = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: await subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, ua.privateKey, 256));
const te = new TextEncoder();
const ikm = await hk(auth, shared, new Uint8Array([...te.encode('WebPush: info\0'), ...uaPub, ...asPub]), 32);
const cek = await hk(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hk(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
const plain = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: nonce }, await subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), sealed));
ok(new TextDecoder().decode(plain.slice(0, -1)) === text && plain.at(-1) === 2, 'a phone can decrypt the message');
ok(new DataView(body.buffer, body.byteOffset).getUint32(16) === 4096 && idlen === 65, 'message header is in the standard format');

// 3. VAPID signature
const pair = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const v = { publicKey: b(new Uint8Array(await subtle.exportKey('raw', pair.publicKey))), d: (await subtle.exportKey('jwk', pair.privateKey)).d };
const header = await m.vapidAuth(v, 'https://web.push.apple.com/abc', 'https://example.com/admin');
const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(header) ?? [];
const [h, p, s] = jwt.split('.');
const claims = JSON.parse(Buffer.from(p, 'base64url'));
ok(k === v.publicKey && claims.aud === 'https://web.push.apple.com' && claims.exp > Date.now() / 1000 && claims.sub.startsWith('https://'), 'signed note names the push service and the site');
ok(await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, u(s), te.encode(`${h}.${p}`)), 'signature verifies with the studio’s public key');

console.log(failures ? `\n${failures} check(s) failed` : '\nAll notification checks passed');
process.exit(failures ? 1 : 0);
