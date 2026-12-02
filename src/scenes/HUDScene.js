import Phaser from 'phaser';
import { GAME, STAMINA, VIEW, THREE, PAINT, BASKET } from '../config.js';
import { SLOTS, BASE_SLOTS, ROLES } from '../plays/index.js';
import { teamHudColor } from '../data/teams.js';
import { letterGrade } from '../data/reads.js';
import PixelText from '../ui/PixelText.js';
import { THEME } from '../ui/theme.js';
import { formationById } from '../ai/MotionOffense.js';
import { sfx } from '../audio/sfx.js';

// HUD em cena paralela. Lê o estado da GameScene; só mostra o essencial
// (controles ficam no menu de pausa / título).
export default class HUDScene extends Phaser.Scene {
  constructor() {
    super('HUD');
  }

  init(data) {
    this.gs = data.game;
  }

  create() {
    const W = VIEW.W;
    const H = VIEW.H;
    const gs = this.gs;
    const panel = this.add.graphics();
    const box = (x, y, w, h) => {
      panel.fillStyle(0x10101a, 0.82).fillRect(x, y, w, h);
      panel.lineStyle(1, 0x3a3352, 1).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    };

    // Placar com setinha de posse
    box(4, 4, 104, 24);
    this.homeArrow = new PixelText(this, 8, 8, '>', { color: 0xffe14d });
    this.awayArrow = new PixelText(this, 8, 17, '>', { color: 0xffe14d });
    // (16-bit, Sobrevivência: no lugar do placar, os pontos de ranking vindos de cestas e de assistências)
    this.survSplit = gs.survival && !THEME.modern;
    // (TEMPO: só os pontos, numa linha só)
    const tm = this.survSplit && gs.survTime;
    new PixelText(this, 15, tm ? 12 : 8, this.survSplit ? (gs.survCoach ? 'JOGADAS' : gs.survTime ? 'PONTOS' : 'CESTAS') : gs.homeTeam.name, { color: this.survSplit ? 0x6dff6d : teamHudColor(gs.homeTeam) });
    new PixelText(this, 15, 17, tm ? '' : this.survSplit ? (gs.survCoach ? 'POSSES' : 'ASSISTENCIAS') : gs.awayTeam.name, { color: this.survSplit ? 0x6fa0ff : teamHudColor(gs.awayTeam) });
    this.homeScore = new PixelText(this, 103, tm ? 12 : 8, '0', { origin: [1, 0] });
    this.awayScore = new PixelText(this, 103, 17, '0', { origin: [1, 0] });
    if (tm) this.awayScore.setVisible(false);
    // tema moderno (versão 3D): faixa com a cor de cada time, estilo placar de TV
    if (THEME.modern) {
      panel.fillStyle(Phaser.Display.Color.HexStringToColor(gs.homeTeam.colors.jersey).color, 1).fillRect(4, 6, 2, 9);
      panel.fillStyle(Phaser.Display.Color.HexStringToColor(gs.awayTeam.colors.jersey).color, 1).fillRect(4, 16, 2, 9);
    }

    box(112, 4, 36, 24);
    this.clock = new PixelText(this, 130, 9, '24', { scale: 2, origin: [0.5, 0], color: 0xffe14d });

    // Relógio de jogo (modo por tempo) / faltas
    box(152, 4, 60, 24);
    // (TEMPO: só o relógio, grande)
    this.gameClock = tm ? new PixelText(this, 182, 9, '', { scale: 2, origin: [0.5, 0], color: 0xffe14d }) : new PixelText(this, 182, 8, '', { origin: [0.5, 0], color: 0xffffff });
    this.foulText = new PixelText(this, 182, 17, '', { origin: [0.5, 0], color: 0xb8b0d0 });

    box(W - 130, 4, 126, 24);
    this.modeText = new PixelText(this, W - 125, 8, '');
    this.goalText = new PixelText(this, W - 9, 8, `A ${GAME.targetScore}`, { origin: [1, 0], color: 0x7a7290 });
    this.statText = new PixelText(this, W - 9, 17, '', { origin: [1, 0], color: 0xb8b0d0 });

    box(4, H - 20, 86, 16);
    new PixelText(this, 8, H - 16, 'GAS', { color: 0xb8b0d0 });
    this.stamBar = this.add.graphics();

    // versão 3D: painel da direita mais largo (nome do armador + estilo)
    const bw = THEME.modern ? 148 : 108;
    box(94, H - 20, W - bw - 102, 16);
    this.playText = new PixelText(this, 94 + (W - bw - 102) / 2, H - 16, '', { origin: [0.5, 0] });

    box(W - bw - 4, H - 20, bw, 16);
    this.buildText = new PixelText(this, W - 4 - bw / 2, H - 16, '', { origin: [0.5, 0] });

    // Faixa grande (início/fim) e aviso rápido (cesta, roubo...)
    this.bannerBg = this.add.graphics().setDepth(10);
    this.bannerTitle = new PixelText(this, W / 2, 116, '', { scale: 2, origin: 0.5, depth: 11 });
    this.bannerSub = new PixelText(this, W / 2, 136, '', { origin: 0.5, depth: 11, color: 0xd8d0ee });
    this.hideBanner();
    this.toastBg = this.add.graphics().setDepth(10);
    this.toast = new PixelText(this, W / 2, 40, '', { origin: 0.5, depth: 11 });
    this.toast.setVisible(false);

    // Narração (faixa de "transmissão" logo acima do rodapé)
    this.narrBg = this.add.graphics().setDepth(10);
    this.narr = new PixelText(this, W / 2, H - 34, '', { origin: 0.5, depth: 11, color: 0xffe14d });
    this.narr.setVisible(false);
    this.onNarrate = (text) => {
      this.narr.setText(text).setVisible(true);
      const w = this.narr.width + 16;
      this.narrBg.clear().fillStyle(0x10101a, 0.85).fillRect(Math.round(W / 2 - w / 2), H - 41, Math.round(w), 14);
      this.narrBg.fillStyle(0xffe14d, 1).fillRect(Math.round(W / 2 - w / 2), H - 41, 2, 14);
      if (this.narrTimer) this.narrTimer.remove();
      this.narrTimer = this.time.delayedCall(2200, () => {
        this.narr.setVisible(false);
        this.narrBg.clear();
      });
    };

    this.onBanner = (title, sub, color, seconds) => this.showBanner(title, sub, color, seconds);
    this.onToast = (text, color) => this.showToast(text, color);
    gs.events.on('banner', this.onBanner);
    gs.events.on('toast', this.onToast);
    gs.events.on('narrate', this.onNarrate);
    gs.events.on('contestHud', (t) => (this.contestText = t));
    this.onCoachBoard = (b) => this.showCoachBoard(b);
    gs.events.on('coachBoard', this.onCoachBoard);
    this.events.once('shutdown', () => {
      gs.events.off('coachBoard', this.onCoachBoard);
      gs.events.off('banner', this.onBanner);
      gs.events.off('toast', this.onToast);
      gs.events.off('narrate', this.onNarrate);
    });
    this.input.keyboard.on('keydown-M', () => sfx.toggleMute());
  }

