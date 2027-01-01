/* ============================================================
   n8n Automation Mastery — interactions & animations
   ============================================================ */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  };

  // ---------- Preloader ----------
  const hidePre = () => $('#preloader')?.classList.add('done');
  window.addEventListener('load', () => setTimeout(hidePre, 350));
  setTimeout(hidePre, 2500);

  // ---------- Toast ----------
  const toast = (msg) => {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
  };

  // ---------- Reveal on scroll ----------
  const io = new IntersectionObserver((ents) => {
    ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  // ---------- Counters ----------
  const cio = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target; const end = +el.dataset.count; const suf = el.dataset.suffix || '';
      const dur = 1600; const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur); const v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = v + suf; if (p < 1) requestAnimationFrame(step);
      };
      reduce ? (el.textContent = end + suf) : requestAnimationFrame(step);
      cio.unobserve(el);
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach((el) => cio.observe(el));

  // ---------- Typed words ----------
  const typed = $('.typed');
  if (typed) {
    const words = JSON.parse(typed.dataset.words); let wi = 0; let ci = typed.textContent.length; let del = true;
    typed.textContent = words[0]; ci = words[0].length;
    const tick = () => {
      let delay = 85;
      if (del) {
        ci--; typed.textContent = words[wi].slice(0, ci) || '\u00a0'; delay = 45;
        if (ci <= 0) { del = false; wi = (wi + 1) % words.length; }
      } else {
        ci++; typed.textContent = words[wi].slice(0, ci);
        if (ci >= words[wi].length) { del = true; delay = 1800; }
      }
      setTimeout(tick, delay);
    };
    if (!reduce) setTimeout(tick, 2200);
  }

  // ---------- Nav, progress, indicator, to-top ----------
  const nav = $('#nav'); const bar = $('#progressBar'); const toTop = $('#toTop');
  const ind = $('#secIndicator b'); const secs = $$('section[data-sec]');
  const navLinks = $$('.nav-links a'); const drLinks = $$('.dr-g a');
  let ticking = false;
  const onScroll = () => {
    const y = scrollY; const h = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('scrolled', y > 30);
    bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    toTop.classList.toggle('show', y > 800);
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  const sio = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      if (!e.isIntersecting) return;
      const n = e.target.dataset.sec; const id = e.target.id;
      ind.textContent = String(n).padStart(2, '0');
      drLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
      const map = { curriculum: 'curriculum', projects: 'projects', journey: 'journey', resources: 'resources', pricing: 'pricing', faq: 'faq' };
      const key = id.startsWith('day-') ? 'day-1' : map[id];
      if (key) navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + key));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach((s) => sio.observe(s));

  // ---------- Drawer (all sections) ----------
  const drawer = $('#drawer');
  const openD = () => { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); $('.dr-g a.on')?.scrollIntoView({ block: 'center' }); };
  const closeD = () => { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); };
  $('#openIndex').addEventListener('click', openD);
  $('#closeIndex').addEventListener('click', closeD);
  drawer.addEventListener('click', (e) => { if (e.target === drawer || e.target.closest('a')) closeD(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeD(); });

  // ---------- Print brochure ----------
  $$('[data-print]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault(); $$('.reveal').forEach((el) => el.classList.add('in')); $$('.faq details, .ag-d, .obj-x details').forEach((d) => (d.open = true));
    setTimeout(() => print(), 200);
  }));

  // ---------- Workflow JSON copy (embedded / by URL) + prompt search ----------
  $$('[data-copy-el]').forEach((b) => b.addEventListener('click', async () => {
    const el = document.getElementById(b.dataset.copyEl);
    try { await navigator.clipboard.writeText(el.textContent); toast('📋 Workflow copied! n8n canvas par Ctrl+V karo'); } catch { toast('Copy nahi hua — .json download karo'); }
  }));
  $$('[data-copy-url]').forEach((b) => b.addEventListener('click', async () => {
    const url = b.dataset.copyUrl;
    try {
      if (window.ClipboardItem && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': fetch(url).then((r) => r.text()).then((t) => new Blob([t], { type: 'text/plain' })) })]);
      } else { await navigator.clipboard.writeText(await (await fetch(url)).text()); }
      toast('📋 Workflow copied! n8n canvas par Ctrl+V karo');
    } catch { toast('Copy nahi hua — .json download karo'); }
  }));
  const ps = $('#promptSearch');
  if (ps) ps.addEventListener('input', () => {
    const q = ps.value.trim().toLowerCase();
    $$('[data-pl]').forEach((d) => {
      let any = false;
      d.querySelectorAll('.prompt-card').forEach((c) => { const ok = !q || c.textContent.toLowerCase().includes(q) || d.querySelector('summary').textContent.toLowerCase().includes(q); c.style.display = ok ? '' : 'none'; any = any || ok; });
      d.style.display = any ? '' : 'none'; d.open = !!q && any;
    });
  });

  // ---------- Agenda explain: open/close all ----------
  $$('[data-ag-all]').forEach((b) => b.addEventListener('click', () => {
    const box = b.closest('.panel') || document;
    const ds = [...box.querySelectorAll('.ag-d')];
    const open = !ds.every((d) => d.open);
    ds.forEach((d) => (d.open = open));
    b.textContent = open ? '📕 Saare band karo' : '📖 Saare explain kholo';
  }));

  // ---------- Cursor glow, card spotlight, tilt, magnetic ----------
  if (fine && !reduce) {
    const glow = $('.cursor-glow');
    addEventListener('pointermove', (e) => { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; }, { passive: true });
    $$('.card').forEach((c) => c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px');
    }));
    $$('.tilt').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateX(${-y * 6}deg) rotateY(${x * 6}deg) translateY(-4px)`;
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  // ---------- Background node network ----------
  const cv = $('#bgCanvas');
  if (cv && !reduce) {
    const hexRgb = (h) => { h = h.trim().replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(','); };
    const cs = getComputedStyle(document.documentElement);
    let C1 = '106,92,255'; let C2 = '255,109,90';
    try { C1 = hexRgb(cs.getPropertyValue('--pri2')) || C1; C2 = hexRgb(cs.getPropertyValue('--pri')) || C2; } catch { /* keep defaults */ }
    const ctx = cv.getContext('2d'); let W, H, pts; const DPR = Math.min(devicePixelRatio || 1, 2);
    const init = () => {
      W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR;
      const n = Math.min(70, Math.floor((innerWidth * innerHeight) / 22000));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.25 * DPR, vy: (Math.random() - 0.5) * 0.25 * DPR }));
    };
    let mx = -1e4; let my = -1e4;
    addEventListener('pointermove', (e) => { mx = e.clientX * DPR; my = e.clientY * DPR; }, { passive: true });
    const draw = () => {
      ctx.clearRect(0, 0, W, H); const L = 140 * DPR;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]; p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j]; const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < L) { ctx.strokeStyle = `rgba(${C1},${(1 - d / L) * 0.3})`; ctx.lineWidth = DPR; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
        const dm = Math.hypot(p.x - mx, p.y - my);
        if (dm < L * 1.4) { ctx.strokeStyle = `rgba(${C2},${(1 - dm / (L * 1.4)) * 0.45})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mx, my); ctx.stroke(); }
        ctx.fillStyle = `rgba(${C1},.45)`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * DPR, 0, 7); ctx.fill();
      }
      if (!document.hidden) requestAnimationFrame(draw); else setTimeout(() => requestAnimationFrame(draw), 500);
    };
    init(); draw(); addEventListener('resize', init);
  }

  // ---------- Live demo ----------
  const D = window.__DEMO__ || {}; let scn = 'lead'; let running = false;
  const canvas = $('#demoCanvas'); const log = $('#demoLog');
  const drawDemo = () => {
    canvas.innerHTML = D[scn].nodes.map(([i, l]) => `<div class="dn"><div class="box">${i}</div><small>${l}</small></div>`).join('');
    log.textContent = '// "Execute Workflow" dabao…';
  };
  if (canvas) {
    drawDemo();
    $$('.demo-tabs button').forEach((b) => b.addEventListener('click', () => {
      if (running) return; $$('.demo-tabs button').forEach((x) => x.classList.remove('active')); b.classList.add('active'); scn = b.dataset.scn; drawDemo();
    }));
    $('#demoRun').addEventListener('click', async () => {
      if (running) return; running = true; drawDemo(); const nodes = $$('.dn', canvas); log.textContent = '';
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < nodes.length; i++) {
        nodes[i].classList.add('run'); log.textContent += `▶ [${new Date().toLocaleTimeString()}] ${D[scn].nodes[i][1]} … running\n`;
        await wait(650);
        nodes[i].classList.remove('run'); nodes[i].classList.add('done'); log.textContent += `  ✓ success · 1 item · ${Math.floor(40 + Math.random() * 300)}ms\n`;
        log.scrollTop = log.scrollHeight;
      }
      log.textContent += '\n// Output:\n' + JSON.stringify([{ json: D[scn].out }], null, 2);
      log.scrollTop = log.scrollHeight; running = false; toast('✅ Workflow executed successfully');
    });
  }

  // ---------- Project filters ----------
  $$('.filters button').forEach((b) => b.addEventListener('click', () => {
    $$('.filters button').forEach((x) => x.classList.remove('active')); b.classList.add('active');
    const f = b.dataset.filter;
    $$('.proj').forEach((p) => { const show = f === 'all' || p.dataset.cat === f; p.classList.toggle('hide', !show); if (show) p.classList.add('in'); });
  }));

  // ---------- Copy buttons ----------
  $$('.copy').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast('📋 Copied!'); } catch { toast('Copy nahi hua — manually select karein'); }
  }));

  // ---------- Pre-course checklist (saved locally) ----------
  const cks = $$('[data-ck]'); const saved = store.get('n8n-checklist') || [];
  const upd = () => {
    const done = cks.filter((c) => c.checked).length;
    $('#cprogBar').style.width = (done / cks.length) * 100 + '%';
    $('#cprogTxt').textContent = `${done} / ${cks.length} done${done === cks.length ? ' — aap ready ho! 🎉' : ''}`;
    store.set('n8n-checklist', cks.map((c) => c.checked));
  };
  cks.forEach((c, i) => { c.checked = !!saved[i]; c.addEventListener('change', upd); });
  if (cks.length) upd();

  // ---------- Calculators ----------
  $$('[data-calc]').forEach((calc) => {
    const ins = $$('input[type=range]', calc);
    const run = () => {
      const v = {}; ins.forEach((i) => { v[i.name] = +i.value; i.previousElementSibling.textContent = (+i.value).toLocaleString('en-IN'); });
      if (calc.dataset.calc === 'income') {
        const m = v.p * v.v + v.r * v.rv;
        $('#incomeOut').textContent = inr(m); $('#incomeYr').textContent = `≈ ${inr(m * 12)} per year`;
      } else if (calc.dataset.calc === 'biz') {
        const hrs = (v.n * v.m) / 60;
        $('[data-biz-out]', calc).textContent = inr(hrs * v.c); $('[data-biz-hrs]', calc).textContent = `${Math.round(hrs).toLocaleString('en-IN')} ghante/mahina · ${inr(hrs * v.c * 12)} saal mein`;
      } else {
        const hrs = v.h * (v.a / 100) * 52;
        $('#roiOut').textContent = inr(hrs * v.c); $('#roiHrs').textContent = `${Math.round(hrs).toLocaleString('en-IN')} hours saved per year · ${Math.round(hrs / 8)} working days`;
      }
    };
    ins.forEach((i) => i.addEventListener('input', run)); run();
  });

  // ---------- Countdowns ----------
  const cds = $$('[data-countdown]'); const shorts = $$('[data-countdown-short]');
  const tickCd = () => {
    cds.forEach((c) => {
      let s = Math.max(0, (new Date(c.dataset.countdown) - Date.now()) / 1000);
      const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s = Math.floor(s - m * 60);
      const set = (u, val) => { const el = $(`[data-u="${u}"]`, c); if (el) el.textContent = String(val).padStart(2, '0'); };
      set('d', d); set('h', h); set('m', m); set('s', s);
    });
    shorts.forEach((el) => {
      const ms = new Date(el.dataset.countdownShort) - Date.now(); const d = Math.ceil(ms / 86400000);
      el.textContent = ms <= 0 ? 'started — next soon' : d <= 1 ? 'tomorrow' : `in ${d} days`;
    });
  };
  tickCd(); setInterval(tickCd, 1000);

  // ---------- Testimonials slider ----------
  $$('[data-slider]').forEach((sl) => {
    const track = $('.slides', sl); const items = $$('.tcard', sl); const dots = $('.sl-dots', sl); let idx = 0; let timer;
    const per = () => (innerWidth <= 860 ? 1 : 3);
    const max = () => Math.max(0, items.length - per());
    const go = (i) => {
      idx = i < 0 ? max() : i > max() ? 0 : i;
      track.style.transform = `translateX(${-(100 / per()) * idx}%)`;
      $$('i', dots).forEach((d, k) => d.classList.toggle('on', k === idx));
    };
    const mkDots = () => { dots.innerHTML = Array.from({ length: max() + 1 }, () => '<i></i>').join(''); $$('i', dots).forEach((d, k) => d.addEventListener('click', () => go(k))); go(Math.min(idx, max())); };
    $('[data-prev]', sl).addEventListener('click', () => go(idx - 1));
    $('[data-next]', sl).addEventListener('click', () => go(idx + 1));
    const auto = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => go(idx + 1), 5000); };
    sl.addEventListener('pointerenter', () => clearInterval(timer)); sl.addEventListener('pointerleave', auto);
    let sx = null;
    sl.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    sl.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); sx = null; });
    addEventListener('resize', mkDots); mkDots(); auto();
  });

  // ---------- Glossary search ----------
  const gs = $('#glossSearch');
  gs?.addEventListener('input', () => {
    const q = gs.value.toLowerCase().trim();
    $$('.gl').forEach((g) => { g.classList.toggle('hide', !!q && !g.textContent.toLowerCase().includes(q)); g.classList.add('in'); });
  });

  // ---------- Plan buttons preselect form ----------
  $$('[data-plan]').forEach((a) => a.addEventListener('click', () => { const s = $('#enrollForm select[name=plan]'); if (s) s.value = a.dataset.plan; }));

  // ---------- Enrollment form ----------
  const form = $('#enrollForm');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault(); const msg = $('#formMsg'); msg.className = 'form-msg'; msg.textContent = '';
    let ok = true;
    $$('input[required]', form).forEach((i) => { const v = i.checkValidity(); i.classList.toggle('err', !v); if (!v) ok = false; });
    if (!ok) { msg.classList.add('bad'); msg.textContent = 'Please sahi details bharo (naam, phone, email).'; return; }
    const data = Object.fromEntries(new FormData(form)); const btn = $('button[type=submit]', form);
    btn.disabled = true; btn.textContent = 'Submitting…';
    try {
      const r = await fetch('/api/enroll', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'Server error');
      msg.classList.add('ok'); msg.textContent = `🎉 Thank you ${data.name}! Hamari team 24 ghante mein call karegi.`; form.reset(); toast('Seat request received!');
    } catch (err) {
      // Fallback: WhatsApp par details bhejo (static hosting par bhi kaam karega)
      const txt = `Hi! Mujhe n8n course join karna hai.\nName: ${data.name}\nPhone: ${data.phone}\nEmail: ${data.email}\nPlan: ${data.plan}\nBatch: ${data.batch}`;
      msg.classList.add('bad'); msg.innerHTML = `Server tak nahi pahunch paaye. <a href="https://wa.me/${window.__WA__}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener" style="text-decoration:underline">WhatsApp par bhejo →</a>`;
    } finally { btn.disabled = false; btn.textContent = 'Reserve My Seat →'; }
  });

  // ---------- Nodes library filters ----------
  const ns = $('#nodeSearch');
  if (ns) {
    let tier = 'all'; let kind = 'all';
    const apply = () => {
      const q = ns.value.toLowerCase().trim();
      $$('.ncard').forEach((c) => {
        const ok = (!q || c.dataset.name.includes(q)) && (tier === 'all' || +c.dataset.tier <= +tier) && (kind === 'all' || c.dataset.kind === kind);
        c.classList.toggle('hide', !ok); if (ok) c.classList.add('in');
      });
      $$('.nodes-grid').forEach((g) => { const sec = g.closest('section'); sec.style.display = $$('.ncard:not(.hide)', g).length ? '' : 'none'; });
    };
    const group = (id, key, set) => $$(`#${id} button`).forEach((b) => b.addEventListener('click', () => {
      $$(`#${id} button`).forEach((x) => x.classList.remove('active')); b.classList.add('active'); set(b.dataset[key]); apply();
      if (ns.value || tier !== 'all' || kind !== 'all') document.querySelector('.nodes-grid')?.closest('section').scrollIntoView({ behavior: 'smooth' });
    }));
    group('tierFilter', 'tier', (v) => { tier = v; });
    group('kindFilter', 'kind', (v) => { kind = v; });
    ns.addEventListener('input', apply);
  }


  // ================= V5: STUDENT FEATURES =================
  const lstore = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  // ---------- Progress tracker ----------
  const done = () => lstore.get('n8n_done', []);
  const paintProgress = () => {
    const d = done();
    $$('.day-dots a').forEach((a) => a.classList.toggle('done', d.includes(Number(a.textContent))));
    $$('[data-complete]').forEach((b) => {
      const n = Number(b.dataset.complete); const ok = d.includes(n);
      b.textContent = ok ? `✓ Day ${n} complete — wapas undo karo?` : `✅ Day ${n} complete`;
      b.classList.toggle('btn-ghost', ok); b.classList.toggle('btn-primary', !ok);
    });
    const lbl = $('[data-progress-label]');
    if (lbl) {
      const streak = lstore.get('n8n_streak', { n: 0 }).n;
      lbl.textContent = `${d.length}/25 din complete${streak > 1 ? ` · 🔥 ${streak} din streak` : ''}`;
    }
    $$('.mod-day').forEach((a) => { const m = (a.getAttribute('href') || '').match(/day-(\d+)/); if (m) a.classList.toggle('is-done', d.includes(Number(m[1]))); });
  };
  $$('[data-complete]').forEach((b) => b.addEventListener('click', () => {
    const n = Number(b.dataset.complete); let d = done();
    if (d.includes(n)) { d = d.filter((x) => x !== n); toast('Undo ho gaya'); }
    else {
      d.push(n);
      const today = new Date().toISOString().slice(0, 10);
      const st = lstore.get('n8n_streak', { n: 0, last: '' });
      const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      if (st.last !== today) { st.n = st.last === y ? st.n + 1 : 1; st.last = today; lstore.set('n8n_streak', st); }
      toast(n === 25 ? '🎓 Course complete! Bahut badhiya!' : `🎉 Shabaash! Day ${n} done — ${d.length}/25`);
    }
    lstore.set('n8n_done', d); paintProgress();
    if (window.__game) d.includes(n) ? window.__game.award(`lesson:${n}`, window.__game.XP.lesson, `Day ${n} complete`) : window.__game.revoke(`lesson:${n}`);
  }));
  paintProgress();

  // ================= V11: GAME LAYER (XP, level, badges, quiz, challenge) =================
  (() => {
    const gEl = $('#gameData'); if (!gEl) return;
    const G = JSON.parse(gEl.textContent);
    const KEYS = ['n8n_xp', 'n8n_quiz', 'n8n_done', 'n8n_streak', 'n8n_setup', 'n8n_badges', 'n8n_hints'];
    const log = () => lstore.get('n8n_xp', {});
    const total = (l = log()) => Object.values(l).reduce((a, b) => a + b, 0);
    const levelOf = (xp) => { let i = 0; G.LEVELS.forEach((l, k) => { if (xp >= l.xp) i = k; }); return i; };
    const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
    const touchStreak = () => {
      const today = dayKey(Date.now()); const y = dayKey(Date.now() - 864e5);
      const st = lstore.get('n8n_streak', { n: 0, last: '' });
      if (st.last !== today) { st.n = st.last === y ? st.n + 1 : 1; st.last = today; }
      st.best = Math.max(st.best || 0, st.n); lstore.set('n8n_streak', st);
    };
    const streakNow = () => { const st = lstore.get('n8n_streak', { n: 0, last: '' }); return st.last === dayKey(Date.now()) || st.last === dayKey(Date.now() - 864e5) ? st.n : 0; };

    const stats = () => {
      const l = log(); const k = Object.keys(l); const done = lstore.get('n8n_done', []);
      return {
        xp: total(l), done, days: done.length,
        perfect: k.filter((x) => x.startsWith('perfect:')).length,
        chal: k.filter((x) => x.startsWith('chal:')).length,
        nohint: k.filter((x) => x.startsWith('chal:') && l[x] >= G.XP.challenge).length,
        streak: Math.max(streakNow(), (lstore.get('n8n_streak', {}).best || 0)),
        setup: l.setup !== undefined ? 1 : 0,
        biz: k.filter((x) => x.startsWith('biz:')).length,
        bug: k.filter((x) => x.startsWith('bug:')).length,
        flow: k.filter((x) => x.startsWith('flow:')).length,
        arena: k.filter((x) => x.startsWith('arena:')).length,
      };
    };
    const earned = (b, s) => {
      switch (b.type) {
        case 'day': return s.done.includes(b.v);
        case 'days': return s.days >= b.v;
        case 'world': return G.WORLDS.find((w) => w.no === b.v).days.every((d) => s.done.includes(d));
        default: return (s[b.type] || 0) >= b.v;
      }
    };

    const pop = (html) => {
      const el = document.createElement('div'); el.className = 'lvl-pop'; el.innerHTML = html + '<i class="cf"></i>'.repeat(14);
      document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
      setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 500); }, 3200);
      el.addEventListener('click', () => el.remove());
    };
    const checkBadges = (quiet) => {
      const s = stats(); const have = lstore.get('n8n_badges', []); const fresh = [];
      G.BADGES.forEach((b) => { if (!have.includes(b.id) && earned(b, s)) { have.push(b.id); fresh.push(b); } });
      if (fresh.length) {
        lstore.set('n8n_badges', have);
        if (!quiet) setTimeout(() => pop(`<span class="lp-ic">${fresh[0].i}</span><small>Naya badge unlock!</small><b>${fresh[0].t}</b>${fresh.length > 1 ? `<em>+${fresh.length - 1} aur</em>` : ''}`), 900);
      }
    };
    const paintHud = () => {
      const xp = total(); const lv = G.LEVELS[levelOf(xp)];
      $$('[data-xp-total]').forEach((e) => { e.textContent = xp; }); $$('[data-xp-icon]').forEach((e) => { e.textContent = lv.i; });
      const chip = $('#xpChip'); if (chip) chip.title = `${lv.t} · ${xp} XP — mera progress dekho`;
      paintPage();
    };
    const award = (key, xp, msg) => {
      const l = log(); if (l[key] !== undefined) return false;
      const before = levelOf(total(l)); l[key] = xp; lstore.set('n8n_xp', l); touchStreak();
      const after = levelOf(total(l));
      toast(`⚡ +${xp} XP · ${msg}`);
      if (after > before) { const L = G.LEVELS[after]; setTimeout(() => pop(`<span class="lp-ic">${L.i}</span><small>Level up! 🎉</small><b>${L.t}</b>`), 500); }
      checkBadges(); paintHud(); return true;
    };
    const revoke = (key) => { const l = log(); if (l[key] === undefined) return; delete l[key]; lstore.set('n8n_xp', l); paintHud(); };
    window.__game = { award, revoke, XP: G.XP };

    // ---- Leaderboard (opt-in): XP badle to server par score update ----
    (() => {
      const me = () => lstore.get('n8n_lb', null);
      const payload = (m) => { const s = stats(); return { id: m.id, name: m.name, batch: m.batch, xp: s.xp, days: s.days, badges: lstore.get('n8n_badges', []).length, level: G.LEVELS[levelOf(s.xp)].i }; };
      const post = (body) => fetch('/api/leaderboard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json().catch(() => ({ ok: false })).then((j) => { if (!r.ok || !j.ok) throw new Error(j.error || 'Server error'); return j; }));
      let t = null;
      window.__lbSync = (force) => {
        const m = me(); if (!m) return Promise.resolve();
        const xp = total(); if (!force && m.last === xp) return Promise.resolve();
        clearTimeout(t);
        return new Promise((res) => { t = setTimeout(() => post(payload(m)).then(() => { const n = me(); if (n) { n.last = xp; lstore.set('n8n_lb', n); } }).catch(() => {}).finally(res), force ? 0 : 1500); });
      };

      const root = $('[data-lb-join]'); if (!root) { window.__lbSync(); return; }
      const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const form = $('[data-lb-form]'); const mine = $('[data-lb-mine]'); const msg = $('[data-lb-msg]');
      const filter = $('[data-lb-filter]'); const rows = $('[data-lb-rows]'); const podium = $('[data-lb-podium]');
      const showMine = (on) => { form.hidden = on; mine.hidden = !on; };
      const load = async () => {
        const m = me();
        try {
          const r = await fetch(`/api/leaderboard?batch=${encodeURIComponent(filter.value)}&id=${m ? m.id : ''}`);
          if (!r.ok) throw new Error('no api');
          const j = await r.json();
          const keep = filter.value;
          filter.innerHTML = '<option value="">Saare students</option>' + j.batches.map((b) => `<option${b === keep ? ' selected' : ''}>${esc(b)}</option>`).join('');
          $('#lbBatches').innerHTML = j.batches.map((b) => `<option value="${esc(b)}">`).join('');
          $('[data-lb-count]').textContent = `${j.total} students`;
          const medal = ['🥇', '🥈', '🥉'];
          podium.innerHTML = j.top.slice(0, 3).map((e, i) => `<div class="lb-pod p${i + 1}"><span>${medal[i]}</span><b>${esc(e.name)}</b><em>${e.level} ${e.xp} XP</em><small>${esc(e.batch || '')}</small></div>`).join('');
          const isMe = (e, i) => j.me && j.me.rank === i + 1;
          rows.innerHTML = j.top.length ? j.top.map((e, i) => `<div class="lb-row${isMe(e, i) ? ' me' : ''}"><span>${i < 3 ? medal[i] : i + 1}</span><span><b>${esc(e.name)}</b>${e.batch ? `<small>${esc(e.batch)}</small>` : ''}</span><span>${e.level}</span><span><b>${e.xp}</b></span><span>${e.days}/25</span><span>${e.badges}</span></div>`).join('')
            + (j.me && j.me.rank > 50 ? `<div class="lb-row me"><span>${j.me.rank}</span><span><b>${esc(j.me.name)}</b><small>aap</small></span><span>${j.me.level}</span><span><b>${j.me.xp}</b></span><span>${j.me.days}/25</span><span>${j.me.badges}</span></div>` : '')
            : '<p class="lb-empty">Abhi koi nahi hai. Pehle aap join karo! 🚀</p>';
          if (m && j.me) { $('[data-lb-rank]').textContent = `#${j.me.rank}`; $('[data-lb-me-name]').textContent = j.me.name; $('[data-lb-me-xp]').textContent = `${j.me.level} ${j.me.xp} XP · ${j.me.days}/25 din${filter.value ? ' · is batch mein' : ''}`; }
        } catch (e) {
          rows.innerHTML = '<p class="lb-empty">⚠️ Leaderboard abhi load nahi hua. Internet check karke Refresh dabao.</p>';
        }
      };
      const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
      $('[data-lb-save]').addEventListener('click', async () => {
        const name = $('[data-lb-name]').value.trim(); const batch = $('[data-lb-batch]').value.trim();
        if (name.length < 2) { msg.textContent = '✋ Naam kam se kam 2 letter ka likho.'; return; }
        const m = { ...(me() || { id: rid() }), name, batch };
        try { await post(payload(m)); m.last = total(); lstore.set('n8n_lb', m); msg.textContent = ''; showMine(true); toast('🏆 Leaderboard join ho gaya!'); load(); } catch (e) { msg.textContent = `⚠️ ${e.message}`; }
      });
      $('[data-lb-edit]').addEventListener('click', () => { const m = me(); $('[data-lb-name]').value = m.name; $('[data-lb-batch]').value = m.batch; showMine(false); });
      $('[data-lb-leave]').addEventListener('click', async (ev) => {
        const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Pakka? Dobara dabao'; return; }
        const m = me(); try { await post({ id: m.id, leave: true }); } catch (e) { /* ignore */ }
        lstore.set('n8n_lb', null); delete b.dataset.sure; b.textContent = 'Leaderboard chhodo'; showMine(false); load();
      });
      filter.addEventListener('change', load);
      $('[data-lb-refresh]').addEventListener('click', load);
      showMine(!!me());
      (me() ? window.__lbSync(true) : Promise.resolve()).then(load);
    })();

    // ---- Quiz (pehli koshish save hoti hai; retry = sirf practice) ----
    $$('[data-quiz]').forEach((qz) => {
      const day = qz.dataset.quiz; const score = $('[data-score]', qz); const items = $$('.qz', qz);
      const retry = $('[data-quiz-retry]', qz); let practice = false;
      const saved = () => (lstore.get('n8n_quiz', {})[day] || {});
      const mark = (q, k) => {
        const ans = +q.dataset.ans; q.classList.add('done');
        $$('.opts button', q)[ans].classList.add('right');
        if (k !== ans) $$('.opts button', q)[k]?.classList.add('wrong');
      };
      const paintScore = () => {
        const doneQ = $$('.qz.done', qz); const right = doneQ.filter((q) => !$('.wrong', q)).length;
        const all = doneQ.length === items.length;
        score.textContent = `Score: ${right} / ${items.length}${all ? (right === items.length ? ' — Perfect! 🎉' : ' — Explanation padho, phir practice karo') : ''}${practice ? ' · practice' : ''}`;
        if (retry) retry.hidden = !all;
      };
      const sv = saved(); items.forEach((q, i) => { if (sv[i] !== undefined) mark(q, sv[i]); }); paintScore();
      items.forEach((q, i) => {
        $$('.opts button', q).forEach((b) => b.addEventListener('click', () => {
          if (q.classList.contains('done')) return;
          const k = +b.dataset.k; mark(q, k);
          if (!practice) {
            const all = lstore.get('n8n_quiz', {}); all[day] = { ...(all[day] || {}), [i]: k }; lstore.set('n8n_quiz', all);
            if (k === +q.dataset.ans) award(`quiz:${day}:${i}`, G.XP.quiz, 'Sahi jawab!');
            const s2 = all[day];
            if (Object.keys(s2).length === items.length && items.every((qq, j) => s2[j] === +qq.dataset.ans)) award(`perfect:${day}`, G.XP.perfect, `Day ${day} quiz perfect 💯`);
          }
          paintScore();
        }));
      });
      retry?.addEventListener('click', () => {
        practice = true; items.forEach((q) => { q.classList.remove('done'); $$('.opts button', q).forEach((b) => b.classList.remove('right', 'wrong')); });
        paintScore(); toast('🔁 Practice mode — XP pehli koshish ka hi rehta hai');
      });
    });

    // ---- Challenge (hint kholne par XP kam) ----
    $$('[data-chal]').forEach((c) => {
      const day = c.dataset.chal; const btn = $('[data-chal-done]', c); const tag = $('[data-chal-xp]', c);
      const used = () => (lstore.get('n8n_hints', {})[day] || []);
      const worth = () => { const u = used(); return u.includes('sol') ? G.XP.solutionXp : Math.max(G.XP.solutionXp, G.XP.challenge - u.length * G.XP.hintCost); };
      const paint = () => {
        const got = log()[`chal:${day}`]; const u = used();
        if (got !== undefined) { btn.textContent = `✓ Solved (+${got} XP)`; btn.disabled = true; btn.classList.replace('btn-primary', 'btn-ghost'); tag.textContent = '🧩 Shabaash!'; return; }
        tag.textContent = u.length ? `${u.includes('sol') ? 'Solution dekha' : `${u.length} hint`} → +${worth()} XP` : `Bina hint: +${G.XP.challenge} XP`;
      };
      $$('details', c).forEach((dt) => dt.addEventListener('toggle', () => {
        if (!dt.open || log()[`chal:${day}`] !== undefined) return;
        const id = dt.hasAttribute('data-sol') ? 'sol' : dt.dataset.hint; const all = lstore.get('n8n_hints', {});
        all[day] = [...new Set([...(all[day] || []), id])]; lstore.set('n8n_hints', all); paint();
      }));
      btn.addEventListener('click', () => { award(`chal:${day}`, worth(), `Day ${day} challenge solved`); paint(); });
      paint();
    });

    // ---- Bug Hunt ----
    $$('[data-bug]').forEach((g) => {
      const day = g.dataset.bug; const ans = +g.dataset.ans; const btns = $$('.opts button', g); const retry = $('[data-game-retry]', g);
      btns.forEach((b) => b.addEventListener('click', () => {
        if (g.classList.contains('done')) return;
        g.classList.add('done'); btns[ans].classList.add('right');
        if (+b.dataset.k !== ans) { b.classList.add('wrong'); retry.hidden = false; toast('🐞 Galti pakadna mushkil hai — fix padho, phir dobara'); }
        else award(`bug:${day}`, G.XP.game, 'Bug pakad liya! 🐞');
      }));
      retry.addEventListener('click', () => { g.classList.remove('done'); btns.forEach((b) => b.classList.remove('right', 'wrong')); retry.hidden = true; });
      if (log()[`bug:${day}`] !== undefined) { g.classList.add('done'); btns[ans].classList.add('right'); }
    });

    // ---- Flow Builder (tap karke order) ----
    $$('[data-flow]').forEach((g) => {
      const day = g.dataset.flow; const chips = $$('.fb-chip', g); const line = $('[data-fb-line]', g); const msg = $('[data-fb-msg]', g);
      let next = 0;
      const reset = () => { next = 0; line.innerHTML = ''; chips.forEach((c) => { c.disabled = false; c.classList.remove('used', 'shake'); }); g.classList.remove('won'); msg.textContent = 'Tap karke order banao. Galat tap = shuru se.'; };
      const win = () => { g.classList.add('won'); msg.textContent = '🎉 Perfect! Data isi order mein node se node jaata hai.'; };
      chips.forEach((c) => c.addEventListener('click', () => {
        if (g.classList.contains('won')) return;
        if (+c.dataset.step === next) {
          const li = document.createElement('li'); li.innerHTML = c.innerHTML; line.appendChild(li);
          c.disabled = true; c.classList.add('used'); next++;
          if (next === chips.length) { win(); award(`flow:${day}`, G.XP.game, 'Flow sahi banaya! 🧩'); }
        } else { c.classList.add('shake'); msg.textContent = `❌ "${c.querySelector('b').textContent}" abhi nahi aata. Socho: data pehle kahan se aata hai?`; setTimeout(reset, 900); }
      }));
      $('[data-fb-reset]', g).addEventListener('click', reset);
      if (log()[`flow:${day}`] !== undefined) { chips.slice().sort((a, b) => a.dataset.step - b.dataset.step).forEach((c) => { const li = document.createElement('li'); li.innerHTML = c.innerHTML; line.appendChild(li); c.disabled = true; c.classList.add('used'); }); next = chips.length; win(); }
    });

    // ---- Revision Arena ----
    const ar = $('[data-arena]');
    if (ar) {
      const bank = JSON.parse($('#arenaBank').textContent); const ROUND = 10;
      const el = (k) => $(`[data-ar-${k}]`, ar);
      let qs = [], i = 0, right = 0;
      const today = new Date().toISOString().slice(0, 10);
      const pickQs = () => {
        const done = lstore.get('n8n_done', []); const pool = done.length >= 2 ? bank.filter((q) => done.includes(q.d)) : bank;
        return [...pool].sort(() => Math.random() - 0.5).slice(0, ROUND);
      };
      const show = () => {
        const q = qs[i]; const order = q.o.map((_, k) => k).sort(() => Math.random() - 0.5);
        el('count').textContent = `Sawaal ${i + 1} / ${qs.length}`; el('day').textContent = `Day ${q.d}`; el('score').textContent = `Score: ${right}`;
        el('bar').style.width = `${(i / qs.length) * 100}%`; el('q').textContent = q.q; el('ex').textContent = ''; el('next').hidden = true;
        const box = el('opts'); box.innerHTML = '';
        order.forEach((k, j) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${String.fromCharCode(65 + j)}. ${q.o[k]}`; b.dataset.k = k; box.appendChild(b); });
        $$('button', box).forEach((b) => b.addEventListener('click', () => {
          if (box.classList.contains('done')) return; box.classList.add('done');
          $$('button', box).find((x) => +x.dataset.k === q.a).classList.add('right');
          if (+b.dataset.k === q.a) right++; else b.classList.add('wrong');
          el('score').textContent = `Score: ${right}`; el('ex').textContent = q.ex ? `💡 ${q.ex}` : '';
          el('next').hidden = false; el('next').textContent = i === qs.length - 1 ? '🏁 Result dekho' : 'Agla sawaal →';
        }));
        box.classList.remove('done');
      };
      const finish = () => {
        el('bar').style.width = '100%'; el('opts').innerHTML = ''; el('next').hidden = true; el('day').textContent = '';
        el('q').textContent = right === qs.length ? `🏆 ${right}/${qs.length} — Perfect! Aap champion ho.` : right >= qs.length * 0.7 ? `🎉 ${right}/${qs.length} — Bahut badhiya!` : `💪 ${right}/${qs.length} — Galat wale din dobara dekh lo, phir ek round aur.`;
        const got = right ? award(`arena:${today}`, right * G.XP.arena, `Arena round: ${right}/${qs.length}`) : false;
        el('ex').textContent = got || !right ? '' : 'Aaj ka XP pehle round mein mil chuka — yeh practice round tha.';
        el('start').hidden = false; el('start').textContent = '🔁 Naya round';
      };
      el('start').addEventListener('click', () => { qs = pickQs(); i = 0; right = 0; el('start').hidden = true; show(); });
      el('next').addEventListener('click', () => { i++; i < qs.length ? show() : finish(); });
    }

    // ---- Business Track: mission done ----
    $$('[data-biz-done-btn]').forEach((btn) => {
      const slug = btn.dataset.bizDoneBtn;
      const paint = () => { if (log()[`biz:${slug}`] !== undefined) { btn.textContent = '✓ Mission complete'; btn.disabled = true; btn.classList.replace('btn-primary', 'btn-ghost'); } };
      btn.addEventListener('click', () => { award(`biz:${slug}`, G.XP.project, 'Business mission complete'); paint(); });
      paint();
    });
    $$('[data-biz-card]').forEach((c) => c.classList.toggle('done', log()[`biz:${c.dataset.bizCard}`] !== undefined));

    // ---- /progress page ----
    function paintPage() {
      const card = $('[data-level-card]'); if (!card) return;
      const s = stats(); const li = levelOf(s.xp); const L = G.LEVELS[li]; const N = G.LEVELS[li + 1];
      $('[data-lvl-icon]').textContent = L.i; $('[data-lvl-name]').textContent = L.t;
      $('[data-lvl-line]').textContent = L.line;
      const pct = N ? ((s.xp - L.xp) / (N.xp - L.xp)) * 100 : 100;
      $('[data-lvl-bar]').style.width = Math.min(100, pct) + '%';
      $('[data-lvl-next]').textContent = N ? `${N.i} ${N.t} tak ${N.xp - s.xp} XP aur` : '🥷 Max level! Ab client projects lo.';
      const have = lstore.get('n8n_badges', []);
      const set = (k, v) => { const e = $(`[data-stat="${k}"]`); if (e) e.textContent = v; };
      set('xp', s.xp); set('days', s.days); set('streak', streakNow()); set('badges', have.length);
      $$('[data-lvl-row]').forEach((r) => r.classList.toggle('on', +r.dataset.lvlRow === L.xp));
      const l = log();
      $$('[data-map-day]').forEach((a) => {
        const d = a.dataset.mapDay; const ok = s.done.includes(+d);
        a.classList.toggle('done', ok);
        $('[data-map-marks]', a).textContent = (l[`perfect:${d}`] !== undefined ? '⭐' : '') + (l[`chal:${d}`] !== undefined ? '🧩' : '');
      });
      G.WORLDS.forEach((w) => {
        const n = w.days.filter((d) => s.done.includes(d)).length; const bar = $(`[data-world-bar="${w.no}"]`);
        if (bar) bar.style.width = (n / w.days.length) * 100 + '%';
        const wb = $(`[data-world-badge="${w.no}"]`); if (wb) { const ok = have.includes(`world${w.no}`); wb.textContent = ok ? '🏆' : '🔒'; wb.closest('.world').classList.toggle('cleared', ok); }
      });
      $$('[data-badge]').forEach((b) => b.classList.toggle('got', have.includes(b.dataset.badge)));
    }
    const exp = $('[data-progress-export]');
    if (exp) {
      exp.addEventListener('click', async () => {
        const data = Object.fromEntries(KEYS.map((k) => [k, lstore.get(k, null)]));
        const code = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
        try { await navigator.clipboard.writeText(code); toast('📋 Backup code copy ho gaya — WhatsApp/notes mein save kar lo'); } catch { toast('Copy nahi hua — dobara try karo'); }
      });
      const box = $('[data-import-box]');
      $('[data-progress-import]').addEventListener('click', () => { box.hidden = !box.hidden; });
      $('[data-import-go]').addEventListener('click', () => {
        try {
          const data = JSON.parse(decodeURIComponent(escape(atob($('textarea', box).value.trim()))));
          KEYS.forEach((k) => { if (data[k] !== null && data[k] !== undefined) lstore.set(k, data[k]); });
          toast('✅ Progress wapas aa gaya!'); setTimeout(() => location.reload(), 800);
        } catch { toast('⚠️ Code sahi nahi lag raha — poora copy karke dobara paste karo'); }
      });
      const rs = $('[data-progress-reset]'); let armed = false;
      rs.addEventListener('click', () => {
        if (!armed) { armed = true; rs.textContent = 'Pakka? Dobara dabao — sab mit jaayega'; setTimeout(() => { armed = false; rs.textContent = 'Sab reset karo'; }, 4000); return; }
        KEYS.forEach((k) => { try { localStorage.removeItem(k); } catch {} }); toast('Reset ho gaya'); setTimeout(() => location.reload(), 600);
      });
    }

    // Purane "Day complete" ticks ka XP bhi jod do (feature se pehle wale) — chupchaap
    const l0 = log(); let mig = false;
    lstore.get('n8n_done', []).forEach((d) => { if (l0[`lesson:${d}`] === undefined) { l0[`lesson:${d}`] = G.XP.lesson; mig = true; } });
    if (mig) lstore.set('n8n_xp', l0);
    checkBadges(true); paintHud();
  })();

  // ---------- Day 0 setup checklist ----------
  const meter = $('[data-setup-meter]');
  if (meter) {
    const boxes = $$('[data-setup-check]');
    const paint = () => {
      const ok = lstore.get('n8n_setup', []);
      boxes.forEach((c) => { c.checked = ok.includes(c.dataset.setupCheck); c.closest('.setup-item').classList.toggle('ok', c.checked); });
      meter.querySelector('span').style.width = `${(ok.length / boxes.length) * 100}%`;
      meter.querySelector('b').textContent = ok.length === boxes.length ? '🎉 Sab ready! Day 1 ke liye taiyaar' : `${ok.length} / ${boxes.length} ready`;
    };
    boxes.forEach((c) => c.addEventListener('change', () => {
      let ok = lstore.get('n8n_setup', []);
      ok = c.checked ? [...new Set([...ok, c.dataset.setupCheck])] : ok.filter((x) => x !== c.dataset.setupCheck);
      lstore.set('n8n_setup', ok); paint();
      if (window.__game && ok.length === boxes.length) window.__game.award('setup', window.__game.XP.setup, 'Setup poora');
    }));
    paint();
  }

  // ---------- Glossary popups (pehli baar aane par) ----------
  const gEl = $('#glossaryData');
  if (gEl && document.body.dataset.page === 'lesson') {
    const terms = JSON.parse(gEl.textContent).sort((a, b) => b[0].length - a[0].length);
    const seen = new Set();
    const esc2 = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b(${terms.map((t) => esc2(t[0])).join('|')})\\b`, 'i');
    const map = Object.fromEntries(terms.map(([t, d]) => [t.toLowerCase(), d]));
    const roots = $$('main .sec:not(.lesson-hero) p, main .sec .concept h3, main .obj-x summary span, main .sec-sub, main .ag-e, main .ox p');
    roots.forEach((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('a, button, code, pre, kbd, .gl-t, summary b') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
      const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach((tn) => {
        const m = tn.nodeValue.match(re); if (!m) return;
        const prevCh = tn.nodeValue[m.index - 1] || ''; if (prevCh === '$' || prevCh === '.' || prevCh === '{') return;
        const key = m[1].toLowerCase(); if (seen.has(key) || seen.size > 40) return;
        seen.add(key);
        const span = document.createElement('span');
        span.className = 'gl-t'; span.tabIndex = 0; span.textContent = m[1]; span.dataset.tip = map[key];
        const after = tn.splitText(m.index); after.nodeValue = after.nodeValue.slice(m[1].length);
        tn.parentNode.insertBefore(span, after);
      });
    });
    const tip = document.createElement('div'); tip.className = 'gl-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip);
    let cur = null;
    const show = (t) => {
      cur = t; tip.textContent = t.dataset.tip; tip.classList.add('on');
      const r = t.getBoundingClientRect(); const tw = tip.offsetWidth; const th = tip.offsetHeight;
      const left = Math.min(innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2));
      const top = r.top - th - 8 < 8 ? r.bottom + 8 : r.top - th - 8;
      tip.style.left = left + 'px'; tip.style.top = top + 'px';
    };
    const hide = () => { cur = null; tip.classList.remove('on'); };
    $$('.gl-t').forEach((t) => { t.addEventListener('mouseenter', () => show(t)); t.addEventListener('mouseleave', hide); t.addEventListener('focus', () => show(t)); t.addEventListener('blur', hide); });
    document.addEventListener('click', (e) => { const t = e.target.closest('.gl-t'); if (t) { cur === t ? hide() : show(t); } else hide(); });
    addEventListener('scroll', hide, { passive: true });
  }

  // ---------- Expression playground ----------
  const pg = $('[data-playground]');
  if (pg) {
    const S = String.prototype;
    if (!S.toTitleCase) Object.defineProperty(S, 'toTitleCase', { value() { return this.replace(/(^|\s|-)\S/g, (c) => c.toUpperCase()); } });
    if (!S.isEmail) Object.defineProperty(S, 'isEmail', { value() { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.trim()); } });
    if (!S.extractDomain) Object.defineProperty(S, 'extractDomain', { value() { const m = this.match(/@([^\s>]+)/) || this.match(/^(?:https?:\/\/)?([^/\s]+)/); return m ? m[1].toLowerCase() : ''; } });
    if (!S.isEmpty) Object.defineProperty(S, 'isEmpty', { value() { return this.trim().length === 0; } });
    const fmt = (dt, f) => { const p = (x) => String(x).padStart(2, '0'); const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return f.replace('yyyy', dt.getFullYear()).replace('LLL', M[dt.getMonth()]).replace('MM', p(dt.getMonth() + 1)).replace('dd', p(dt.getDate())).replace('HH', p(dt.getHours())).replace('mm', p(dt.getMinutes())); };
    const mkNow = (dt) => ({ toFormat: (f) => fmt(dt, f), plus: (o) => mkNow(new Date(dt.getTime() + ((o.days || 0) * 864e5) + ((o.hours || 0) * 36e5))), minus: (o) => mkNow(new Date(dt.getTime() - ((o.days || 0) * 864e5) - ((o.hours || 0) * 36e5))), toISO: () => dt.toISOString(), toString: () => dt.toISOString() });
    const ta = pg.querySelector('.pg-json'), inp = pg.querySelector('.pg-expr'), out = pg.querySelector('.pg-out');
    const run = () => {
      let data; try { data = JSON.parse(ta.value); } catch (e) { out.textContent = '⚠️ Sample data valid JSON nahi hai: ' + e.message; out.className = 'pg-out bad'; return; }
      const src = inp.value;
      try {
        const evalOne = (code) => Function('$json', '$now', '$', `"use strict"; return (${code});`)(data, mkNow(new Date()), () => ({ item: { json: data }, first: () => ({ json: data }) }));
        const parts = src.match(/{{([\s\S]+?)}}/g);
        let res;
        if (!parts) res = 'Expression {{ }} ke andar likho, jaise {{ $json.city }}';
        else if (parts.length === 1 && src.trim() === parts[0]) { const v = evalOne(parts[0].slice(2, -2)); res = typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v); }
        else res = src.replace(/{{([\s\S]+?)}}/g, (_, c) => { const v = evalOne(c); return typeof v === 'object' ? JSON.stringify(v) : String(v); });
        out.textContent = res; out.className = 'pg-out';
      } catch (e) { out.textContent = '⚠️ ' + e.message + '\n(Check karo: field ka naam sahi hai? Brackets band hain?)'; out.className = 'pg-out bad'; }
    };
    ta.addEventListener('input', run); inp.addEventListener('input', run);
    pg.querySelectorAll('[data-pg-try]').forEach((b) => b.addEventListener('click', () => { inp.value = b.dataset.pgTry; run(); }));
    run();
  }

  // ---------- Library filter ----------
  const libS = $('[data-lib-search]');
  if (libS) {
    let type = 'all', mod = 'all'; const items = $$('.lib-i'); const cnt = $('[data-lib-count]');
    const apply = () => {
      const q = libS.value.toLowerCase().trim(); let n = 0;
      items.forEach((it) => { const ok = (type === 'all' || it.dataset.type === type) && (mod === 'all' || it.dataset.mod === mod) && (!q || it.dataset.text.includes(q)); it.hidden = !ok; if (ok) n++; });
      cnt.textContent = `${n} resources dikh rahe hain`;
    };
    const grp = (sel, set) => $$(`${sel} button`).forEach((b) => b.addEventListener('click', () => { $$(`${sel} button`).forEach((x) => x.classList.remove('active')); b.classList.add('active'); set(b.dataset.v); apply(); }));
    grp('[data-lib-type]', (v) => { type = v; }); grp('[data-lib-mod]', (v) => { mod = v; });
    libS.addEventListener('input', apply); apply();
  }


  // ================= V16: LESSON TABS + STEP TRACKER =================
  const tabs = $$('.ltab[data-tab]');
  if (tabs.length) {
    const panels = $$('.tab-panel');
    const show = (k, scroll) => {
      tabs.forEach((t) => { const on = t.dataset.tab === k; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
      panels.forEach((p) => p.classList.toggle('on', p.dataset.panel === k));
      try { sessionStorage.setItem('n8n_tab', k); } catch { /* ignore */ }
      if (scroll) { const top = $('.ltabs').getBoundingClientRect().top + scrollY - 70; if (scrollY > top) scrollTo({ top, behavior: 'smooth' }); }
    };
    tabs.forEach((t) => t.addEventListener('click', () => { show(t.dataset.tab, true); history.replaceState(null, '', '#' + t.dataset.tab); }));
    // #quiz jaise purane links: sahi tab kholo, phir wahan scroll
    const openHash = () => {
      const h = decodeURIComponent(location.hash.slice(1)); if (!h) return;
      if (tabs.some((t) => t.dataset.tab === h)) return show(h, false);
      const el = document.getElementById(h); const p = el && el.closest('.tab-panel');
      if (p) { show(p.dataset.panel, false); requestAnimationFrame(() => el.scrollIntoView()); }
    };
    addEventListener('hashchange', openHash);
    let start = null; try { start = sessionStorage.getItem('n8n_tab'); } catch { /* ignore */ }
    if (location.hash) openHash(); else if (start && tabs.some((t) => t.dataset.tab === start)) show(start, false);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]'); if (!a) return;
      const el = document.getElementById(a.getAttribute('href').slice(1)); const p = el && el.closest('.tab-panel');
      if (p && !p.classList.contains('on')) show(p.dataset.panel, false);
    }, true);
  }
  $$('[data-steps]').forEach((ol) => {
    const k = 'n8n_steps_' + ol.dataset.steps; const saved = store.get(k) || {};
    const boxes = $$('input[data-step-k]', ol);
    const paint = () => {
      const d = boxes.filter((b) => b.checked).length;
      const pr = $(`[data-steps-prog="${ol.dataset.steps}"]`);
      if (pr) { $('[data-steps-done]', pr).textContent = d; $('[data-steps-bar]', pr).style.width = (d / boxes.length) * 100 + '%'; pr.classList.toggle('all', d === boxes.length); }
      boxes.forEach((b) => b.closest('li').classList.toggle('done', b.checked));
    };
    boxes.forEach((b) => { b.checked = !!saved[b.dataset.stepK]; b.addEventListener('change', () => { saved[b.dataset.stepK] = b.checked; store.set(k, saved); paint(); if (boxes.every((x) => x.checked)) toast('🎉 Saare steps ho gaye! Ab Practice tab mein quiz do.'); }); });
    paint();
  });


  // ================= V16: THEME + CTRL+K SEARCH =================
  const root = document.documentElement;
  $$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
    const on = !root.classList.contains('dark');
    root.classList.toggle('dark', on);
    try { localStorage.setItem('n8n_theme', on ? 'dark' : 'light'); } catch { /* ignore */ }
    b.textContent = on ? '☀️' : '🌙';
  }));
  $$('[data-theme-toggle]').forEach((b) => { b.textContent = root.classList.contains('dark') ? '☀️' : '🌙'; });

  const sp = $('#searchPal');
  if (sp) {
    const inp = $('input', sp); const list = $('.sp-list', sp);
    let idx = null; let hits = []; let sel = 0;
    const load = async () => { if (!idx) { try { idx = await (await fetch('/search.json')).json(); } catch { idx = []; } } };
    const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const paint = () => {
      list.innerHTML = hits.length ? hits.map((h, i) => `<a href="${escH(h.u)}" class="${i === sel ? 'on' : ''}"><span>${h.i}</span><div><b>${escH(h.t)}</b><small>${escH(h.s)}</small></div><em>${escH(h.k)}</em></a>`).join('') : '<p class="sp-empty">Kuch nahi mila 🤔 — "webhook", "day 5", "sheets", "AI agent" try karo</p>';
      const on = $('a.on', list); on && on.scrollIntoView({ block: 'nearest' });
    };
    const run = () => {
      const q = inp.value.trim().toLowerCase();
      const words = q.split(/\s+/).filter(Boolean);
      if (!words.length) hits = idx.filter((x) => x.k === 'Page' || x.k === 'Lesson').slice(0, 12);
      else {
        hits = idx.map((x) => { let sc = 0; for (const w of words) { if (!x.q.includes(w)) return null; sc += x.t.toLowerCase().includes(w) ? 3 : 1; if (x.t.toLowerCase().startsWith(w)) sc += 2; } return [sc, x]; })
          .filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 30).map((a) => a[1]);
      }
      sel = 0; paint();
    };
    const open = async () => { sp.classList.add('open'); inp.value = ''; inp.focus(); await load(); run(); };
    const close = () => sp.classList.remove('open');
    $$('[data-search-open]').forEach((b) => b.addEventListener('click', open));
    sp.addEventListener('click', (e) => { if (e.target === sp) close(); });
    inp.addEventListener('input', run);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(hits.length - 1, sel + 1); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); paint(); }
      else if (e.key === 'Enter' && hits[sel]) { location.href = hits[sel].u; close(); }
      else if (e.key === 'Escape') close();
    });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); sp.classList.contains('open') ? close() : open(); }
      else if (e.key === '/' && !e.target.matches('input, textarea, select') && !sp.classList.contains('open')) { e.preventDefault(); open(); }
    });
  }


  // ================= V16: PROJECTS + TEMPLATES FILTERS =================
  $$('[data-pj-filter]').forEach((bar) => $$('button', bar).forEach((b) => b.addEventListener('click', () => {
    $$('button', bar).forEach((x) => x.classList.toggle('on', x === b));
    $$('.pj-card').forEach((c) => { c.hidden = b.dataset.f !== 'all' && c.dataset.level !== b.dataset.f; if (!c.hidden) c.classList.add('in'); });
  })));
  const tq = $('[data-tpl-q]');
  if (tq) {
    const st = { kind: 'all', cap: 'all' };
    const apply = () => {
      const q = tq.value.trim().toLowerCase(); let n = 0;
      $$('.tpl-card').forEach((c) => {
        const ok = (st.kind === 'all' || c.dataset.kind === st.kind) && (st.cap === 'all' || c.dataset.caps.split(',').includes(st.cap)) && (!q || q.split(/\s+/).every((w) => c.dataset.q.includes(w)));
        c.hidden = !ok; if (ok) { n++; c.classList.add('in'); }
      });
      $('[data-tpl-empty]').hidden = n > 0;
    };
    [['[data-tpl-kind]', 'kind'], ['[data-tpl-cap]', 'cap']].forEach(([sel, key]) => $$(`${sel} button`).forEach((b) => b.addEventListener('click', () => {
      $$(`${sel} button`).forEach((x) => x.classList.toggle('on', x === b)); st[key] = b.dataset.f; apply();
    })));
    tq.addEventListener('input', apply);
  }


  // ================= LMS (Next.js) — locked links + progress sync =================
  const LMS = window.__LMS__;
  if (LMS) {
    const freeRe = (LMS.free || []).map((p) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'));
    const isFree = (p) => freeRe.some((r) => r.test(p));
    if (!LMS.access) {
      $$('.day-dots a, .lesson-next a, .ltab-class, a[href^="/day/"]').forEach((a) => {
        const p = ((a.getAttribute('href') || '').replace(/#.*$/, '').replace(/\/$/, '') || '/').replace(LMS.base || '', '') || '/';
        if (p.startsWith('/day/') && !isFree(p)) { a.classList.add('is-locked'); a.title = '🔒 Enroll karke kholo'; }
      });
    }
    if (LMS.user && LMS.csrf) {
      const KEY = 'n8n_lms_synced';
      const snap = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^n8n_[a-z0-9_]+$/i.test(k) && k !== KEY && k !== 'n8n_theme') o[k] = localStorage.getItem(k); } return o; };
      const url = '/api/progress?course=' + encodeURIComponent(LMS.course);
      if (LMS.track && !document.querySelector('script[src="/js/track.js"]')) { const t = document.createElement('script'); t.src = '/js/track.js'; t.defer = true; document.body.appendChild(t); }
      let last = JSON.stringify(snap());
      // Pehli baar: server wala progress merge karo (server par zyada XP ho to wahi)
      fetch(url, { credentials: 'same-origin' }).then((r) => r.json()).then((j) => {
        if (!j.ok || !j.data) return;
        const xp = (o) => { try { return Object.values(JSON.parse((o && o.n8n_xp) || '{}')).reduce((a, b) => a + (Number(b) || 0), 0); } catch { return 0; } };
        const local = snap();
        if (xp(j.data) > xp(local) || !Object.keys(local).length) {
          Object.entries(j.data).forEach(([k, v]) => localStorage.setItem(k, v));
          last = JSON.stringify(snap());
          if (!sessionStorage.getItem(KEY)) { sessionStorage.setItem(KEY, '1'); location.reload(); }
        }
      }).catch(() => {});
      const push = (beacon) => {
        const now = JSON.stringify(snap());
        if (now === last) return; last = now;
        const body = JSON.stringify({ data: JSON.parse(now) });
        fetch(url, { method: 'POST', credentials: 'same-origin', keepalive: !!beacon, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': LMS.csrf }, body }).catch(() => {});
      };
      setInterval(push, 15000);
      addEventListener('pagehide', () => push(true));
    }
  }

  // Deep-link to a node card: reveal it immediately
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); t?.classList.add('in'); }
})();
