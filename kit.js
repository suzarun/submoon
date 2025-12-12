// Shared by every page: saving, gestures, sound, vibration, the menu and offline use.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
export const wait = ms => new Promise(r => setTimeout(r, calm() ? 0 : ms));
export const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

// Settings and progress stay in this browser.
const KEY = document.documentElement.dataset.key, mem = { sound: true, song: true, buzz: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
try { Object.assign(mem, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* private window: start fresh */ }
export const get = (k, d) => mem[k] ?? d;
export const set = (k, v) => { mem[k] = v; try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* keep it for this visit */ } };
export const calm = () => mem.calm;
export const buzz = p => { if (mem.buzz && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); };

// Follows one finger or mouse button from press to release.
export function drag(node, { start, move, end, tap, hold }) {
  let id = null, sx, sy, lx, ly, lt, vx, vy, moved, held, t;
  node.addEventListener('pointerdown', e => {
    if (id !== null || e.button || start?.(e) === false) return;
    id = e.pointerId; sx = lx = e.clientX; sy = ly = e.clientY; lt = e.timeStamp; vx = vy = 0; moved = held = false;
    try { node.setPointerCapture(id); } catch { /* the pointer is already gone */ }
    if (hold) t = setTimeout(() => { if (!moved) { held = true; hold(e); } }, 480);
  });
  node.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const dt = Math.max(1, e.timeStamp - lt), mx = e.clientX - lx, my = e.clientY - ly;
    if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) { moved = true; clearTimeout(t); }
    vx = (vx + mx / dt) / 2; vy = (vy + my / dt) / 2; lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
    if (moved && !held) move?.({ dx: lx - sx, dy: ly - sy, mx, my, vx, vy, x: lx, y: ly, e });
  });
  const up = e => {
    if (e.pointerId !== id) return;
    id = null; clearTimeout(t); const s = { dx: e.clientX - sx, dy: e.clientY - sy, vx, vy, x: e.clientX, y: e.clientY, moved, held, e };
    if (!moved && !held && e.type === 'pointerup') tap?.(s); end?.(s);
  };
  node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
}

// Petals or hearts flying out from a point.
export function burst(x, y, colours, { n = 24, heart = false, spread = 1 } = {}) {
  if (calm()) return;
  const c = el('<canvas class="k-burst"></canvas>'), d = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'); c.width = innerWidth * d; c.height = innerHeight * d; g.scale(d, d); document.body.append(c);
  const ps = Array.from({ length: n }, () => { const a = rnd(0, 6.28), s = rnd(2, 9) * spread; return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3, r: rnd(0, 6), s: rnd(6, 13), c: pick(colours) }; });
  let k = 0; (function f() {
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vx *= .97; p.vy = p.vy * .97 + .16; p.x += p.vx; p.y += p.vy; p.r += .05;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(p.s, p.s); g.globalAlpha = clamp((110 - k) / 40); g.fillStyle = p.c; g.beginPath();
      if (heart) { g.moveTo(0, .8); g.bezierCurveTo(-1.3, 0, -.9, -1, 0, -.4); g.bezierCurveTo(.9, -1, 1.3, 0, 0, .8); } else { g.moveTo(0, .9); g.bezierCurveTo(-.8, .2, -.7, -1, 0, -.8); g.bezierCurveTo(.7, -1, .8, .2, 0, .9); }
      g.fill(); g.restore();
    }
    if (++k < 110) requestAnimationFrame(f); else c.remove();
  })();
}

// Small sounds are made here in code, so there is nothing to download.
let ac, out, noise;
function boot() {
  if (ac) return ac.resume(), true; const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
  ac = new A(); out = ac.createGain(); out.gain.value = .7; const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1; return true;
}
const env = (g, at, v, d) => { g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + d); };
const ring = (f, v = .2, d = 1, t = 0, type = 'triangle') => { const at = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; env(g, at, v, d); o.connect(g).connect(out); o.start(at); o.stop(at + d); };
const hiss = (f, to, v, d, t = 0) => { const at = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(to, at + d); env(g, at, v, d); s.connect(b).connect(g).connect(out); s.start(at, Math.random() * .4); s.stop(at + d); };
export const note = i => 262 * 2 ** ([0, 2, 4, 7, 9][((i % 5) + 5) % 5] / 12 + Math.floor(i / 5));
const FX = {
  tick: () => ring(note(9), .06, .12), tap: () => ring(note(5), .13, .4), paper: () => { hiss(1500, 4200, .16, .28); hiss(5200, 5000, .07, .12, .12); }, pull: () => { hiss(3800, 3600, .2, .1); ring(note(Math.floor(rnd(3, 10))), .22, 1, .05); },
  crack: () => { hiss(1900, 1700, .5, .07); hiss(3200, 3000, .3, .06, .05); ring(110, .4, .14, 0, 'sine'); }, bell: () => [1, 2.76, 5.4].forEach((m, i) => ring(523 * m, .16 / (i + 1), 2.6 - i * .6, 0, 'sine')),
  win: () => [2, 4, 6, 7, 9, 11].forEach((n, i) => ring(note(n), .18, 1.5, i * .1)), lub: () => ring(58, .8, .18, 0, 'sine'), dub: () => ring(46, .55, .2, 0, 'sine'), drop: () => [6, 4, 2].forEach((n, i) => ring(note(n), .1, .7, i * .1)),
};
export const fx = k => { if (mem.sound && boot()) FX[k]?.(); };
export const play = (i, v = .2) => { if (mem.sound && boot()) ring(note(i), v, 1.1); };

