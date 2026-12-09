import Phaser from 'phaser';
import { VIEW } from '../config.js';
import PixelText from '../ui/PixelText.js';
import { drawPanel, makeMenu } from '../ui/widgets.js';
import { sfx } from '../audio/sfx.js';
import { LEGENDS } from '../data/legends.js';
import { UNLOCKS, FREE_LEGENDS, isAdmin, isUnlocked, unlockOf, checkChallenges, recordTeamScore } from '../data/unlocks.js';
import { saveProfile, submitScore, topScores, isOnline, placeOf } from '../net/backend.js';
import { THEME } from '../ui/theme.js';
import { pageShop, pageItems } from '../game/shopPages.js';

// Sobrevivência TREINADOR: liga/desliga o modo no menu e no ranking
export const COACH_ON = false;
import { checkHandlers, HANDLERS, challengeTeam, handlerUnlocked, handlerBest, STAT_LABEL } from '../game/handlers.js';
import { legendTexKey } from '../art/sprites.js';
import { posOverall } from '../game/eraFix.js';
import { loadCareer, careerOverall, careerMVP, careerCompUnlocked, CAREER_COMP_OVR, CAREER_COMP_CAP } from '../data/career.js';
import { pageHire, rollOffers, HIRE_MIN, lastName, lineupShort } from '../game/dreamHire.js';

// =====================================================================
//  COMPETITIVO — SOBREVIVÊNCIA: só posses de ataque, 3 vidas.
//  Posse sem pontuar = perde 1 vida. Ranking = cestas + assistências do seu armador.
//  Cada ponto de ranking = 10 moedas. Lendas bloqueadas: desafio ou moedas.
// =====================================================================
export const COIN_PER_POINT = 10;
// (16-bit) entrou no TOP 5 do modo: as moedas da partida são multiplicadas pela posição
export const PLACE_MULT = { 1: 3, 2: 2, 3: 1.75, 4: 1.5, 5: 1.2 };

export default class CompetitiveScene extends Phaser.Scene {
  constructor() {
    super('Competitive');
  }

  init(data) {
    this.result = (data && data.result) || null;
    this.page = this.result ? 'result' : (data && data.page) || 'menu';
  }

  create() {
    // cada abertura da tela tem um número: textos de uma tela antiga (que ainda carregava) não aparecem na nova
    this.gen = (this.gen || 0) + 1;
    this.cameras.main.setBackgroundColor('#0b0b14');
    this.g = this.add.graphics();
    this.profile = this.registry.get('profile');
    const kb = this.input.keyboard;
    kb.on('keydown-UP', () => this.onNav && this.onNav(-1, 0));
    kb.on('keydown-W', () => this.onNav && this.onNav(-1, 0));
    kb.on('keydown-DOWN', () => this.onNav && this.onNav(1, 0));
    kb.on('keydown-S', () => this.onNav && this.onNav(1, 0));
    kb.on('keydown-LEFT', () => this.onNav && this.onNav(0, -1));
    kb.on('keydown-RIGHT', () => this.onNav && this.onNav(0, 1));
    kb.on('keydown-ENTER', () => this.onEnter && this.onEnter());
    kb.on('keydown-ESC', () => (this.page === 'menu' ? this.scene.start('Title') : this.scene.restart({ page: 'menu' })));
    if (this.result) return this.pageResult();
    ({ menu: () => this.pageMenu(), ranking: () => this.pageRanking(), legends: () => this.pageLegends(), shop: () => pageShop(this), items: () => pageItems(this), hire: () => pageHire(this) })[this.page]();
  }

  T(x, y, s, o = {}) {
    return new PixelText(this, x, y, s, o);
  }

  header(title, color = 0xffe14d) {
    const W = VIEW.W;
    drawPanel(this.g, 8, 8, W - 16, VIEW.H - 16, color);
    this.T(16, 14, title, { scale: 2, color });
    const p = this.profile;
    this.T(W - 16, 14, p ? `${p.name}` : 'CONVIDADO', { origin: [1, 0], color: p ? 0x6dff6d : 0x7a7290 });
    this.T(W - 16, 24, p ? `${p.coins} MOEDAS  RECORDE ${p.best}` : 'SEM CONTA: NAO SALVA', { origin: [1, 0], color: 0xffe14d });
    this.T(W - 16, VIEW.H - 20, isOnline() ? 'ONLINE' : 'OFFLINE (SO ESTE PC)', { origin: [1, 0], color: isOnline() ? 0x6dff6d : 0xff9a4d });
  }

  pageMenu() {
    if (!THEME.modern) return this.pageMenu16();
    const W = VIEW.W;
    this.header('COMPETITIVO');
    this.T(W / 2, 40, 'SEMPRE CONTRA O CHICAGO BULLS 96 (JORDAN)', { origin: [0.5, 0], color: 0xff9a4d });
    this.T(W / 2, 52, 'SOBREVIVENCIA: SO ATAQUE, 3 VIDAS', { origin: [0.5, 0], color: 0x6fa0ff });
    this.T(W / 2, 64, 'POSSE SEM PONTUAR = MENOS 1 VIDA', { origin: [0.5, 0], color: 0xd8d0ee });
    this.T(W / 2, 76, 'RANKING = SUAS CESTAS + SUAS ASSISTENCIAS', { origin: [0.5, 0], color: 0xd8d0ee });
    this.T(W / 2, 88, `CADA PONTO = ${COIN_PER_POINT} MOEDAS  -  A DEFESA FICA MAIS DURA`, { origin: [0.5, 0], color: 0xd8d0ee });
    const items = [{ label: 'JOGAR', color: 0x6dff6d }, { label: 'RANKING' }, { label: 'LENDAS: DESAFIOS E LOJA' }, { label: 'VOLTAR' }];
    const m = makeMenu(this, items, W / 2, 116, { gap: 18 });
    this.onNav = (d) => {
      if (!d) return;
      m.set(m.index + d);
      sfx.play('select');
    };
    this.onEnter = () => {
      sfx.play('select');
      if (m.index === 0) this.scene.start('Select', { survival: true });
      else if (m.index === 1) this.scene.restart({ page: 'ranking' });
      else if (m.index === 2) this.scene.restart({ page: 'legends' });
      else this.scene.start('Title');
    };
  }