  // TREINADOR: quadro do técnico antes da posse (a jogada em mini quadra, o finalizador piscando)
  showCoachBoard(b) {
    this.hideCoachBoard();
    const RC = { PG: 0xffe14d, SG: 0x6fa0ff, SF: 0x6dff6d, PF: 0xff9a4d, C: 0xff6bd5 };
    const PW = 236;
    const PH = 170;
    const X = Math.round(VIEW.W / 2 - PW / 2);
    const Y = 44;
    const g = this.add.graphics().setDepth(900);
    const objs = [g];
    // prancheta
    g.fillStyle(0x10101a, 0.92).fillRect(X, Y, PW, PH);
    g.fillStyle(0x6dff6d, 1).fillRect(X, Y, PW, 1).fillRect(X, Y + PH - 1, PW, 1).fillRect(X, Y, 1, PH).fillRect(X + PW - 1, Y, 1, PH);
    const T = (x, y, t, o = {}) => objs.push(new PixelText(this, x, y, t, { depth: 901, ...o }));
    T(VIEW.W / 2, Y + 5, 'QUADRO DO TECNICO', { origin: [0.5, 0], color: 0x6dff6d });
    T(VIEW.W / 2, Y + 15, `${b.def.name.toUpperCase()}   -   ${b.title}`.slice(0, 44), { origin: [0.5, 0], color: 0xd8d0ee });
    // mini quadra (como no playbook)
    const S = 0.6;
    const X0 = Math.round(VIEW.W / 2 - (340 * S) / 2);
    const Y0 = Y + 27;
    const map = (p) => ({ x: X0 + (p.x - 70) * S, y: Y0 + (p.y - 36) * S * 0.85 });
    const W = 340 * S;
    const H = 226 * S * 0.85;
    g.fillStyle(0x2a2a3a, 1).fillRect(X0, Y0, W, H);
    g.lineStyle(1, 0xf3efe6, 0.8).strokeRect(X0 + 0.5, Y0 + 0.5, W - 1, H - 1);
    const pa = map({ x: PAINT.left, y: PAINT.top });
    const pb = map({ x: PAINT.right, y: PAINT.bottom });
    g.lineStyle(1, 0xf3efe6, 0.8).strokeRect(pa.x, pa.y, pb.x - pa.x, pb.y - pa.y);
    const arc = [];
    for (let a = 0; a <= 180; a += 6) {
      const r = (a * Math.PI) / 180;
      arc.push(map({ x: BASKET.x + Math.cos(r) * THREE.rx, y: BASKET.y + Math.sin(r) * THREE.ry }));
    }
    g.strokePoints(arc);
    const bk = map(BASKET);
    g.fillStyle(0xe8551c, 1).fillCircle(bk.x, bk.y, 2);
    const pos = {};
    for (const r of ROLES) pos[r] = map(SLOTS[BASE_SLOTS[r]]);
    pos.PG = map({ x: 296, y: 216 });
    for (const r of ROLES) g.fillStyle(RC[r], 0.5).fillCircle(pos[r].x, pos[r].y, 1.5);
    const resolve = (s) => (typeof s === 'string' ? SLOTS[s] : typeof s === 'function' ? s.preview : s);
    for (const ph of b.def.phases) {
      const screens = [].concat(ph.screen || []);
      for (const [role, spot] of Object.entries(ph.spots || {})) {
        const pt = resolve(spot);
        if (!pt || !pos[role]) continue;
        const to = map(pt);
        const from = pos[role];
        const fin = role === b.role;
        g.lineStyle(fin ? 2 : 1, RC[role], fin ? 1 : 0.55).lineBetween(from.x, from.y, to.x, to.y);
        g.fillStyle(RC[role], fin ? 1 : 0.7);
        if (screens.includes(role)) g.fillRect(to.x - 2, to.y - 2, 5, 5);
        else g.fillCircle(to.x, to.y, 1.5);
        pos[role] = to;
      }
    }
    for (const r of ROLES) {
      const p = pos[r];
      const fin = r === b.role;
      T(Math.round(p.x + 3), Math.round(p.y - 9), r, { color: fin ? 0xffffff : RC[r] });
    }
    // o finalizador pisca no fim da jogada
    const fp = pos[b.role] || pos.PG;
    const ring = this.add.graphics().setDepth(902);
    ring.lineStyle(1, 0xffffff, 1).strokeCircle(fp.x, fp.y, 5);
    objs.push(ring);
    this.tweens.add({ targets: ring, alpha: 0.15, duration: 220, yoyo: true, repeat: -1 });
    T(VIEW.W / 2, Y + PH - 14, b.line.slice(0, 44), { origin: [0.5, 0], color: 0x6dff6d });
    this.coachBoardObjs = objs;
    this.coachBoardTimer = this.time.delayedCall(Math.round((b.seconds || 2.4) * 1000), () => this.hideCoachBoard());
  }
  hideCoachBoard() {
    if (this.coachBoardTimer) this.coachBoardTimer.remove();
    this.coachBoardTimer = null;
    if (this.coachBoardObjs) this.tweens.killTweensOf(this.coachBoardObjs.filter((o) => o && o.scene));
    for (const o of this.coachBoardObjs || []) if (o) o.destroy();
    this.coachBoardObjs = null;
  }

