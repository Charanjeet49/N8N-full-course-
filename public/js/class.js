/* CLASS MODE — slide navigation, copy, notes, fullscreen */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const slides = $$('.cm-slide');
  const dots = $$('[data-cm-go]');
  const day = location.pathname.split('/')[2];
  const KEY = `n8n_class_${day}`;
  const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } } };
  let cur = 0;

  const toast = (m) => { const t = $('#cmToast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2000); };
  const copy = async (text, msg = '✅ Copy ho gaya') => {
    try { await navigator.clipboard.writeText(text); } catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    toast(msg);
  };

  function go(i, push = true) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('left', k < i); });
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    cur = i;
    $('[data-cm-i]').textContent = i + 1;
    $('[data-cm-bar]').style.width = `${((i + 1) / slides.length) * 100}%`;
    $('[data-cm-prev]').disabled = i === 0;
    const nx = $('[data-cm-next]');
    nx.textContent = i === slides.length - 1 ? '🏁 Done' : 'Next →';
    slides[i].scrollTop = 0;
    if (push) history.replaceState(null, '', `#${i + 1}`);
    store.set(KEY, i);
  }

  $('[data-cm-next]').addEventListener('click', () => (cur === slides.length - 1 ? (location.href = `/day/${day}`) : go(cur + 1)));
  $('[data-cm-prev]').addEventListener('click', () => go(cur - 1));
  dots.forEach((d) => d.addEventListener('click', () => go(+d.dataset.cmGo)));

  // Notes / theme / fullscreen
  const body = document.body;
  const setNotes = (on) => { body.classList.toggle('notes', on); $('[data-cm-notes]').classList.toggle('on', on); store.set('n8n_class_notes', on); };
  const setDark = (on) => { body.classList.toggle('dark', on); store.set('n8n_class_dark', on); };
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
  $('[data-cm-notes]').addEventListener('click', () => setNotes(!body.classList.contains('notes')));
  $('[data-cm-theme]').addEventListener('click', () => setDark(!body.classList.contains('dark')));
  $('[data-cm-full]').addEventListener('click', full);
  setNotes(!!store.get('n8n_class_notes'));
  setDark(!!store.get('n8n_class_dark'));

  // Keyboard + swipe
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(cur + 1); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(slides.length - 1);
    else if (e.key === 'f' || e.key === 'F') full();
    else if (e.key === 'n' || e.key === 'N') setNotes(!body.classList.contains('notes'));
    else if (e.key === 't' || e.key === 'T') setDark(!body.classList.contains('dark'));
    else if (e.key === 'o' || e.key === 'O') { const d = $('.cm-out', slides[cur]); if (d) d.open = !d.open; }
    else if (e.key === 'Escape' && !document.fullscreenElement) location.href = `/day/${day}`;
  });
  let sx = null;
  document.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 70) go(cur + (dx < 0 ? 1 : -1)); sx = null; });

  // Copy buttons
  $$('[data-cm-copy]').forEach((b) => b.addEventListener('click', () => copy($(`#${b.dataset.cmCopy}`).textContent, '✅ Workflow copy — n8n canvas par Ctrl+V karo')));
  $$('[data-cm-text]').forEach((b) => b.addEventListener('click', () => copy(b.dataset.cmText)));
  $$('[data-cm-share]').forEach((b) => b.addEventListener('click', () => copy(location.origin + b.dataset.cmShare, '✅ Link copy — WhatsApp group mein bhejo')));

  // Prep checklist (saved)
  $$('[data-cm-checks]').forEach((ul) => {
    const k = `n8n_prep_${ul.dataset.cmChecks}`; const saved = store.get(k) || {};
    $$('input', ul).forEach((inp) => { inp.checked = !!saved[inp.dataset.k]; inp.addEventListener('change', () => { saved[inp.dataset.k] = inp.checked; store.set(k, saved); }); });
  });

  // Quiz reveal
  $$('.cm-q').forEach((q) => $$('button', q).forEach((b) => b.addEventListener('click', () => {
    if (q.classList.contains('done')) return;
    q.classList.add('done');
    $$('button', q).forEach((x) => { if (x.dataset.ok === '1') x.classList.add('ok'); });
    if (b.dataset.ok !== '1') b.classList.add('no');
  })));

  const fromHash = parseInt(location.hash.slice(1), 10);
  go(Number.isFinite(fromHash) ? fromHash - 1 : 0, false);
})();
