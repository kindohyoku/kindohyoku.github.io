// Edit order from the three-person task, matched against the study plan key.
const plans = {
  P08: [1, 77, 78, 79, 9, 10, 80, 12],
  P06: [1, 32, 33, 34, 7, 6],
  P01: [1, 3, 102, 5, 103, 104, 105, 11]
};
// Participant backgrounds, Table A1.
const profiles = {
  P08: ['Cinematographer', 8, '10+', 'Hand-drawn storyboards, reference images, overhead views'],
  P06: ['Film director / advertising agency', 3, '9', 'Written storyboards'],
  P01: ['Cinematographer / photographer', 6, '10+', 'Written and drawn storyboards, ShotDeck references, overhead views']
};
const gallery = document.querySelector('#storyboards');
const participants = gallery.querySelector('.scenes');
for (const id of ['P01','P06','P08']) {
  const [role,years,credits] = profiles[id];
  const button = document.createElement('button');
  button.dataset.plan = id;
  for (const value of [id,role,years+' years · '+credits+' credits']) {
    const span = document.createElement('span');
    span.textContent = value;
    button.append(span);
  }
  participants.append(button);
}
const still = gallery.querySelector('.still');
const play = gallery.querySelector('#play');
const rows = gallery.querySelector('.rows');
const pad = n => String(n).padStart(2, '0');
const asset = name=>window.media?.[name] || name;
const frame = n => asset('frames/' + n + '.webp');
const swap=document.querySelector('#raw');
let raw=false;
swap.onclick=()=>{
  raw=!raw;
  swap.setAttribute('aria-pressed',raw);
  swap.textContent=raw?'Show final frame':'Show 3D render';
  displayShot();
};
let participant, shot, timer;

function displayShot() {
  const frames = plans[participant];
  const info = 'Shot ' + pad(shot+1) + ' / ' + pad(frames.length);
  const pose=showSetup(participant, shot);
  document.querySelector('#lens').textContent=pose[7]+' mm · '+pose[5].toFixed(2)+' m high';
  still.src = raw ? asset('raw/raw'+pose[8]+'.webp') : frame(frames[shot]);

  still.alt = participant + ' · ' + info;
  gallery.querySelector('output').textContent = info;
  rows.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.shot === shot));
}
function stop() {
  clearInterval(timer);
  timer = null;
  play.textContent = '▶ Play';
}
function step(delta) {
  const n = plans[participant].length;
  shot = (shot + delta + n) % n;
  displayShot();
}
function loadPlan(id, startShot = 0) {
  participant = id;
  document.querySelector('#methods').textContent = 'Previsualization · ' + profiles[id][3];
  shot = startShot;
  gallery.querySelectorAll('[data-plan]').forEach(b => b.setAttribute('aria-pressed', b.dataset.plan === id));
  const frames = plans[id];
  const strip = document.createElement('div');
  strip.className = 'strip';
  strip.style.setProperty('--count',frames.length);
  strip.style.setProperty('--half',frames.length/2);
  frames.forEach((n,i) => {
    const b = document.createElement('button');
    b.dataset.shot = i;
    b.setAttribute('aria-label',id + ' shot ' + (i+1));
    const img = new Image();
    img.loading = "lazy";
    img.alt = '';
    img.src = frame(n);
    b.append(img);
    strip.append(b);
  });
  rows.replaceChildren(strip);
  displayShot();
}
gallery.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const playing = timer;
  stop();
  if (b.dataset.plan) loadPlan(b.dataset.plan);
  if (b.dataset.delta) step(+b.dataset.delta);
  if (b.dataset.shot !== undefined) {
    shot = +b.dataset.shot;
    displayShot();
  }
  if (b === play && !playing) {
    shot = 0;
    displayShot();
    play.textContent = 'Ⅱ Pause';
    timer = setInterval(() => shot === plans[participant].length-1 ? stop() : step(1), 2100);
  }
});
gallery.onkeydown = e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  stop();
  step(e.key === 'ArrowRight' ? 1 : -1);
};
let start;
still.ontouchstart = e => {start = e.touches[0].clientX};
still.ontouchend = e => {
  const dx = e.changedTouches[0].clientX - start;
  if (Math.abs(dx)>40) {stop();step(dx<0 ? 1 : -1)}
};
document.addEventListener('visibilitychange', () => {if (document.hidden) stop()});
loadPlan('P01');
gallery.hidden = false;