  showBanner(title, sub, color = 0xffffff, seconds = 1.5) {
    const W = VIEW.W;
    this.bannerBg.clear();
    this.bannerBg.fillStyle(0x10101a, 0.78).fillRect(0, 102, W, 44);
    this.bannerBg.fillStyle(color, 1).fillRect(0, 102, W, 1).fillRect(0, 145, W, 1);
    this.bannerTitle.setText(title).setColor(color).setVisible(true);
    this.bannerSub.setText(sub || '').setVisible(true);
    if (this.bannerTimer) this.bannerTimer.remove();
    this.bannerTimer = this.time.delayedCall(seconds * 1000 - 60, () => this.hideBanner());
  }

  hideBanner() {
    this.bannerBg.clear();
    this.bannerTitle.setVisible(false);
    this.bannerSub.setVisible(false);
  }

  // fila de avisos: cada aviso fica pelo menos 1,2 s antes do próximo (a dica do técnico não some na hora)
  showToast(text, color = 0xffffff) {
    const now = this.time.now;
    if (this.toast.visible && now - (this.toastAt || 0) < 1200) {
      this.toastQueue = (this.toastQueue || []).filter((q) => q.text !== text).slice(-2);
      this.toastQueue.push({ text, color });
      if (!this.queueTimer) this.queueTimer = this.time.delayedCall(1200 - (now - this.toastAt), () => this.nextToast());
      return;
    }
    this.toastAt = now;
    this.drawToast(text, color);
  }

