// On-screen touch controls (DOM overlay). Shown on touch devices or with ?touch.
// Works by dispatching synthetic key events on window, so Controls, PauseMenu, DialogBox and the
// title screen all react exactly as they do to the keyboard (no changes to scenes needed).

const KEYS: Record<string, number> = {
  ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39,
  ' ': 32, e: 69, x: 88, Escape: 27,
};

const down = new Set<string>();
function fire(key: string, isDown: boolean) {
  if (isDown === down.has(key)) return;
  isDown ? down.add(key) : down.delete(key);
  const code = KEYS[key];
  window.dispatchEvent(new KeyboardEvent(isDown ? 'keydown' : 'keyup', {
    key, keyCode: code, which: code, bubbles: true, cancelable: true,
  } as KeyboardEventInit));
}

const STORE = 'pamelot.touchControls';

// Default: only on phones/tablets (coarse primary pointer) or ?touch. Touchscreen laptops no longer show the pads.
// A saved choice (toggle with the T key) overrides the default.
export function wantsTouchControls(): boolean {
  let saved: string | null = null;
  try { saved = localStorage.getItem(STORE); } catch { /* ignore */ }
  if (saved === '1') return true;
  if (saved === '0') return false;
  return new URLSearchParams(location.search).has('touch') ||
    (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
}

export function installTouchControls() {
  let visible = wantsTouchControls();
  const css = document.createElement('style');
  css.textContent = `
  html,body{touch-action:none;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
  #tc{position:fixed;inset:0;pointer-events:none;z-index:10;font-family:sans-serif}
  #tc *{touch-action:none;-webkit-tap-highlight-color:transparent}
  #tc .pad{position:absolute;left:3vmin;bottom:4vmin;width:30vmin;height:30vmin;border-radius:50%;
    background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.35);pointer-events:auto}
  #tc .nub{position:absolute;left:50%;top:50%;width:12vmin;height:12vmin;margin:-6vmin 0 0 -6vmin;border-radius:50%;
    background:rgba(255,255,255,.4);pointer-events:none}
  #tc .btn{position:absolute;width:15vmin;height:15vmin;border-radius:50%;pointer-events:auto;display:flex;
    align-items:center;justify-content:center;color:#fff;font-weight:bold;font-size:5vmin;
    background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.45)}
  #tc .btn.on{background:rgba(255,255,255,.5)}
  #tc .a{right:4vmin;bottom:10vmin} #tc .b{right:21vmin;bottom:4vmin}
  #tc .e{right:21vmin;bottom:22vmin;width:12vmin;height:12vmin;font-size:4.5vmin}
  #tc .menu{right:3vmin;top:3vmin;width:10vmin;height:10vmin;font-size:3.5vmin;border-radius:12px}
  #tc-rot{position:fixed;left:0;right:0;top:0;padding:8px;text-align:center;color:#fff;background:rgba(0,0,0,.7);
    font:14px sans-serif;z-index:11;pointer-events:none;display:none}
  @media (orientation:portrait){#tc-rot{display:block}}`;
  css.textContent += `#tc.off,#tc-rot.off{display:none!important}`;
  document.head.appendChild(css);

  const root = document.createElement('div');
  root.id = 'tc';
  root.innerHTML = `<div class="pad"><div class="nub"></div></div>
    <div class="btn a" data-k=" ">A</div><div class="btn b" data-k="x">B</div>
    <div class="btn e" data-k="e">E</div><div class="btn menu" data-k="Escape">MENU</div>`;
  document.body.appendChild(root);
  const rot = document.createElement('div');
  rot.id = 'tc-rot';
  rot.textContent = 'Rotate your phone sideways to play';
  document.body.appendChild(rot);

  // Any touch unlocks WebAudio (Phaser also listens for pointer events on the canvas, but our overlay covers it).
  const unlock = () => { document.querySelectorAll('canvas').forEach(c => c.dispatchEvent(new PointerEvent('pointerdown'))); };
  root.addEventListener('pointerdown', unlock, { passive: true });

  // Buttons: hold = key down.
  root.querySelectorAll<HTMLElement>('.btn').forEach(el => {
    const key = el.dataset.k!;
    let t0 = 0;
    // Scenes poll key state each frame, so keep a quick tap down for >= 90ms or it would be missed.
    const set = (on: boolean) => {
      el.classList.toggle('on', on);
      if (on) { t0 = performance.now(); fire(key, true); }
      else setTimeout(() => fire(key, false), Math.max(0, 90 - (performance.now() - t0)));
    };
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); set(true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => set(false));
  });

  // Joystick -> arrow keys.
  const pad = root.querySelector<HTMLElement>('.pad')!;
  const nub = root.querySelector<HTMLElement>('.nub')!;
  const release = () => {
    for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) fire(k, false);
    nub.style.transform = '';
  };
  const move = (e: PointerEvent) => {
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2, dead = max * 0.25;
    const len = Math.hypot(dx, dy) || 1, s = Math.min(len, max) / len;
    nub.style.transform = `translate(${dx * s}px,${dy * s}px)`;
    // Hold the dominant axis, plus the other when clearly diagonal.
    const ax = Math.abs(dx), ay = Math.abs(dy);
    fire('ArrowLeft', dx < -dead && ax > ay * 0.5);
    fire('ArrowRight', dx > dead && ax > ay * 0.5);
    fire('ArrowUp', dy < -dead && ay > ax * 0.5);
    fire('ArrowDown', dy > dead && ay > ax * 0.5);
  };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); move(e); });
  pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) move(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, release);

  // Release everything if the page loses focus so input never sticks.
  window.addEventListener('blur', () => { for (const k of [...down]) fire(k, false); });
  const apply = () => { root.classList.toggle('off', !visible); rot.classList.toggle('off', !visible); };
  apply();
  // T toggles the on-screen pads (saved). Physical T only; synthetic touch keys never send it.
  window.addEventListener('keydown', e => {
    if (e.key !== 't' && e.key !== 'T') return;
    visible = !visible;
    try { localStorage.setItem(STORE, visible ? '1' : '0'); } catch { /* ignore */ }
    apply();
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
}