  // 16-bit: duas colunas (JOGAR / MAIS) e um quadro embaixo que explica a opção do cursor
  pageMenu16() {
    const W = VIEW.W;
    this.header('COMPETITIVO');
    this.T(W / 2, 36, 'SOBREVIVENCIA: SO ATAQUE, 3 VIDAS', { origin: [0.5, 0], color: 0xff9a4d });
    const ALL = [
      { label: 'CLASSICO', color: 0x6dff6d, lines: ['SO ATAQUE, 3 VIDAS: POSSE SEM PONTUAR = -1 VIDA', 'CADA CESTA E CADA ASSISTENCIA = 1 PONTO', `CADA PONTO = ${COIN_PER_POINT} MOEDAS  -  A DEFESA FICA MAIS DURA`] },
      { label: 'ESTILO', color: 0x3ad6ff, lines: ['IGUAL AO CLASSICO, MAS DA PARA RECUPERAR VIDA:', '3 JOGADAS SEGUIDAS DO SEU ESTILO = +1 VIDA', 'DE VEZ EM QUANDO VEM UM DESAFIO DE ESTILO'] },
      { label: 'PONTOS', color: 0xffb24d, lines: ['CESTA DE 2 = 2 PONTOS  -  CESTA DE 3 = 3 PONTOS', 'ASSISTENCIA = 1 PONTO', '3 VIDAS  -  RANKING PROPRIO'] },
      { label: 'TEMPO', color: 0xff5a4d, lines: ['2 MINUTOS, SEM VIDAS: SO O RELOGIO ACABA O JOGO', 'SUA CESTA VALE 2 OU 3 - ASSISTENCIA VALE A CESTA DELA', 'O RELOGIO PARA NAS FALTAS E A CADA ARREMESSO'] },
      { label: 'COM ITENS', color: 0xff7bd5, lines: ['ESCOLHA OS ITENS ANTES DE JOGAR', 'VIDA EXTRA, ESCUDO, MAO QUENTE, SEGUNDA CHANCE...', 'COMPRE NA LOJA  -  RANKING PROPRIO'] },
      { label: 'TREINADOR', color: 0x6dff6d, lines: ['O TECNICO DESENHA A JOGADA DE CADA POSSE NO QUADRO', 'SO VALE O PONTO SE VOCE EXECUTAR DO JEITO DESENHADO', 'CESTA FORA DA JOGADA NAO VALE, MAS NAO TIRA VIDA'] },
      { label: 'DREAM TEAM', color: 0xffd23a, lines: ['CONTRA O DREAM TEAM 92: CARTAS DOURADAS', 'JORDAN, MAGIC, BIRD, MALONE, EWING...', 'ESCOLHA SEU TIME  -  RANKING E TIMES PROPRIOS'] },
      { label: 'RANKING', color: 0x6fa0ff, lines: ['OS MELHORES DE CADA MODO', 'CLASSICO, ESTILO, PONTOS, TEMPO, COM ITENS E DREAM'] },
      { label: 'LENDAS', color: 0xff6bd5, lines: ['LENDAS, CONDUTORES (JORDAN, LEBRON, JOKIC...)', 'E O SEU JOGADOR DA CARREIRA', 'O QUE FALTA PARA LIBERAR CADA UM'] },
      { label: 'LOJA', color: 0x3ad6ff, lines: ['SKINS: TENIS, MUNHEQUEIRA, BOLA, QUADRA, UNIFORME', 'VALEM EM TODOS OS MODOS', 'ITENS: PARA USAR NO MODO COM ITENS'] },
      { label: 'VOLTAR', color: 0xb8b0d0, lines: ['VOLTA PARA A TELA INICIAL'] },
    ];
    const OPTS = ALL.filter((o) => COACH_ON || o.label !== 'TREINADOR');
    // colunas
    const COLS = [
      { x: 20, title: 'JOGAR', color: 0x6dff6d },
      { x: 246, title: 'MAIS', color: 0x6fa0ff },
    ];
    for (const c of COLS) {
      drawPanel(this.g, c.x, 48, 214, 104, c.color);
      this.T(c.x + 10, 54, c.title, { color: c.color });
    }
    const NPLAY = COACH_ON ? 7 : 6; // modos de jogo na 1ª coluna
    const gap = NPLAY > 6 ? 12 : 13;
    const texts = OPTS.map((o, i) => this.T(COLS[i < NPLAY ? 0 : 1].x + 24, 66 + (i < NPLAY ? i : i - NPLAY) * gap, o.label, { color: o.color }));
    const cursor = this.T(0, 0, '>', { color: 0xffe14d });
    // quadro de explicação
    const box = this.add.graphics();
    const title = this.T(30, 165, '', {});
    const lines = [0, 1, 2].map((k) => this.T(30, 180 + k * 12, '', { color: 0xd8d0ee }));
    this.T(20, VIEW.H - 20, 'SETAS ESCOLHEM  -  ENTER CONFIRMA  -  ESC VOLTA', { color: 0x5a5470 });
    let at = this.menuAt || 0;
    const set = (i) => {
      at = (i + OPTS.length) % OPTS.length;
      this.menuAt = at;
      const o = OPTS[at];
      texts.forEach((t, k) => t.setColor(k === at ? 0xffe14d : OPTS[k].color));
      cursor.setPosition(texts[at].x - 10, texts[at].y);
      box.clear();
      drawPanel(box, 20, 158, 440, 66, o.color);
      title.setText(at < NPLAY ? `JOGAR - ${o.label}` : o.label).setColor(o.color);
      lines.forEach((l, k) => l.setText(o.lines[k] || ''));
    };
    set(at);
    this.onNav = (dy, dx) => {
      const NM = OPTS.length - NPLAY;
      if (dy) set(at < NPLAY ? (at + dy + NPLAY) % NPLAY : NPLAY + ((at - NPLAY + dy + NM) % NM));
      else if (dx) set(at < NPLAY ? NPLAY + Math.min(at, NM - 1) : Math.min(at - NPLAY, NPLAY - 1));
      else return;
      sfx.play('select');
    };
    this.onEnter = () => {
      sfx.play('select');
      // (pelo nome da opção: esconder/mostrar uma não bagunça as outras)
      const act = {
        CLASSICO: () => this.scene.start('Select', { survival: true }),
        ESTILO: () => this.scene.start('Select', { survival: true, survStyle: true }),
        PONTOS: () => this.scene.start('Select', { survival: true, survPoints: true }),
        'COM ITENS': () => this.scene.restart({ page: 'items' }),
        TREINADOR: () => this.scene.start('Select', { survival: true, survCoach: true }),
        TEMPO: () => this.scene.start('Select', { survival: true, survTime: true }),
        'DREAM TEAM': () => this.scene.start('Select', { survival: true, survDream: true }),
        RANKING: () => this.scene.restart({ page: 'ranking' }),
        LENDAS: () => this.scene.restart({ page: 'legends' }),
        LOJA: () => this.scene.restart({ page: 'shop' }),
      }[OPTS[at].label];
      if (act) act();
      else this.scene.start('Title');
    };
  }

