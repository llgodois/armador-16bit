// =====================================================================
//  ANIMAÇÕES DO VERDE (16-bit): o que aparece no aro quando você acerta no VERDE.
//  Ficam na LOJA, categoria "ANIMACAO DO VERDE" (como as skins: uma em uso de cada vez).
//  5 compradas com moedas e 5 liberadas por metas de verdes do SEU armador:
//    profile.team_best["@verdes"]      = verdes no total (todas as partidas)
//    profile.team_best["@verdes_max"]  = mais verdes numa partida só
//  playGreenFx(cena, id, x, y, { scale, depth }) desenha a animação centrada no aro.
// =====================================================================

const K = 1000;

// n = número fixo (é o que fica salvo como "em uso": nunca renumerar)
export const GREEN_FX = [
  { id: 'verde_fogos', n: 1, name: 'VERDE: FOGOS DE ARTIFICIO', price: 10 * K, fx: 'fogos' },
  { id: 'verde_grana', n: 2, name: 'VERDE: CHUVA DE DINHEIRO', price: 20 * K, fx: 'grana' },
  { id: 'verde_raio', n: 3, name: 'VERDE: RAIO', price: 30 * K, fx: 'raio' },
  { id: 'verde_chamas', n: 4, name: 'VERDE: ARREMESSO EM CHAMAS', price: 40 * K, fx: 'chamas' },
  { id: 'verde_confete', n: 5, name: 'VERDE: CONFETE DE CAMPEAO', price: 50 * K, fx: 'confete' },
  { id: 'verde_estrelas', n: 6, name: 'VERDE: CHUVA DE ESTRELAS', price: 0, fx: 'estrelas', goal: { best: 20 } },
  { id: 'verde_gelo', n: 7, name: 'VERDE: SANGUE FRIO (GELO)', price: 0, fx: 'gelo', goal: { total: 200 } },
  { id: 'verde_arcoiris', n: 8, name: 'VERDE: ARCO-IRIS', price: 0, fx: 'arcoiris', goal: { total: 300 } },
  { id: 'verde_coroa', n: 9, name: 'VERDE: COROA DE OURO', price: 0, fx: 'coroa', goal: { best: 50 } },
  { id: 'verde_galaxia', n: 10, name: 'VERDE: GALAXIA', price: 0, fx: 'galaxia', goal: { total: 500 } },
];

export const greenTotal = (p) => ((p && p.team_best) || {})['@verdes'] || 0;
export const greenBest = (p) => ((p && p.team_best) || {})['@verdes_max'] || 0;
export const goalReached = (p, g) => (g.best ? greenBest(p) >= g.best : greenTotal(p) >= g.total);
export const goalText = (p, g) =>
  g.best ? `META: ${g.best} VERDES NUMA PARTIDA (SEU RECORDE ${greenBest(p)})` : `META: ${g.total} VERDES NO TOTAL (VOCE TEM ${greenTotal(p)})`;

// ao fim da partida: soma os verdes do seu armador no perfil. Retorna as animações liberadas agora.
export function addGreens(p, n) {
  if (!p || !n) return [];
  const before = GREEN_FX.filter((s) => s.goal && goalReached(p, s.goal));
  const t = { ...(p.team_best || {}) };
  t['@verdes'] = (t['@verdes'] || 0) + n;
  t['@verdes_max'] = Math.max(t['@verdes_max'] || 0, n);
  p.team_best = t;
  return GREEN_FX.filter((s) => s.goal && goalReached(p, s.goal) && !before.includes(s));
}

// ------------------------------------------------------------------ desenho
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// partícula simples que sai de (x, y), anda (dx, dy) e some
function bit(sc, x, y, o) {
  const s = o.scale;
  const obj =
    o.shape === 'star'
      ? sc.add.star(x, y, 5, 2 * s * (o.size || 1), 4.5 * s * (o.size || 1), o.color)
      : o.shape === 'rect'
      ? sc.add.rectangle(x, y, (o.w || 3) * s, (o.h || 3) * s, o.color)
      : sc.add.circle(x, y, (o.r || 1.6) * s, o.color);
  obj.setDepth(o.depth).setAlpha(o.alpha ?? 1);
  sc.tweens.add({
    targets: obj,
    x: x + o.dx * s,
    y: y + o.dy * s,
    angle: o.spin || 0,
    alpha: 0,
    scale: o.endScale ?? 1,
    duration: o.dur,
    delay: o.delay || 0,
    ease: o.ease || 'Quad.easeOut',
    onComplete: () => obj.destroy(),
  });
  return obj;
}

