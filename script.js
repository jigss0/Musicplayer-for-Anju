// ✏️ EDIT THESE
const CONFIG = {
  song: 'media/song.mp3',
  photo: 'media/photo.jpg',
  title: 'Our song',
  artist: 'made for you',
  caption: 'us, always',
  label: 'for you'
};

const $ = id => document.getElementById(id);
const arm = $('arm'), deck = $('deck'), rec = $('record'), btn = $('btn'), hint = $('hint');
$('title').textContent = CONFIG.title;
$('artist').textContent = CONFIG.artist;
$('caption').textContent = CONFIG.caption;
$('labelText').textContent = CONFIG.label;
$('img').src = CONFIG.photo;
$('img').onerror = () => $('photo').classList.add('empty');

const audio = new Audio(CONFIG.song);
audio.preload = 'auto';
const REST = -6, START = 10, END = 40;       // needle angles in degrees
let theta = REST, dragging = false, moved = false, onRecord = false, speed = 0, rot = 0, last = performance.now();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function setArm(t, animate) {
  arm.style.transition = animate ? 'transform .8s cubic-bezier(.3,.7,.2,1), filter .3s' : 'filter .3s';
  arm.style.transform = `rotate(${t}deg)`;
  theta = t;
}
function setUI(on) {
  btn.textContent = on ? 'Lift needle' : 'Place needle';
  btn.setAttribute('aria-pressed', on);
}
function drop(t) {
  onRecord = true; setUI(true);
  t = Math.max(t, START);
  const go = () => {
    const f = clamp((t - START) / (END - START), 0, 1);
    audio.currentTime = f < 0.04 ? 0 : f * audio.duration;
    audio.play().catch(() => { hint.textContent = 'Tap the needle once more to start the music.'; });
  };
  setArm(t, true);
  if (audio.readyState >= 1) go(); else audio.addEventListener('loadedmetadata', go, { once: true });
}
function lift() {
  onRecord = false; setUI(false);
  audio.pause();
  setArm(REST, true);
}
function angleFrom(e) {
  const r = deck.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width * .88), dy = e.clientY - (r.top + r.height * .08);
  return Math.atan2(-dx, dy) * 180 / Math.PI;
}

arm.addEventListener('pointerdown', e => {
  dragging = true; moved = false; arm.setPointerCapture(e.pointerId);
  arm.classList.add('lifted');
  if (onRecord) audio.pause();
  arm.dataset.x = e.clientX; arm.dataset.y = e.clientY;
});
arm.addEventListener('pointermove', e => {
  if (!dragging) return;
  if (Math.hypot(e.clientX - arm.dataset.x, e.clientY - arm.dataset.y) > 5) moved = true;
  if (moved) setArm(clamp(angleFrom(e), REST, END), false);
});
arm.addEventListener('pointerup', () => {
  if (!dragging) return;
  dragging = false; arm.classList.remove('lifted');
  if (!moved) return onRecord ? lift() : drop(START);
  theta >= START - 2 ? drop(theta) : lift();
});
arm.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); } });
btn.addEventListener('click', () => onRecord ? lift() : drop(START));
audio.addEventListener('ended', lift);
audio.addEventListener('error', () => { hint.textContent = 'Song not found. Put your file at ' + CONFIG.song; });

(function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const target = onRecord && !audio.paused ? 200 : 0;   // ~33 rpm
  speed += (target - speed) * Math.min(1, dt * 1.6);
  rot = (rot + speed * dt) % 360;
  rec.style.transform = `rotate(${rot}deg)`;
  if (onRecord && !dragging && audio.duration && !audio.paused)
    setArm(START + (END - START) * audio.currentTime / audio.duration, false);
  requestAnimationFrame(frame);
})(last);