  async pageRanking(highlight = null) {
    const W = VIEW.W;
    // 16-bit: ESQ/DIR alterna o ranking CLASSICO / ESTILO / PONTOS
    const MODES = ['classico', 'estilo', 'pontos', 'tempo', 'itens', ...(COACH_ON ? ['treinador'] : []), 'dream'];
    const rmode = THEME.modern ? null : this.rankMode || 'classico';
    this.header('RANKING', 0x6fa0ff);
    if (rmode) {
      // abas dos modos (ESQ/DIR troca)
      const NAMES = { classico: 'CLASSICO', estilo: 'ESTILO', pontos: 'PONTOS', itens: 'ITENS', treinador: 'TREINADOR', tempo: 'TEMPO', dream: 'DREAM' };
      const COLORS = { classico: 0x6dff6d, estilo: 0x3ad6ff, pontos: 0xffb24d, itens: 0xff7bd5, treinador: 0x9dff7a, tempo: 0xff5a4d, dream: 0xffd23a };
      const widths = MODES.map((m) => NAMES[m].length * 6 + 12);
      let tx = Math.round((W - widths.reduce((a, b) => a + b, 0) - 4 * (MODES.length - 1)) / 2);
      MODES.forEach((m, i) => {
        const on = m === rmode;
        if (on) {
          this.g.fillStyle(COLORS[m], 0.22).fillRect(tx, 33, widths[i], 11);
          this.g.fillStyle(COLORS[m], 1).fillRect(tx, 43, widths[i], 1);
        }
        this.T(tx + widths[i] / 2, 35, NAMES[m], { origin: [0.5, 0], color: on ? COLORS[m] : 0x5a5270 });
        tx += widths[i] + 4;
      });
      this.onNav = (dy, dx) => {
        if (!dx) return;
        this.rankMode = MODES[(MODES.indexOf(rmode) + dx + MODES.length) % MODES.length];
        sfx.play('select');
        this.scene.restart({ page: 'ranking' });
      };
    }
    const gen = this.gen;
    const loading = this.T(W / 2, 100, 'CARREGANDO...', { origin: [0.5, 0], color: 0xb8b0d0 });
    this.onEnter = () => this.scene.restart({ page: 'menu' });
    const rows = await topScores(THEME.modern ? 15 : 12, rmode);
    if (!this.sys.isActive() || gen !== this.gen) return;
    loading.destroy();
    if (!rows) return this.T(W / 2, 100, 'SEM CONEXAO COM O SERVIDOR', { origin: [0.5, 0], color: 0xff7b6b });
    if (!rows.length) return this.T(W / 2, 100, 'NINGUEM JOGOU AINDA', { origin: [0.5, 0], color: 0xb8b0d0 });
    if (THEME.modern) {
      // (64: a fonte não é monoespaçada: cada coluna no seu lugar)
      this.rankRow64({ name: 'JOGADOR', score: 'PTS', baskets: 'CESTAS', assists: 'ASSIST', pg: 'ARMADOR | TIME' }, -1, 44, 0x7a7290, 16);
      rows.forEach((r, i) => {
        const me = this.profile && r.name === this.profile.name;
        const hl = highlight && r.name === highlight.name && r.score === highlight.score;
        this.rankRow64(r, i, 56 + i * 11, hl ? 0x6dff6d : me ? 0xffe14d : 0xd8d0ee, 16);
      });
      this.T(W / 2, VIEW.H - 30, 'ENTER / ESC VOLTAR', { origin: [0.5, 0], color: 0xb8b0d0 });
      return;
    }
    // tabela: colunas fixas, linhas alternadas, pódio colorido
    const dream = rmode === 'dream';
    const COL = { pos: 24, name: 36, pts: 162, fgm: 210, ast: 256, pg: 274, team: 374 };
    const head = 0x7a7290;
    this.T(COL.pos, 50, '#', { origin: [1, 0], color: head });
    this.T(COL.name, 50, 'JOGADOR', { color: head });
    this.T(COL.pts, 50, 'PTS', { origin: [1, 0], color: head });
    this.T(COL.fgm, 50, 'CESTAS', { origin: [1, 0], color: head });
    this.T(COL.ast, 50, 'ASSIST', { origin: [1, 0], color: head });
    this.T(COL.pg, 50, dream ? 'ESCALACAO' : 'ARMADOR', { color: head });
    if (!dream) this.T(COL.team, 50, 'TIME', { color: head });
    this.g.fillStyle(0x3a3352, 1).fillRect(14, 60, W - 28, 1);
    const MEDAL = [0xffd23a, 0xc8ccd4, 0xc98a4c];
    rows.slice(0, 12).forEach((r, i) => {
      const y = 66 + i * 14;
      const me = this.profile && r.name === this.profile.name;
      const hl = highlight && r.name === highlight.name && r.score === highlight.score;
      if (i % 2 === 0) this.g.fillStyle(0xffffff, 0.04).fillRect(14, y - 3, W - 28, 14);
      if (hl || me) this.g.fillStyle(hl ? 0x6dff6d : 0xffe14d, hl ? 0.16 : 0.08).fillRect(14, y - 3, W - 28, 14);
      const c = hl ? 0x6dff6d : me ? 0xffe14d : 0xd8d0ee;
      // o campo "pg" guarda "Armador | Time"
      const [pg, team] = String(r.pg || '').split(' | ');
      this.T(COL.pos, y, String(i + 1), { origin: [1, 0], color: i < 3 ? MEDAL[i] : 0x7a7290 });
      this.T(COL.name, y, String(r.name).slice(0, 13), { color: i < 3 && !hl && !me ? MEDAL[i] : c });
      this.T(COL.pts, y, String(r.score), { origin: [1, 0], color: i < 3 ? MEDAL[i] : 0xffffff });
      this.T(COL.fgm, y, String(r.baskets), { origin: [1, 0], color: c });
      this.T(COL.ast, y, String(r.assists), { origin: [1, 0], color: c });
      // (partidas antigas do DREAM só guardaram o armador: 'Meu Time')
      if (dream) this.T(COL.pg, y, (!team || team === 'Meu Time' ? `${(pg || '-').toUpperCase()} + 4` : team).slice(0, 32), { color: 0x6fa0ff });
      else {
        this.T(COL.pg, y, (pg || '-').slice(0, 16), { color: 0xb8b0d0 });
        this.T(COL.team, y, (team || '-').slice(0, 14), { color: 0x6fa0ff });
      }
    });
    this.T(W / 2, VIEW.H - 22, 'ESQ/DIR: OUTRO MODO     ENTER/ESC: VOLTAR', { origin: [0.5, 0], color: 0x7a7290 });
  }