const FX = {
  // 3 estouros coloridos em volta do aro
  fogos(sc, x, y, s, d) {
    [[-14, -18, 0], [16, -24, 160], [0, -34, 320]].forEach(([ox, oy, delay]) => {
      const c = pick([0xff5a4d, 0xffe14d, 0x6fa0ff, 0xff6bd5, 0x6dff6d]);
      sc.time.delayedCall(delay, () => {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          bit(sc, x + ox * s, y + oy * s, { scale: s, depth: d, color: c, r: 1.3, dx: Math.cos(a) * 16, dy: Math.sin(a) * 16 + 4, dur: 650 });
        }
        const core = sc.add.circle(x + ox * s, y + oy * s, 3 * s, 0xffffff).setDepth(d);
        sc.tweens.add({ targets: core, scale: 2.5, alpha: 0, duration: 260, onComplete: () => core.destroy() });
      });
    });
  },
  // notas verdes caindo e girando
  grana(sc, x, y, s, d) {
    for (let i = 0; i < 18; i++) {
      bit(sc, x + rnd(-30, 30) * s, y - rnd(30, 50) * s, {
        scale: s, depth: d, shape: 'rect', w: 7, h: 4, color: pick([0x3fae4a, 0x6dff6d, 0x2e8a3a]), dx: rnd(-8, 8), dy: rnd(40, 60), spin: rnd(-300, 300), dur: rnd(900, 1300), delay: i * 30, ease: 'Sine.easeIn',
      });
    }
    const t = sc.add.text(x, y - 22 * s, '$', { fontFamily: 'monospace', fontSize: `${Math.round(12 * s)}px`, color: '#6dff6d' }).setOrigin(0.5).setDepth(d);
    sc.tweens.add({ targets: t, y: t.y - 14 * s, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  },
  // raio em zigue-zague caindo no aro + clarão
  raio(sc, x, y, s, d) {
    const g = sc.add.graphics().setDepth(d);
    const pts = [[x + rnd(-10, 10) * s, y - 70 * s]];
    for (let i = 1; i <= 6; i++) pts.push([x + rnd(-9, 9) * s * (1 - i / 7), y - 70 * s + (70 * s * i) / 6]);
    const draw = (w, c, a) => {
      g.lineStyle(w * s, c, a);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (const [px, py] of pts.slice(1)) g.lineTo(px, py);
      g.strokePath();
    };
    draw(5, 0x6fa0ff, 0.5);
    draw(2, 0xffffff, 1);
    sc.tweens.add({ targets: g, alpha: 0, duration: 420, delay: 120, onComplete: () => g.destroy() });
    const ring = sc.add.circle(x, y + 2 * s, 10 * s, 0xb8d4ff, 0.6).setDepth(d);
    sc.tweens.add({ targets: ring, scale: 2.6, alpha: 0, duration: 500, onComplete: () => ring.destroy() });
    for (let i = 0; i < 10; i++) bit(sc, x, y, { scale: s, depth: d, color: 0xffffff, r: 1, dx: rnd(-22, 22), dy: rnd(-16, 10), dur: 380 });
  },
  // labaredas subindo do aro
  chamas(sc, x, y, s, d) {
    for (let i = 0; i < 26; i++) {
      bit(sc, x + rnd(-12, 12) * s, y + rnd(-2, 4) * s, {
        scale: s, depth: d, color: pick([0xff3b1f, 0xff8a1f, 0xffd23a]), r: rnd(1.6, 3), dx: rnd(-5, 5), dy: -rnd(22, 42), endScale: 0.3, dur: rnd(500, 900), delay: i * 18,
      });
    }
  },
  // confete colorido explodindo para cima e caindo
  confete(sc, x, y, s, d) {
    for (let i = 0; i < 34; i++) {
      bit(sc, x, y - 4 * s, {
        scale: s, depth: d, shape: 'rect', w: 2, h: 3, color: pick([0xff5a4d, 0xffe14d, 0x6fa0ff, 0xff6bd5, 0x6dff6d, 0xffffff]), dx: rnd(-34, 34), dy: rnd(-40, 10), spin: rnd(-400, 400), dur: rnd(800, 1200), ease: 'Cubic.easeOut',
      });
    }
  },
  // estrelas douradas em leque
  estrelas(sc, x, y, s, d) {
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.32;
      bit(sc, x, y, { scale: s, depth: d, shape: 'star', size: rnd(0.8, 1.3), color: pick([0xffe14d, 0xfff2b0]), dx: Math.cos(a) * 34, dy: Math.sin(a) * 34, spin: 180, dur: 850, delay: i * 25 });
    }
  },
  // anel de gelo + flocos
  gelo(sc, x, y, s, d) {
    const ring = sc.add.circle(x, y + 2 * s, 8 * s).setStrokeStyle(2 * s, 0x9ee6ff).setDepth(d);
    sc.tweens.add({ targets: ring, scale: 3, alpha: 0, duration: 700, onComplete: () => ring.destroy() });
    const frost = sc.add.circle(x, y + 2 * s, 12 * s, 0xdff6ff, 0.55).setDepth(d);
    sc.tweens.add({ targets: frost, alpha: 0, duration: 900, onComplete: () => frost.destroy() });
    for (let i = 0; i < 14; i++) {
      bit(sc, x + rnd(-20, 20) * s, y - rnd(10, 30) * s, { scale: s, depth: d, shape: 'star', size: 0.5, color: 0xffffff, dx: rnd(-4, 4), dy: rnd(14, 26), spin: 90, dur: 1000, delay: i * 40, ease: 'Sine.easeIn' });
    }
  },
  // arco colorido por cima do aro
  arcoiris(sc, x, y, s, d) {
    const cols = [0xff3b3b, 0xff9a1f, 0xffe14d, 0x6dff6d, 0x3ad6ff, 0x6f6bff, 0xc46bff];
    cols.forEach((c, i) => {
      const g = sc.add.graphics().setDepth(d);
      g.lineStyle(2 * s, c, 1);
      g.beginPath();
      g.arc(x, y + 4 * s, (34 - i * 2.2) * s, Math.PI, 0, false);
      g.strokePath();
      g.setAlpha(0);
      sc.tweens.add({ targets: g, alpha: 1, duration: 160, delay: i * 40, yoyo: true, hold: 420, onComplete: () => g.destroy() });
    });
  },
  // coroa dourada subindo + brilhos
  coroa(sc, x, y, s, d) {
    const g = sc.add.graphics().setDepth(d);
    g.fillStyle(0xe8b923, 1);
    g.fillPoints(
      [
        { x: -9, y: 4 }, { x: -9, y: -4 }, { x: -5, y: 0 }, { x: 0, y: -7 }, { x: 5, y: 0 }, { x: 9, y: -4 }, { x: 9, y: 4 },
      ].map((p) => ({ x: p.x * s, y: p.y * s })),
      true,
    );
    g.fillStyle(0xff5a4d, 1).fillCircle(0, -1 * s, 1.4 * s);
    g.setPosition(x, y - 8 * s);
    sc.tweens.add({ targets: g, y: y - 34 * s, duration: 700, ease: 'Back.easeOut' });
    sc.tweens.add({ targets: g, alpha: 0, duration: 300, delay: 900, onComplete: () => g.destroy() });
    for (let i = 0; i < 12; i++) bit(sc, x + rnd(-16, 16) * s, y - rnd(20, 40) * s, { scale: s, depth: d, shape: 'star', size: 0.45, color: 0xfff2b0, dx: 0, dy: -6, spin: 180, dur: 600, delay: 200 + i * 50 });
  },
  // espiral roxa girando para dentro do aro
  galaxia(sc, x, y, s, d) {
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 4;
      const r = 36 - i;
      const dot = sc.add.circle(x + Math.cos(a) * r * s, y + Math.sin(a) * r * 0.6 * s, rnd(1, 2) * s, pick([0xc46bff, 0x6f6bff, 0xffffff, 0xff6bd5])).setDepth(d).setAlpha(0);
      sc.tweens.add({ targets: dot, alpha: 1, duration: 120, delay: i * 18 });
      sc.tweens.add({ targets: dot, x, y, scale: 0.2, duration: 520, delay: 300 + i * 12, ease: 'Cubic.easeIn', onComplete: () => dot.destroy() });
    }
    sc.time.delayedCall(820, () => {
      const burst = sc.add.circle(x, y, 6 * s, 0xc46bff, 0.8).setDepth(d);
      sc.tweens.add({ targets: burst, scale: 4, alpha: 0, duration: 450, onComplete: () => burst.destroy() });
    });
  },
};

export function playGreenFx(sc, fx, x, y, { scale = 1, depth = 3500 } = {}) {
  const f = FX[fx];
  if (f) f(sc, x, y, scale, depth);
}
