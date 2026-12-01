// Bramwell Motion — stage. Loads a project scene and exposes
// window.renderFrame(t) / window.grab(type) to the renderer.
// URL params: scene=/p/scene.js  scale=0.5  guides=1  alpha=1
const q = new URLSearchParams(location.search);
const scale = Number(q.get('scale') || 1), guides = q.get('guides') === '1', alpha = q.get('alpha') === '1';
globalThis.__BRAMWELL_ALPHA = alpha;

async function fonts() {
  const list = [
    ['Newsreader', '/brand/fonts/Newsreader.ttf', { weight: '200 800' }],
    ['Newsreader', '/brand/fonts/Newsreader-Italic.ttf', { weight: '200 800', style: 'italic' }],
    ['Inter', '/brand/fonts/Inter.ttf', { weight: '100 900' }],
  ];
  for (const [fam, url, d] of list) { const f = new FontFace(fam, `url(${url})`, d); await f.load(); document.fonts.add(f); }
  await document.fonts.ready;
}

export async function loadImage(src) {
  const img = new Image(); img.src = src; await img.decode(); return img;
}

(async () => {
  try {
    await fonts();
    // optional per-project customisation: bramwell.config.json (+ its extend.js)
    const res = await fetch('/p/bramwell.config.json').catch(() => null);
    if (res && res.ok) { const { applyConfig } = await import('./lib/config.js'); await applyConfig(await res.json()); }
    const scene = await import(q.get('scene') || '/p/scene.js');
    const { W = 1080, H = 1920 } = scene.meta || {};
    const cv = document.getElementById('c');
    cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    const ctx = cv.getContext('2d', { alpha: true });
    const env = { W, H, scale, alpha, loadImage, images: {} };
    if (scene.init) await scene.init(env);
    const { guides: drawGuides } = await import('./lib/brand.js');
    window.renderFrame = (t) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      scene.draw(ctx, t, env);
      if (guides) { ctx.setTransform(scale, 0, 0, scale, 0, 0); drawGuides(ctx, { W, H }); }
    };
    window.grab = (type = 'image/png') => cv.toDataURL(type, 0.95);
    window.__meta = scene.meta;
    window.__cues = () => (scene.cues ? scene.cues() : []);
    window.__sound = scene.sound || null;
    window.__ready = true;
  } catch (e) { window.__error = String(e && e.stack || e); console.error(e); }
})();