// The song is only fetched when it is first needed, and it fades instead of cutting.
let track, fade, want = false, cfg = {};
function level(to) { clearInterval(fade); if (!track) return; fade = setInterval(() => { track.volume = clamp(track.volume + (to > track.volume ? .06 : -.06)); if (Math.abs(track.volume - to) < .07) { track.volume = to; clearInterval(fade); if (!to) track.pause(); } }, 60); }
export function song(on, src = cfg.song, at = cfg.songAt || 0) {
  want = on; if (!on || !mem.song || !src) return level(0);
  if (!track || track.dataset.src !== src) { track?.pause(); track = new Audio(src); track.dataset.src = src; track.loop = true; track.volume = 0; if (at) track.addEventListener('loadedmetadata', () => (track.currentTime = at), { once: true }); }
  track.play().then(() => level(.75), () => {});
}
document.addEventListener('visibilitychange', () => { if (document.hidden) track?.pause(); else if (want && mem.song) track?.play().catch(() => {}); });

let tt; export function toast(text) { let t = $('.k-toast'); if (!t) { t = el('<div class="k-toast" role="status"></div>'); document.body.append(t); } t.textContent = text; requestAnimationFrame(() => t.classList.add('in')); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('in'), 3200); }

// A sheet that slides up and can be pulled back down.
export function sheet(title, body) {
  const d = el(`<dialog class="k-sheet" aria-label="${title}"><div class="k-top"><h2>${title}</h2><button type="button">Done</button></div><div class="k-body"></div></dialog>`), b = $('.k-body', d), top = $('.k-top', d);
  if (typeof body === 'string') b.innerHTML = body; else b.append(body);
  document.body.append(d); d.showModal(); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('in'))); fx('tap');
  const close = () => { d.classList.remove('in'); d.style.transform = ''; setTimeout(() => { d.close(); d.remove(); }, calm() ? 0 : 320); };
  $('button', top).onclick = close; d.addEventListener('cancel', e => { e.preventDefault(); close(); }); d.addEventListener('click', e => e.target === d && close());
  drag(top, { start: e => !e.target.closest('button'), move: ({ dy }) => { d.style.transition = 'none'; d.style.transform = `translateY(${Math.max(0, dy)}px)`; }, end: ({ dy, vy }) => { d.style.transition = ''; if (dy > 110 || vy > .7) close(); else d.style.transform = ''; } });
  return { d, b, close };
}

export async function share(text) {
  const url = document.querySelector('link[rel=canonical]')?.href || location.href;
  try { if (navigator.share) return await navigator.share({ title: document.title, text, url }); await navigator.clipboard.writeText(url); toast('Link copied'); } catch (e) { if (e.name !== 'AbortError') toast(url); }
}

let ask; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
export function start(options) {
  cfg = options; const root = document.documentElement; root.classList.toggle('calm', calm());
  const m = el('<button type="button" class="k-menu" aria-label="Menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.6"/><circle cx="8" cy="16" r="2.6"/></svg></button>');
  document.body.append(m);
  const open = () => {
    if ($('.k-sheet')) return;
    const rows = [cfg.song && ['song', 'Music'], ['sound', 'Small sounds'], navigator.vibrate && ['buzz', 'Vibration'], ['calm', 'Less movement']].filter(Boolean);
    const s = sheet('Settings', rows.map(([k, l]) => `<button type="button" class="k-row" role="switch" aria-checked="${!!mem[k]}" data-k="${k}">${l}<i></i></button>`).join('') + '<button type="button" class="k-row" data-a="how">How it works</button><button type="button" class="k-row" data-a="share">Share this page</button>' + (matchMedia('(display-mode: standalone)').matches ? '' : '<button type="button" class="k-row" data-a="install">Add to home screen</button>') + (cfg.shelf ? `<h3>${cfg.shelfTitle}</h3>` + cfg.shelf.map(([n, d, u]) => `<a class="k-row" href="${u}"><span>${n}<small>${d}</small></span></a>`).join('') : ''));
    s.b.onclick = e => {
      const r = e.target.closest('.k-row'); if (!r) return; const { k, a } = r.dataset;
      if (k) { set(k, !mem[k]); r.setAttribute('aria-checked', mem[k]); if (k === 'song') { const w = want; song(w); want = w; } root.classList.toggle('calm', calm()); fx('tap'); buzz(8); }
      if (a === 'how') { s.close(); setTimeout(how, calm() ? 0 : 340); }
      if (a === 'share') share(cfg.share);
      if (a === 'install') { if (ask) { ask.prompt(); ask = null; } else toast(/iP(hone|ad)/.test(navigator.userAgent) ? 'Tap Share, then “Add to Home Screen”' : 'Open your browser menu and choose “Install”'); }
    };
  };
  const how = () => sheet('How it works', `<ul style="padding-left:1.2rem">${cfg.how.map(h => `<li>${h}</li>`).join('')}</ul>${cfg.note ? `<p>${cfg.note}</p>` : ''}`);
  m.onclick = open; addEventListener('keydown', e => { if (e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey || $('.k-sheet')) return; if (e.key === '?') how(); if (e.key === 's') open(); if (e.key === 'm') { const w = want; set('song', !mem.song); song(w); want = w; toast(mem.song ? 'Music on' : 'Music off'); } });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