  // LENDAS (16-bit): 3 abas — LENDAS (compra/desafio), CONDUTORES (desafio numa partida, por modo)
  // e SEU JOGADOR (da carreira). ESQ/DIR troca a aba, CIMA/BAIXO escolhe, o boneco aparece ao lado.
  pageLegends() {
    if (THEME.modern) return this.pageLegendsOld();
    this.header('LENDAS', 0xff9a4d);
    const p = this.profile;
    const NEUTRAL = { id: 'vitrine', colors: { jersey: '#f2f2f2', dark: '#c9c9c9', trim: '#ff9a4d', shorts: '#e6e6e6', shoes: '#ffffff' } };
    const MODES = ['classico', 'estilo', 'pontos', 'tempo', 'itens', ...(COACH_ON ? ['treinador'] : [])];
    const MNAME = { classico: 'CLASSICO', estilo: 'ESTILO', pontos: 'PONTOS', tempo: 'TEMPO', itens: 'ITENS', treinador: 'TREINADOR' };
    const hs = HANDLERS.map((h) => {
      const t = challengeTeam(h);
      const pl = t && [...t.players, ...(Array.isArray(t.bench) ? t.bench : [])].find((x) => x.name === h.name);
      return pl ? { h, p: pl, t } : null;
    }).filter(Boolean);
    const career = loadCareer();
    const legOpen = (l) => isUnlocked(p, l.id);
    const hModes = (e) => MODES.filter((m) => handlerUnlocked(p, e.h.name, m));
    const TABS = [
      { name: 'LENDAS', color: 0xff9a4d, list: LEGENDS, done: LEGENDS.filter(legOpen).length },
      { name: 'CONDUTORES', color: 0xffd23a, list: hs, done: hs.filter((e) => hModes(e).length).length },
      { name: 'SEU JOGADOR', color: 0x3ad6ff, list: career && career.player ? [career] : [], done: career && careerCompUnlocked(career) ? 1 : 0 },
    ];
    let tab = this.legTab || 0;
    let idx = 0;
    const gd = this.add.graphics();
    let objs = [];
    let spr = null;
    const T = (x, y, t, o = {}) => {
      const o2 = this.T(x, y, t, o);
      objs.push(o2);
      return o2;
    };
    let msg = '';
    let msgColor = 0xffffff;
    const ROWS = 14;
    const draw = () => {
      objs.forEach((o) => o.destroy());
      objs = [];
      gd.clear();
      if (spr) spr.destroy();
      spr = null;
      // abas
      let tx = 16;
      TABS.forEach((tb, i) => {
        const label = `${tb.name} ${tb.done}/${tb.list.length}`;
        const w = label.length * 6 + 12;
        if (i === tab) gd.fillStyle(tb.color, 0.22).fillRect(tx, 33, w, 11).fillStyle(tb.color, 1).fillRect(tx, 43, w, 1);
        T(tx + 6, 35, label, { color: i === tab ? tb.color : 0x5a5470 });
        tx += w + 6;
      });
      const tb = TABS[tab];
      const list = tb.list;
      drawPanel(gd, 12, 48, 206, 190, tb.color);
      drawPanel(gd, 224, 48, 244, 190, tb.color);
      if (!list.length) {
        T(115, 120, 'NENHUM', { origin: [0.5, 0], color: 0x7a7290 });
        T(346, 100, 'VOCE AINDA NAO TEM', { origin: [0.5, 0], color: 0xd8d0ee });
        T(346, 112, 'UM JOGADOR NA CARREIRA', { origin: [0.5, 0], color: 0xd8d0ee });
        T(346, 132, 'CRIE O SEU NO MODO CARREIRA', { origin: [0.5, 0], color: 0x3ad6ff });
        T(346, 144, `SEJA MVP E CHEGUE A ${CAREER_COMP_OVR} DE OVERALL`, { origin: [0.5, 0], color: 0x7a7290 });
        T(346, 156, 'PARA JOGAR COM ELE AQUI', { origin: [0.5, 0], color: 0x7a7290 });
        return;
      }
      idx = Math.max(0, Math.min(idx, list.length - 1));
      // lista
      const start = Math.max(0, Math.min(list.length - ROWS, idx - 7));
      for (let k = 0; k < ROWS && start + k < list.length; k++) {
        const i = start + k;
        const it = list[i];
        const y = 54 + k * 13;
        const on = i === idx;
        const name = tab === 0 ? it.name : tab === 1 ? it.h.name : it.player.name;
        const open = tab === 0 ? legOpen(it) : tab === 1 ? hModes(it).length > 0 : careerCompUnlocked(it);
        if (on) gd.fillStyle(0xffe14d, 0.2).fillRect(16, y - 2, 198, 11);
        T(20, y, `${open ? '' : '[X] '}${name}`.slice(0, 32), { color: on ? 0xffe14d : open ? 0x6dff6d : 0x9a92b0 });
      }
      if (list.length > ROWS) T(212, 226, `${idx + 1}/${list.length}`, { origin: [1, 0], color: 0x5a5470 });
      // detalhe
      const it = list[idx];
      const info = tab === 0 ? it : tab === 1 ? it.p : { ...it.player, id: `car${it.player.skin}${it.player.hair}${it.player.cm}` };
      const team = tab === 1 ? it.t : NEUTRAL;
      spr = this.add.sprite(258, 140, legendTexKey(this, { ...info, id: tab === 1 ? `bh_${it.h.name}` : info.id }, team), 0).setOrigin(0.5, 1).setScale(3);
      const ovr = tab === 2 ? careerOverall(it) : posOverall(info, 0);
      T(296, 56, info.name.toUpperCase().slice(0, 28), { color: 0xffffff });
      T(296, 66, `${(info.nick || '').toUpperCase()}  ${(info.cm / 100).toFixed(2).replace('.', ',')}M`.slice(0, 28), { color: 0xffe14d });
      T(296, 76, `OVERALL ${ovr}${tab === 1 ? '  (' + it.h.label.toUpperCase() + ')' : ''}`.slice(0, 28), { color: 0x6fa0ff });
      if (info.desc && tab === 0) {
        const words = info.desc.toUpperCase().split(' ');
        const lines = [''];
        for (const w of words) {
          if ((lines[lines.length - 1] + ' ' + w).trim().length > 27) lines.push(w);
          else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim();
        }
        lines.slice(0, 3).forEach((l, k) => T(296, 90 + k * 10, l, { color: 0xd8d0ee }));
      }
      const Y = 150;
      if (tab === 0) {
        const u = unlockOf(it.id);
        const open = legOpen(it);
        T(232, Y, open ? (FREE_LEGENDS.includes(it.id) ? 'LIVRE PARA TODOS' : 'LIBERADO!') : 'BLOQUEADO', { color: open ? 0x6dff6d : 0xff7b6b });
        if (u && !open) {
          T(232, Y + 14, 'DESAFIO:', { color: 0x7a7290 });
          T(232, Y + 24, u.desc.slice(0, 38), { color: 0xd8d0ee });
          if (u.desc.length > 38) T(232, Y + 34, u.desc.slice(38, 76), { color: 0xd8d0ee });
          T(232, Y + 50, `OU ${u.price} MOEDAS  -  ENTER COMPRA`, { color: 0xffe14d });
        }
        T(232, Y + 66, 'VALE EM TODOS OS MODOS DO COMPETITIVO', { color: 0x5a5470 });
      } else if (tab === 1) {
        T(232, Y - 6, `DESAFIO: ${it.h.req} ${STAT_LABEL[it.h.stat]}`, { color: 0xff9a4d });
        T(232, Y + 4, `NUMA PARTIDA COM O ${it.h.label.toUpperCase()}`, { color: 0xff9a4d });
        T(232, Y + 16, 'LIBERA SO NO MODO EM QUE VOCE CUMPRIR:', { color: 0x7a7290 });
        MODES.forEach((m, k) => {
          const x = 232 + (k % 2) * 118;
          const y = Y + 28 + Math.floor(k / 2) * 11;
          const ok = handlerUnlocked(p, it.h.name, m);
          T(x, y, `${MNAME[m]}`, { color: ok ? 0x6dff6d : 0xb8b0d0 });
          T(x + 108, y, ok ? 'OK' : `${handlerBest(p, it.h.name, m)}/${it.h.req}`, { origin: [1, 0], color: ok ? 0x6dff6d : 0x7a7290 });
        });
      } else {
        const ok = careerCompUnlocked(it);
        T(232, Y, ok ? 'LIBERADO NO COMPETITIVO!' : 'BLOQUEADO', { color: ok ? 0x6dff6d : 0xff7b6b });
        T(232, Y + 14, `MVP NUMA TEMPORADA: ${careerMVP(it) ? 'OK' : 'AINDA NAO'}`, { color: careerMVP(it) ? 0x6dff6d : 0xd8d0ee });
        T(232, Y + 24, `OVERALL: ${careerOverall(it)}/${CAREER_COMP_OVR}`, { color: careerOverall(it) >= CAREER_COMP_OVR ? 0x6dff6d : 0xd8d0ee });
        T(232, Y + 40, `NO COMPETITIVO OS ATRIBUTOS VAO ATE ${CAREER_COMP_CAP}`, { color: 0x7a7290 });
        T(232, Y + 50, 'A CARREIRA FICA SALVA SO NESTE PC', { color: 0x5a5470 });
      }
      if (msg) T(346, 228, msg, { origin: [0.5, 0], color: msgColor });
    };
    this.T(16, VIEW.H - 24, 'ESQ/DIR ABA   CIMA/BAIXO ESCOLHE   ENTER COMPRA LENDA   ESC VOLTA', { color: 0x7a7290 });
    this.onNav = (dy, dx) => {
      msg = '';
      if (dx) {
        tab = (tab + dx + TABS.length) % TABS.length;
        this.legTab = tab;
        idx = 0;
      } else if (dy) {
        const n = TABS[tab].list.length;
        if (n) idx = (idx + dy + n) % n;
      } else return;
      sfx.play('select');
      draw();
    };
    this.onEnter = async () => {
      if (tab !== 0) return;
      const l = LEGENDS[idx];
      const u = unlockOf(l.id);
      if (!u || legOpen(l)) return;
      if (!p) {
        msg = 'ENTRE NUMA CONTA PARA COMPRAR';
        msgColor = 0xff9a4d;
        return draw();
      }
      if (p.coins < u.price) {
        sfx.play('buzzer');
        msg = `FALTAM ${u.price - p.coins} MOEDAS`;
        msgColor = 0xff7b6b;
        return draw();
      }
      p.coins -= u.price;
      p.unlocked = [...(p.unlocked || []), l.id];
      sfx.play('play');
      msg = `${l.name.toUpperCase()} LIBERADO!`;
      msgColor = 0x6dff6d;
      TABS[0].done = LEGENDS.filter(legOpen).length;
      await saveProfile(p);
      draw();
    };
    draw();
  }