  nextToast() {
    this.queueTimer = null;
    const q = (this.toastQueue || []).shift();
    if (q) {
      this.toastAt = this.time.now;
      this.drawToast(q.text, q.color);
      if (this.toastQueue.length) this.queueTimer = this.time.delayedCall(1200, () => this.nextToast());
    }
  }

  drawToast(text, color = 0xffffff) {
    // tempo para ler: textos longos (dica do técnico, lições) ficam mais na tela
    const dur = Math.max(1400, String(text).length * 75);
    this.toast.setText(text).setColor(color).setVisible(true);
    // aviso mais largo que a tela: mostra até onde cabe e o resto vira o próximo aviso
    const str = String(text);
    if (this.toast.width + 12 > VIEW.W - 8 && str.length > 8) {
      const fit = Math.floor(str.length * ((VIEW.W - 20) / (this.toast.width + 12)));
      let cut = Math.max(str.lastIndexOf(', ', fit), str.lastIndexOf(' ', fit));
      if (cut < fit / 2) cut = fit;
      const rest = str.slice(cut).replace(/^[, ]+/, '');
      this.toast.setText(str.slice(0, cut));
      if (rest) {
        this.toastQueue = [{ text: rest, color }, ...(this.toastQueue || [])];
        if (this.queueTimer) this.queueTimer.remove();
        this.queueTimer = this.time.delayedCall(Math.max(1400, cut * 75), () => this.nextToast());
      }
    }
    const w = this.toast.width + 12;
    this.toastBg.clear();
    this.toastBg.fillStyle(0x10101a, 0.8).fillRect(Math.round(VIEW.W / 2 - w / 2), 33, Math.round(w), 14);
    this.toastBg.fillStyle(color, 1).fillRect(Math.round(VIEW.W / 2 - w / 2), 46, Math.round(w), 1);
    if (this.toastTimer) this.toastTimer.remove();
    this.toastTimer = this.time.delayedCall(dur, () => {
      this.toast.setVisible(false);
      this.toastBg.clear();
    });
  }

