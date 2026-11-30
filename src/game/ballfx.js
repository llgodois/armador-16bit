// Efeito das bolas especiais da LOJA quando quicam no chão (16-bit). Usado no jogo e na prévia da loja.
import Phaser from 'phaser';

// fx = { c: [cores das faíscas], ring: cor do anel (ou null), n: quantas faíscas, up: sobem (fogo) }
export function ballFx(scene, x, y, fx, { scale = 1, depth = 2, small = false } = {}) {
  if (!fx) return;
  const n = Math.max(1, Math.round((fx.n || 6) * (small ? 0.4 : 1)));
  for (let k = 0; k < n; k++) {
    const a = Math.PI + (Math.PI * (k + Math.random())) / n; // leque para cima
    const sp = (6 + Math.random() * 8) * scale * (small ? 0.6 : 1);
    const c = fx.c[k % fx.c.length];
    const sz = (Math.random() < 0.3 ? 2 : 1) * scale;
    const p = scene.add.rectangle(x, y, sz, sz, Phaser.Display.Color.HexStringToColor(c).color).setDepth(depth);
    scene.tweens.add({
      targets: p,
      x: x + Math.cos(a) * sp * 1.6,
      y: y + Math.sin(a) * sp * (fx.up ? 1.8 : 0.9),
      alpha: 0,
      duration: 380 + Math.random() * 220,
      ease: 'Quad.easeOut',
      onComplete: () => p.destroy(),
    });
  }
  if (fx.ring && !small) {
    const g = scene.add.graphics().setDepth(depth);
    const col = Phaser.Display.Color.HexStringToColor(fx.ring).color;
    const o = { r: 2 };
    scene.tweens.add({
      targets: o,
      r: 9,
      duration: 360,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(scale, col, 1 - o.r / 10).strokeEllipse(x, y, o.r * 2 * scale, o.r * scale);
      },
      onComplete: () => g.destroy(),
    });
  }
}