  // (64) tela antiga de lendas
  pageLegendsOld() {
    const W = VIEW.W;
    this.header('LENDAS', 0xff9a4d);
    const p = this.profile;
    const list = LEGENDS;
    let idx = 0;
    const rows = [];
    for (let k = 0; k < 15; k++) rows.push(this.T(20, 44 + k * 12, '', {}));
    const info = [0, 1, 2, 3].map((k) => this.T(250, 60 + k * 12, '', { color: 0xd8d0ee }));
    const msg = this.T(250, 130, '', {});
    this.T(250, 44, 'LIVRES FORA DO ARCADE:', { color: 0x7a7290 });
    this.T(20, VIEW.H - 30, 'CIMA/BAIXO ESCOLHE   ENTER COMPRA COM MOEDAS   ESC VOLTA', { color: 0xb8b0d0 });
    const draw = () => {
      const start = Math.max(0, Math.min(list.length - 15, idx - 7));
      rows.forEach((t, k) => {
        const l = list[start + k];
        if (!l) return t.setText('');
        const open = isUnlocked(p, l.id);
        t.setText(`${start + k === idx ? '> ' : '  '}${open ? '   ' : '[X]'} ${l.name}`.slice(0, 34));
        t.setColor(start + k === idx ? 0xffe14d : open ? 0x6dff6d : 0x9a92b0);
      });
      const l = list[idx];
      const u = unlockOf(l.id);
      const open = isUnlocked(p, l.id);
      info[0].setText(l.name).setColor(0xffffff);
      info[1].setText(open ? (FREE_LEGENDS.includes(l.id) ? 'LIVRE PARA TODOS' : 'DESBLOQUEADO!') : 'BLOQUEADO').setColor(open ? 0x6dff6d : 0xff7b6b);
      info[2].setText(u ? `DESAFIO: ${u.desc}`.slice(0, 36) : '').setColor(0xd8d0ee);
      info[3].setText(u ? `OU ${u.price} MOEDAS` : '').setColor(0xffe14d);
    };
    this.onNav = (d) => {
      if (!d) return;
      idx = (idx + d + list.length) % list.length;
      msg.setText('');
      sfx.play('select');
      draw();
    };
    this.onEnter = async () => {
      const l = list[idx];
      const u = unlockOf(l.id);
      if (!p) return msg.setText('ENTRE NUMA CONTA PARA COMPRAR').setColor(0xff9a4d);
      if (!u || isUnlocked(p, l.id)) return;
      if (p.coins < u.price) {
        sfx.play('buzzer');
        return msg.setText(`FALTAM ${u.price - p.coins} MOEDAS`).setColor(0xff7b6b);
      }
      p.coins -= u.price;
      p.unlocked = [...(p.unlocked || []), l.id];
      sfx.play('play');
      msg.setText(`${l.name.toUpperCase()} LIBERADO!`).setColor(0x6dff6d);
      await saveProfile(p);
      draw();
    };
    draw();
  }