  update(time) {
    const g = this.gs;
    if (!g || !g.offTeam) return;
    if (this.survSplit) {
      // (PONTOS: os pontos que vieram de cestas — 2 ou 3 cada)
      this.homeScore.setText(String(g.survCoach ? g.coachHits || 0 : g.survPoints ? 2 * g.stats.fgm + g.stats.tpm : g.survTime ? g.timePts || 0 : g.stats.fgm));
      this.awayScore.setText(String(g.survCoach ? g.survPoss || 0 : g.stats.ast));
      this.homeArrow.setVisible(false);
      this.awayArrow.setVisible(false);
    } else {
      this.homeScore.setText(String(g.score.home));
      this.awayScore.setText(String(g.score.away));
      this.homeArrow.setVisible(g.offSide === 'home');
      this.awayArrow.setVisible(g.offSide === 'away');
    }

    const sc = Math.ceil(g.shotClock);
    this.clock.setText(String(sc).padStart(2, '0'));
    this.clock.setColor(sc <= 5 ? (Math.floor(time / 250) % 2 ? 0xff5a4d : 0xffffff) : 0xffe14d);

    const def = g.userOnDefense;
    this.modeText.setText(g.state === 'ft' ? 'LANCE LIVRE' : def ? 'DEFESA' : 'ATAQUE').setColor(g.state === 'ft' ? 0xffe14d : def ? 0xff9a4d : 0x6dff6d);
    const s = g.stats;
    const gl = letterGrade(g.grade);
    this.statText.setText(def ? `${gl}  RB ${s.stl} TOCO ${s.blk}` : `${gl}  PTS ${s.pts} AST ${s.ast}`);
    this.statText.setColor(gl.startsWith('A') ? 0x6dff6d : gl.startsWith('B') ? 0xd8d0ee : gl.startsWith('C') ? 0xffe14d : 0xff7b6b);
    const frac = g.stamina / STAMINA.max;
    const bw = 56;
    this.stamBar.clear();
    this.stamBar.fillStyle(0x3a3352).fillRect(28, VIEW.H - 15, bw, 4);
    const col = frac < 0.25 ? 0xff5a4d : frac < 0.5 ? 0xffb03b : 0x6dff6d;
    this.stamBar.fillStyle(col).fillRect(28, VIEW.H - 15, Math.round(bw * frac), 4);
    // barra da visão de quadra (Q), logo abaixo do GAS
    this.stamBar.fillStyle(0x3a3352).fillRect(28, VIEW.H - 10, bw, 2);
    this.stamBar.fillStyle(g.visionOn ? 0xffffff : 0x6fa0ff).fillRect(28, VIEW.H - 10, Math.round(bw * (g.vision / 100)), 2);

    if (g.mode === 'tempo') {
      const t = Math.ceil(g.gameClock);
      this.gameClock.setText(g.suddenDeath ? 'MORTE SUB.' : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
      this.goalText.setText('TEMPO');
    } else this.gameClock.setText(`A ${GAME.targetScore}`);
    this.foulText.setText(`FALTAS ${g.teamFouls.home}-${g.teamFouls.away}`);
    // competitivo: vidas e pontos de ranking no lugar do relógio/faltas
    if (g.practice) {
      this.gameClock.setText('TREINO');
      this.gameClock.setColor(0x6dff6d);
      this.foulText.setText('LIVRE');
      this.playText.setText(this.contestText || '').setColor(0x6dff6d);
    }
    if (g.survival) {
      this.foulText.setText(g.survTime && !THEME.modern ? '' : `RANKING ${g.survScore ? g.survScore() : g.stats.fgm + g.stats.ast}`);
      if (THEME.modern) {
        // versão 3D: vidas como bolinhas verdes (vazias = vidas perdidas)
        this.gameClock.setText('');
        // (a cena é reaproveitada entre partidas: o desenho da partida anterior já foi destruído)
        if (!this.livesG || !this.livesG.scene) this.livesG = this.add.graphics();
        const lg = this.livesG.clear();
        for (let i = 0; i < 3; i++) {
          const x = 168 + i * 14;
          if (i < g.lives) lg.fillStyle(0x3ddc5a, 1).fillCircle(x, 12, 4).fillStyle(0xb6ffc4, 0.9).fillCircle(x - 1.2, 10.8, 1.3);
          else lg.lineStyle(1, 0x55657f, 1).strokeCircle(x, 12, 3.5);
        }
      } else if (g.survTime) {
        // TEMPO: o relógio de 2 min no lugar das vidas (pisca nos 10 s finais)
        const t = Math.ceil(g.survClock);
        this.gameClock.setText(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
        this.gameClock.setColor(t <= 10 ? (Math.floor(time / 250) % 2 ? 0xff5a4d : 0xffffff) : 0xffe14d);
      } else {
        this.gameClock.setText(`VIDAS ${g.lives}`);
        this.gameClock.setColor(g.lives > 1 ? 0xffe14d : 0xff7b6b);
      }
    }

    // Jogada (sua ou do adversário) e esquema defensivo em uso: é o que você precisa ler
    const sch = g.defScheme();
    if (g.contestCtl) {
      this.playText.setText(this.contestText || '').setColor(0xffe14d);
      this.modeText.setText('TORNEIO').setColor(0xffe14d);
    } else if (g.play) {
      this.playText.setText(def ? `ADV: ${g.play.name}` : `${g.play.name}  VS  ${sch.name}`);
      this.playText.setColor(def ? 0xff9a4d : 0x6fa0ff);
    } else {
      // (16-bit) no ataque sem jogada: a formação contra a defesa deles
      const fm = !def && !THEME.modern && g.formation && g.formation !== 'motion' ? formationById(g.formation).short : null;
      this.playText.setText(def ? `SUA DEFESA: ${sch.name}` : fm ? `${fm}  VS  ${sch.name}` : `DEFESA ADV: ${sch.name}`);
      this.playText.setColor(def ? 0xff9a4d : 0xd8d0ee);
    }
    // versão 3D: nome do seu armador + estilo (a fonte nova é estreita e cabe)
    const who = THEME.modern && g.pg && g.pg.info ? `${g.pg.info.name}  -  ` : '';
    this.buildText.setText(`${who}${g.build.name}${sfx.muted ? ' - MUDO' : ''}`);
    this.buildText.setColor(sfx.muted ? 0xff7b6b : 0xb8b0d0);
  }
}
