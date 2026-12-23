// Phone notifications: turn them on for this phone, send a test, or turn them off.
// They work when Studio Manager is opened from the home-screen icon (iPhone iOS 16.4+) or in Chrome on Android.
import { useCallback, useEffect, useState } from 'react';
import { ApiError, get, post } from '../order/api';
import { Card, useToast } from './kit';

type State = 'checking' | 'iphone-browser' | 'unsupported' | 'blocked' | 'off' | 'on';

const SW = '/admin-sw.js', SCOPE = '/admin';
const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const label = () => (isIos() ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Computer') + (isStandalone() ? ' app' : ' browser');

/** Makes sure the notification script is installed (called when Studio Manager opens). */
export function registerNotifications() {
  if (supported()) navigator.serviceWorker.register(SW, { scope: SCOPE }).catch(() => {});
}

async function currentSub() {
  const reg = await navigator.serviceWorker.getRegistration(SCOPE);
  return reg ? reg.pushManager.getSubscription() : null;
}

export default function PushCard() {
  const toast = useToast();
  const [state, setState] = useState<State>('checking');
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    if (!supported()) { setState(isIos() && !isStandalone() ? 'iphone-browser' : 'unsupported'); return; }
    if (Notification.permission === 'denied') { setState('blocked'); return; }
    const sub = await currentSub().catch(() => null);
    setState(sub && Notification.permission === 'granted' ? 'on' : 'off');
  }, []);
  useEffect(() => { check(); }, [check]);

  const turnOn = async () => {
    setBusy(true);
    try {
      // Asked first, straight from the tap: iPhone only shows the question while the tap is fresh.
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { setState(permission === 'denied' ? 'blocked' : 'off'); return; }
      const reg = await navigator.serviceWorker.register(SW, { scope: SCOPE });
      await navigator.serviceWorker.ready;
      const { publicKey } = await get<{ publicKey: string }>('/api/admin/push');
      let sub = await reg.pushManager.getSubscription();
      // A subscription made with another key can't be used: start again.
      if (sub && sub.options.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(sub.options.applicationServerKey))) !== btoa(String.fromCharCode(...bytes(publicKey)))) { await sub.unsubscribe(); sub = null; }
      sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publicKey) });
      await post('/api/admin/push/subscribe', { ...sub.toJSON(), label: label() });
      setState('on');
      const r = await post<{ sent: number }>('/api/admin/push/test', {});
      toast(r.sent ? 'Notifications are on. A test message is on its way.' : 'Notifications are on.');
    } catch (e) {
      toast(e instanceof ApiError ? e.message : 'Notifications couldn’t be turned on on this phone. Please try again.', 'bad');
      check();
    } finally { setBusy(false); }
  };

  const test = async () => {
    setBusy(true);
    try { const r = await post<{ sent: number; failed: number }>('/api/admin/push/test', {}); toast(r.sent ? `Test sent to ${r.sent} phone${r.sent === 1 ? '' : 's'}.` : 'No phone received it. Turn notifications off and on again.', r.sent ? undefined : 'bad'); }
    catch (e) { toast((e as ApiError).message, 'bad'); } finally { setBusy(false); }
  };

  const turnOff = async () => {
    setBusy(true);
    try {
      const sub = await currentSub();
      if (sub) { await post('/api/admin/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
      setState('off'); toast('Notifications turned off on this phone.');
    } finally { setBusy(false); }
  };

  if (state === 'checking') return null;
  if (state === 'on') return (
    <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-[0.9rem]" data-testid="push-on">
      <span><span aria-hidden>🔔</span> Notifications are on for this phone</span>
      <span className="flex gap-2"><button type="button" disabled={busy} onClick={test} className="sm-btn sm-btn-soft sm-btn-sm">Send test</button><button type="button" disabled={busy} onClick={turnOff} className="sm-btn sm-btn-soft sm-btn-sm">Turn off</button></span>
    </p>
  );
  return (
    <Card title="Phone notifications" className="mt-4">
      <div data-testid="push-card">
        {state === 'off' && <>
          <p className="text-[0.92rem]">Get a notification on this phone when a new order or custom request comes in, a receipt is uploaded, or a customer approves a quotation. Plus a short summary every morning.</p>
          <button type="button" disabled={busy} onClick={turnOn} className="sm-btn sm-btn-primary mt-3">{busy ? 'Turning on…' : 'Turn on notifications'}</button>
        </>}
        {state === 'iphone-browser' && <>
          <p className="text-[0.92rem]">To get notifications on iPhone, Studio Manager must be on your home screen:</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[0.9rem]">
            <li>In Safari, tap the Share button <span aria-hidden>(□↑)</span>, then <b>Add to Home Screen</b>.</li>
            <li>Close Safari and open <b>Studio</b> from your home screen.</li>
            <li>Sign in, then tap <b>Turn on notifications</b> here and choose <b>Allow</b>.</li>
          </ol>
          <p className="mt-2 text-[0.82rem] text-ink-soft">Needs iOS 16.4 or newer (Settings → General → About → iOS Version).</p>
        </>}
        {state === 'blocked' && <p className="text-[0.92rem]">Notifications are blocked for Studio Manager on this phone. On iPhone: Settings → Notifications → Studio → Allow Notifications. On Android: long-press the Studio icon → App info → Notifications. Then come back and refresh.</p>}
        {state === 'unsupported' && <p className="text-[0.92rem]">This browser can’t show notifications. On iPhone, add Studio Manager to your home screen and open it from there. On Android, use Chrome.</p>}
      </div>
    </Card>
  );
}