  // (64) uma linha do ranking em colunas fixas: posição, jogador, pontos, cestas, assistências, armador, time
  rankRow64(r, i, y, color, x0) {
    const [pg, team] = String(r.pg || '').split(' | ');
    const cols = [
      [0, i < 0 ? '#' : String(i + 1), 0],
      [16, String(r.name).slice(0, 12), 0],
      [96, String(r.score), 1],
      [132, String(r.baskets ?? ''), 1],
      [170, String(r.assists ?? ''), 1],
      // bônus de estilo do 64 = pontos - cestas - assistências (a conta fecha em cada linha)
      [206, i < 0 ? 'BONUS' : String(Math.max(0, (Number(r.score) || 0) - (Number(r.baskets) || 0) - (Number(r.assists) || 0))), 1],
      [220, (pg || '-').slice(0, 22), 0],
      [334, (team || '-').slice(0, 18), 0],
    ];
    for (const [dx, txt, right] of cols) this.T(x0 + dx, y, txt, { color, origin: [right ? 1 : 0, 0] });
  }

  // Fim da partida de Sobrevivência: salva, dá moedas, confere desafios e mostra o ranking.
  async pageResult() {
    const W = VIEW.W;
    const r = this.result;
    const p = this.profile;
    const gen = this.gen;
    // cada partida é salva UMA vez só: o Phaser reaproveita os dados da última abertura da cena e o
    // resultado reaparecia (ranking em dobro/triplo e moedas somadas de novo)
    if (r.saved) return this.scene.restart({ page: 'menu' });
    r.saved = true;
    // atualiza o perfil antes de desenhar (moedas, recorde, desafios)
    // moedas, recorde, desafios e liberação de times usam a escala clássica (cestas + assistências),
    // senão o modo PONTOS (números maiores) liberaria tudo mais rápido
    const base = r.classic ?? r.score;
    let coins = base * COIN_PER_POINT * ((r.items || []).includes('dobro') ? 2 : 1);
    const rankMode = THEME.modern ? null : r.style ? 'estilo' : r.points ? 'pontos' : r.itemsMode ? 'itens' : r.dream ? 'dream' : r.coach ? 'treinador' : r.time ? 'tempo' : 'classico';
    // (16-bit) lugar no TOP 5 do modo multiplica as moedas (5º 1,2x · 4º 1,5x · 3º 1,75x · 2º 2x · 1º 3x)
    const place = p && !THEME.modern && !isAdmin(p) && r.score > 0 ? await placeOf(r.score, rankMode) : 0;
    const placeMult = PLACE_MULT[place] || 1;
    coins = Math.round(coins * placeMult);
    let record = false;
    let got = [];
    let teams = [];
    let dreamGot = [];
    let bhGot = [];
    this.hireOffers = null;
    if (p) {
      record = base > (p.best || 0);
      p.coins += coins;
      p.games = (p.games || 0) + 1;
      if (record) p.best = base;
      got = checkChallenges(p, { ...r, score: base });
      // recorde com o time ATUAL libera a versão histórica dele (20+ pontos)
      // times liberados: cada submodo (16-bit) tem a sua lista e a sua exigência, na pontuação do próprio modo
      const umode = THEME.modern ? 'classico' : r.style ? 'estilo' : r.points ? 'pontos' : r.itemsMode ? 'itens' : r.dream ? 'dream' : r.coach ? 'treinador' : r.time ? 'tempo' : 'classico';
      // (DREAM TEAM com time montado: a pontuação conta para cada time de onde veio um jogador)
      teams = r.sources ? [...new Set(r.sources)].flatMap((id) => recordTeamScore(p, id, r.score, umode)) : recordTeamScore(p, r.team, THEME.modern ? base : r.score, umode);
      // (16-bit) condutores: desafio numa partida, com o time dele, liberando só neste modo
      if (!THEME.modern && !r.dream) bhGot = checkHandlers(p, r, umode);
      // DREAM TEAM: a contratação (escolher 1 de 3). Os Desafios Dream saíram do jogo.
      if (r.dream) {
        this.hireOffers = rollOffers(p, r.score);
      }
    }
    this.header('FIM DE JOGO', 0x6dff6d);
    this.T(W / 2, 46, `${r.score} PONTOS`, { scale: 3, origin: [0.5, 0], color: 0xffe14d });
    // (64: o desafio de estilo dá pontos de bônus; entram na conta mostrada)
    const bonusTxt = r.bonus ? `  +  ${r.bonus} BONUS DE ESTILO` : '';
    // (PONTOS: de onde veio cada ponto)
    const conta = r.time
      ? `${2 * r.fgm + r.tpm} DAS SUAS CESTAS  +  ${r.score - 2 * r.fgm - r.tpm} DAS SUAS ASSISTENCIAS`
      : r.coach
      ? `${r.score} JOGADAS EXECUTADAS  (${r.fgm} CESTAS  +  ${r.ast} ASSISTENCIAS)`
      : r.points
      ? `${2 * (r.fgm - r.tpm)} DE CESTAS DE 2  +  ${3 * r.tpm} DE CESTAS DE 3  +  ${r.ast} DE ASSISTENCIAS`
      : `${r.fgm} CESTAS  +  ${r.ast} ASSISTENCIAS${bonusTxt}`;
    this.T(W / 2, 74, `${conta}   -   ${r.poss} POSSES`, { origin: [0.5, 0], color: 0xd8d0ee });
    // (DREAM: o time montado aparece com os 5 escalados, o 1º é o seu armador)
    if (r.lineup) this.T(W / 2, 86, `TIME: ${r.lineup.map((l) => lastName(l.name)).join(', ')}`.slice(0, 76), { origin: [0.5, 0], color: 0x6fa0ff });
    else this.T(W / 2, 86, `ARMADOR: ${r.pg}   -   TIME: ${r.teamName || '-'}`, { origin: [0.5, 0], color: 0x6fa0ff });
    let y = 104;
    if (p) {
      this.T(W / 2, y, `+${coins} MOEDAS  (TOTAL ${p.coins})`, { origin: [0.5, 0], color: 0xffe14d });
      y += 12;
      if (place) {
        this.T(W / 2, y, `${place}o LUGAR NO RANKING: MOEDAS x${String(placeMult).replace('.', ',')}`, { origin: [0.5, 0], color: 0x6dff6d });
        y += 12;
      }
      if (record) {
        this.T(W / 2, y, 'NOVO RECORDE PESSOAL!', { origin: [0.5, 0], color: 0x6dff6d });
        y += 12;
      }
      // (64: muitos desafios de uma vez estouravam a tela: vira uma lista corrida em poucas linhas)
      // muitos de uma vez estouravam a tela: vira uma lista corrida em poucas linhas
      const bulk = (title, names, c1, c2) => {
        const lines = [''];
        for (const n of names) {
          const cur = lines[lines.length - 1];
          if ((cur + ', ' + n).length > (THEME.modern ? 78 : 70) && cur) lines.push(n);
          else lines[lines.length - 1] = cur ? `${cur}, ${n}` : n;
        }
        this.T(W / 2, y, title, { origin: [0.5, 0], color: c1 });
        y += 11;
        for (const ln of lines.slice(0, 2)) {
          this.T(W / 2, y, ln + (ln === lines[1] && lines.length > 2 ? ' ...' : ''), { origin: [0.5, 0], color: c2 });
          y += 10;
        }
      };
      if (got.length > 2) {
        bulk(`DESAFIOS CUMPRIDOS (${got.length}) - LENDAS LIBERADAS:`, got.map((id) => (LEGENDS.find((x) => x.id === id) || { name: id }).name.toUpperCase()), 0xff6bd5, 0xffb3ea);
        got = [];
      }
      if (teams.length > 2) {
        bulk(`TIMES HISTORICOS LIBERADOS (${teams.length}):`, teams.map((t) => t.name.toUpperCase()), 0xffe14d, 0xfff2b0);
        teams = [];
      }
      if (dreamGot.length > 2) {
        bulk(`DESAFIOS DREAM (${dreamGot.length}) - CRAQUES LIBERADOS:`, dreamGot.map((d) => d.who), 0xffd23a, 0xfff2b0);
        dreamGot = [];
      }
      for (const id of got) {
        const l = LEGENDS.find((x) => x.id === id);
        this.T(W / 2, y, `DESAFIO CUMPRIDO: ${l.name.toUpperCase()} LIBERADO!`, { origin: [0.5, 0], color: 0xff6bd5 });
        y += 12;
      }
      for (const t of teams) {
        this.T(W / 2, y, `TIME HISTORICO LIBERADO${THEME.modern || !(r.style || r.points || r.itemsMode || r.dream || r.coach || r.time) ? '' : r.style ? ' (ESTILO)' : r.points ? ' (PONTOS)' : r.itemsMode ? ' (ITENS)' : r.coach ? ' (TREINADOR)' : r.time ? ' (TEMPO)' : ' (DREAM)'}: ${t.name.toUpperCase()}!`, { origin: [0.5, 0], color: 0xffe14d });
        y += 12;
      }
      for (const h of bhGot) {
        this.T(W / 2, y, `CONDUTOR LIBERADO COMO ARMADOR: ${h.name.toUpperCase()}`, { origin: [0.5, 0], color: 0xffd23a });
        y += 12;
      }
      for (const d of dreamGot) {
        this.T(W / 2, y, `DESAFIO DREAM: ${d.who} LIBERADO!`, { origin: [0.5, 0], color: 0xffd23a });
        y += 12;
      }
      if (r.dream && r.score < HIRE_MIN) {
        this.T(W / 2, y, `FACA ${HIRE_MIN}+ PONTOS PARA CONTRATAR UM JOGADOR`, { origin: [0.5, 0], color: 0x7a7290 });
        y += 12;
      }
      await saveProfile(p);
      if (!isAdmin(p)) await submitScore({ name: p.name, score: r.score, baskets: r.fgm, assists: r.ast, pg: `${r.pg} | ${r.lineup ? lineupShort(r.lineup) : r.teamName || ''}${THEME.modern ? '' : r.style ? ' | ESTILO' : r.points ? ' | PONTOS' : r.itemsMode ? ' | ITENS' : r.dream ? ' | DREAM' : r.coach ? ' | TREINADOR' : r.time ? ' | TEMPO' : ''}` });
    } else this.T(W / 2, y, 'CONVIDADO: ENTRE NUMA CONTA PARA SALVAR NO RANKING', { origin: [0.5, 0], color: 0xff9a4d });
    if (!this.sys.isActive() || gen !== this.gen) return;
    const rows = (await topScores(5, rankMode)) || [];
    if (!this.sys.isActive() || gen !== this.gen) return;
    y = Math.max(y + 8, 150);
    this.T(W / 2, y, 'TOP 5', { origin: [0.5, 0], color: 0x6fa0ff });
    rows.forEach((row, i) => {
      const hl = p && row.name === p.name && row.score === r.score;
      const team = String(row.pg || '').split(' | ')[1] || '-';
      if (THEME.modern) return this.rankRow64(row, i, y + 12 + i * 10, hl ? 0x6dff6d : 0xd8d0ee, W / 2 - 170);
      this.T(W / 2, y + 12 + i * 10, `${i + 1}. ${row.name.padEnd(12)} ${String(row.score).padStart(4)}   ${r.dream ? (team === 'Meu Time' ? `${String(row.pg || '').split(' | ')[0].toUpperCase()} + 4` : team).slice(0, 29) : team.padEnd(13).slice(0, 13)}`, { origin: [0.5, 0], color: hl ? 0x6dff6d : 0xd8d0ee });
    });
    if (this.hireOffers) {
      this.T(W / 2, VIEW.H - 30, 'ENTER: CONTRATAR 1 JOGADOR (ESCOLHA ENTRE 3)    ESC: MENU', { origin: [0.5, 0], color: 0xffd23a });
      this.onEnter = () => this.scene.restart({ page: 'hire' });
      return;
    }
    this.T(W / 2, VIEW.H - 30, 'ENTER: JOGAR DE NOVO    ESC: MENU', { origin: [0.5, 0], color: 0xb8b0d0 });
    this.onEnter = () => (r.itemsMode ? this.scene.restart({ page: 'items' }) : this.scene.start('Select', { survival: true, survStyle: !!r.style, survPoints: !!r.points, survDream: !!r.dream, survCoach: !!r.coach, survTime: !!r.time }));
  }
}
