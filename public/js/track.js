/* Student activity tracking — page view + active time (sirf logged-in students) */
(() => {
  const L = window.__LMS__;
  if (!L || !L.track || !L.csrf) return;
  const path = location.pathname;
  const presenting = /\/class$/.test(path);
  let active = 0; let lastAct = Date.now();
  const send = (type, sec, beacon) => fetch('/api/track', {
    method: 'POST', credentials: 'same-origin', keepalive: !!beacon,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': L.csrf },
    body: JSON.stringify({ course: L.course, path, type, sec }),
  }).catch(() => {});
  send('view', 0);
  ['mousemove', 'keydown', 'scroll', 'touchstart', 'click'].forEach((e) => addEventListener(e, () => { lastAct = Date.now(); }, { passive: true }));
  setInterval(() => { if (!document.hidden && (presenting || Date.now() - lastAct < 120000)) active += 5; }, 5000);
  const flush = (beacon) => { if (active > 0) { send('beat', active, beacon); active = 0; } };
  setInterval(() => flush(false), 30000);
  addEventListener('pagehide', () => flush(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(true); });
})();
