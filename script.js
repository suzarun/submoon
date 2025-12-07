import { $, $$, clamp, rnd, get, set, calm, buzz, drag, burst, fx, play, song, toast, start } from './kit.js';
import { options, phrases } from './words.js';
start(options);

const stage = $('.stage'), moon = $('.moon'), dark = $('.shade path'), go = $('.go'), say = $('.phrase'), name = stage.dataset.name.toUpperCase();
// How much of the moon is really lit tonight, counted from the new moon of 6 January 2000.
const age = ((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 % 29.530588) / 29.530588, tonight = (1 - Math.cos(age * Math.PI * 2)) / 2;
$('.tonight').textContent = `Outside tonight it is ${Math.round(tonight * 100)}% lit.`;

let f = 0, open = false, timer;
function fill(v) {
  const was = f; f = clamp(v); const q = 1 - 2 * f;
  dark.setAttribute('d', f > .985 ? '' : `M50 0A50 50 0 0 0 50 100A${Math.abs(q) * 50} 50 0 0 ${q > 0 ? 0 : 1} 50 0Z`);
  moon.style.setProperty('--f', f); if (Math.floor(f * 12) !== Math.floor(was * 12)) { play(Math.floor(f * 12), .14); buzz(5); }
  if (f > .97 && was <= .97) { fx('bell'); buzz([12, 40, 20]); say.textContent = 'Full. Now press the moon.'; } label();
}
const label = () => (go.textContent = open ? 'Close the moon' : f > .97 ? 'Open the moon' : 'Fill the moon');
function rise(then) { clearInterval(timer); timer = setInterval(() => { fill(f + .035); if (f >= 1) { clearInterval(timer); then?.(); } }, calm() ? 1 : 32); }

function toggle() {
  if (f < .97) return rise(() => setTimeout(toggle, calm() ? 0 : 380));
  open = !open; moon.classList.toggle('open', open); moon.classList.toggle('shut', !open); stage.classList.toggle('lit', open); moon.setAttribute('aria-pressed', open); song(open); label();
  if (!open) { fx('paper'); say.textContent = 'Press it again. She has more to hear.'; return; }
  const i = get('line', 0); set('line', (i + 1) % phrases.length); say.textContent = phrases[i]; fx('win'); buzz([14, 40, 22]);
  const r = moon.getBoundingClientRect(); burst(r.x + r.width / 2, r.y + r.height / 2, ['#ffe9a6', '#ffffff', '#ffd97a', '#ff8fa3']);
  // Every time the moon opens, one more letter of her name is drawn in the stars.
  const n = get('letters', 0); if (n < name.length) { set('letters', n + 1); born = performance.now(); if (n + 1 === name.length) setTimeout(() => { shower = 40; fx('win'); toast('Look up. That is your name.'); }, 1500); }
}
let from; drag(moon, { start: () => { from = f; clearInterval(timer); }, move: ({ dx }) => { if (!open) fill(from + dx / (moon.offsetWidth * .85)); }, tap: toggle });
moon.addEventListener('click', e => { if (e.detail === 0) toggle(); }); go.onclick = toggle;
addEventListener('keydown', e => { if (open || document.querySelector('dialog')) return; if (e.key === 'ArrowRight') fill(f + .06); if (e.key === 'ArrowLeft') fill(f - .06); });

// The letters are stars joined by thin lines, on a grid 2 wide and 4 high.
const L = { P: [[0, 4, 0, 0, 1.6, .3, 1.7, 1.7, 0, 2.1]], O: [[1, 0, 0, 1.2, .1, 3, 1, 4, 1.9, 3, 2, 1.2, 1, 0]], J: [[.3, 0, 1.9, 0], [1.4, 0, 1.4, 3.2, .8, 4, 0, 3.2]], U: [[0, 0, .1, 3, 1, 4, 1.9, 3, 2, 0]], S: [[1.8, .4, .9, 0, .1, .9, 1, 1.9, 1.9, 3, 1, 4, .1, 3.5]], B: [[0, 0, 0, 4, 1.5, 3.9, 1.9, 2.9, 1.2, 2, 0, 1.9], [1.2, 2, 1.6, 1, 1.1, .1, 0, 0]], R: [[0, 4, 0, 0, 1.6, .3, 1.7, 1.6, 0, 2, 1.8, 4]], A: [[0, 4, 1, 0, 2, 4], [.4, 2.6, 1.6, 2.6]], M: [[0, 4, .1, 0, 1, 2.2, 1.9, 0, 2, 4]], I: [[1, 0, 1, 1.4, 1, 2.8, 1, 4]], H: [[0, 0, 0, 2, 0, 4], [2, 0, 2, 2, 2, 4], [0, 2, 2, 2]] };
const cv = $('.sky'), g = cv.getContext('2d'); let W, H, stars = [], shots = [], born = -9e9, shower = 0, px = 0, py = 0;
function size() { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); stars = Array.from({ length: Math.round(W * H / 5200) + 40 }, () => ({ x: rnd(0, W), y: rnd(0, H * .7), r: rnd(.4, 1.7), t: rnd(0, 6.3), z: rnd(.2, 1) })); }
addEventListener('resize', size); size(); addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; });
const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function draw(t) {
  g.clearRect(0, 0, W, H); const c = calm();
  for (const s of stars) { g.globalAlpha = .35 + .55 * Math.abs(Math.sin(t / 1400 + s.t)) * (c ? .6 : 1); g.fillStyle = '#fdf3d8'; dot(s.x - px * 14 * s.z, s.y - py * 10 * s.z, s.r); }
  const n = get('letters', 0), short = H < 560, wide = !short && W > 1000, room = short ? W * .4 : wide ? (W - moon.offsetWidth * 2) / 2 - 20 : Math.min(W - 60, 560), u = Math.min(room / (name.length * 2.8), short ? 11 : H * (wide ? .03 : .021)), w = u * (name.length * 2.8 - .8), x0 = short ? W * .76 - w / 2 : wide ? W - w - 50 : (W - w) / 2, y0 = short ? 70 : wide ? H * .2 : Math.max(108, H * .125);
  for (let i = 0; i < n; i++) {
    const k = i === n - 1 ? clamp((t - born) / 1400) : 1;
    for (const line of L[name[i]] || []) { const p = []; for (let j = 0; j < line.length; j += 2) p.push([x0 + (i * 2.8 + line[j]) * u, y0 + line[j + 1] * u]);
      const upto = Math.ceil(p.length * k); g.globalAlpha = .5; g.strokeStyle = '#ffd97a'; g.lineWidth = 1.2; g.beginPath(); p.slice(0, upto).forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
      g.fillStyle = '#fff6d8'; p.slice(0, upto).forEach(([x, y], j) => { g.globalAlpha = 1; dot(x, y, 1.9 + (c ? 0 : .7 * Math.sin(t / 500 + i + j))); }); }
  }
  if (!c && (shower > 0 || Math.random() < .0022)) { if (shower) shower--; if (Math.random() < .5) shots.push({ x: rnd(W * .1, W), y: rnd(0, H * .3), k: 0 }); }
  shots = shots.filter(s => (s.k += .025) < 1); for (const s of shots) { const x = s.x - s.k * 260, y = s.y + s.k * 130, l = g.createLinearGradient(x, y, x + 70, y - 35); l.addColorStop(0, '#fff'); l.addColorStop(1, '#fff0'); g.globalAlpha = 1 - s.k; g.strokeStyle = l; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 70, y - 35); g.stroke(); }
  // Moonlight on the water. It grows as the moon fills.
  const m = moon.offsetLeft + moon.offsetWidth / 2, y1 = H * .715; g.fillStyle = '#ffe9b8';
  for (let i = 0; i < 26; i++) { const y = y1 + i * i * .42 + i * 3; if (y > H) break; const wide = (14 + i * 6) * (.35 + f * .9) * (.7 + .3 * Math.sin((c ? 0 : t / 700) + i * 1.7)); g.globalAlpha = (.12 + .5 * f) * (1 - i / 34); g.beginPath(); g.ellipse(m + Math.sin((c ? 0 : t / 900) + i) * 6, y, wide, 1.5 + i * .1, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1; requestAnimationFrame(draw);
}
fill(clamp(tonight, .06, .8)); say.textContent = 'Drag across the moon to fill it, then press it.'; requestAnimationFrame(draw);
