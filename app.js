const byId = id => document.getElementById(id);
const cover = byId('cover');
const letter = byId('letter');
const pause = byId('pause');
const copy = byId('copy');
copy.setAttribute('aria-live', 'polite');
let page = -1;
let elapsed = 0;
let duration = 0;
let paused = false;
let lastTick = performance.now();

function render(index) {
  page = index;
  elapsed = 0;
  lastTick = performance.now();
  cover.hidden = page >= 0;
  letter.hidden = page < 0;
  if (page < 0) {
    byId('open').focus();
    return;
  }
  const message = pages[page];
  const line = document.createElement(message.startsWith('**') ? 'strong' : 'span');
  line.textContent = message.replaceAll('**', '');
  copy.replaceChildren(line);
  copy.scrollTop = 0;
  duration = Math.max(6500, message.split(/\s+/).length * 340);
  byId('count').textContent = (page + 1) + ' / ' + pages.length;
  const finished = page === pages.length - 1;
  byId('next').textContent = finished ? '↺' : '→';
  byId('next').setAttribute('aria-label', finished ? 'Đọc lại từ đầu' : 'Tới');
  pause.hidden = finished;
  byId('progress').parentElement.hidden = finished;
  byId('progress').style.transform = 'scaleX(0)';
  pause.textContent = paused ? 'Tiếp tục tự chuyển' : 'Tạm dừng tự chuyển';
}
const music = new Audio();
music.loop = true;
music.volume = 0.45;
const musicButton = byId('music');
function updateMusic() {
  musicButton.hidden = false;
  musicButton.textContent = music.paused ? '♫ Bật nhạc' : '♫ Tắt nhạc';
}
music.onloadedmetadata = updateMusic;
music.onplay = updateMusic;
music.onpause = updateMusic;
music.onerror = () => { musicButton.hidden = true; };
music.preload = 'metadata';
const musicSource = document.querySelector('meta[name="background-music"]')?.content;
if (musicSource) music.src = musicSource;
musicButton.onclick = () => music.paused ? music.play().catch(updateMusic) : music.pause();
byId('open').onclick = () => {
  if (musicSource && !music.error && music.paused) music.play().catch(() => {});
  paused = false;
  render(0);
  byId('next').focus();
};
byId('prev').onclick = () => render(page - 1);
byId('next').onclick = () => render(page === pages.length - 1 ? -1 : page + 1);
pause.onclick = () => {
  paused = !paused;
  lastTick = performance.now();
  pause.textContent = paused ? 'Tiếp tục tự chuyển' : 'Tạm dừng tự chuyển';
};
document.addEventListener('visibilitychange', () => { lastTick = performance.now(); });
setInterval(() => {
  const now = performance.now();
  if (page >= 0 && page < pages.length - 1 && !paused && !document.hidden) {
    elapsed += now - lastTick;
    byId('progress').style.transform = 'scaleX(' + Math.min(1, elapsed / duration) + ')';
    const atEnd = copy.scrollTop + copy.clientHeight >= copy.scrollHeight - 2;
    if (elapsed >= duration && atEnd) render(page + 1);
    else if (!atEnd) elapsed = Math.min(elapsed, duration - 3000);
  }
  lastTick = now;
}, 100);

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const stars = Array.from({length: 110}, () => ({
  x: Math.random(), y: Math.random(), phase: Math.random() * 6.28
}));
let width, height, frame;
function paint(time) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ffe2b4';
  for (const star of stars) {
    ctx.globalAlpha = 0.6 + 0.35 * Math.sin(time * 0.0014 + star.phase);
    const x = star.x * width, y = star.y * height;
    ctx.fillRect(x, y, 1.6, 1.6);
    if (star.phase > 5.7) {
      ctx.fillRect(x - 2, y + 0.5, 6, 0.8);
      ctx.fillRect(x + 0.5, y - 2, 0.8, 6);
    }
  }
  for (let i = 0; i < 4; i++) {
    const age = (time / 4000 + i * 0.29) % 1;
    const x = width * [0.13,0.87,0.21,0.83][i];
    const y = height * [0.22,0.35,0.74,0.77][i];
    const radius = Math.min(width * 0.26, 185) * (1 - (1-age)**3);
    ctx.strokeStyle = ['#ffda94','#ffb6b7','#fff0b5','#ffc99e'][i];
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let ray = 0; ray < 57; ray++) {
      const angle = ray * 2.4 + i;
      const r = radius * (0.58 + 0.42 * Math.abs(Math.sin(ray * 71)));
      const dx = Math.cos(angle) * r, dy = Math.sin(angle) * r;
      const drop = age * age * 32;
      ctx.moveTo(x + dx * 0.67, y + dy * 0.67 + drop * 0.6);
      ctx.lineTo(x + dx, y + dy + drop);
    }
    const brightness = (1 - age)**0.85;
    ctx.globalAlpha = brightness * 0.25;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.globalAlpha = brightness;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  if (!motion.matches) frame = requestAnimationFrame(paint);
}
function resize() {
  cancelAnimationFrame(frame);
  width = innerWidth;
  height = innerHeight;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  paint(motion.matches ? 900 : performance.now());
}
window.addEventListener('resize', resize);
motion.addEventListener('change', resize);
resize();
