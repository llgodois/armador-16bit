import Phaser from 'phaser';
import { VIEW } from '../config.js';
import PixelText from '../ui/PixelText.js';
import { drawPanel, makeMenu } from '../ui/widgets.js';
import { sfx } from '../audio/sfx.js';
import { LEGENDS } from '../data/legends.js';
import { UNLOCKS, FREE_LEGENDS, isAdmin, isUnlocked, unlockOf, checkChallenges, recordTeamScore } from '../data/unlocks.js';
import { saveProfile, submitScore, topScores, isOnline } from '../net/backend.js';
import { THEME } from '../ui/theme.js';
import { pageShop, pageItems } from '../game/shopPages.js';
import { pageHire, pageDreamGoals, rollOffers, checkDreamGoals, HIRE_MIN, lastName, lineupShort } from '../game/dreamHire.js';

// =====================================================================
//  COMPETITIVO — SOBREVIVÊNCIA: só posses de ataque, 3 vidas.
//  Posse sem pontuar = perde 1 vida. Ranking = cestas + assistências do seu armador.
//  Cada ponto de ranking = 10 moedas. Lendas bloqueadas: desafio ou moedas.
// =====================================================================
export const COIN_PER_POINT = 10;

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
    ({ menu: () => this.pageMenu(), ranking: () => this.pageRanking(), legends: () => this.pageLegends(), shop: () => pageShop(this), items: () => pageItems(this), hire: () => pageHire(this), dreamgoals: () => pageDreamGoals(this) })[this.page]();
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
    const OPTS = [
      { label: 'CLASSICO', color: 0x6dff6d, lines: ['SO ATAQUE, 3 VIDAS: POSSE SEM PONTUAR = -1 VIDA', 'CADA CESTA E CADA ASSISTENCIA = 1 PONTO', `CADA PONTO = ${COIN_PER_POINT} MOEDAS  -  A DEFESA FICA MAIS DURA`] },
      { label: 'ESTILO', color: 0x3ad6ff, lines: ['IGUAL AO CLASSICO, MAS DA PARA RECUPERAR VIDA:', '3 JOGADAS SEGUIDAS DO SEU ESTILO = +1 VIDA', 'DE VEZ EM QUANDO VEM UM DESAFIO DE ESTILO'] },
      { label: 'PONTOS', color: 0xffb24d, lines: ['CESTA DE 2 = 2 PONTOS  -  CESTA DE 3 = 3 PONTOS', 'ASSISTENCIA = 1 PONTO', '3 VIDAS  -  RANKING PROPRIO'] },
      { label: 'COM ITENS', color: 0xff7bd5, lines: ['ESCOLHA OS ITENS ANTES DE JOGAR', 'VIDA EXTRA, ESCUDO, MAO QUENTE, SEGUNDA CHANCE...', 'COMPRE NA LOJA  -  RANKING PROPRIO'] },
      { label: 'DREAM TEAM', color: 0xffd23a, lines: ['CONTRA O DREAM TEAM 92: CARTAS DOURADAS', 'JORDAN, MAGIC, BIRD, MALONE, EWING...', 'ESCOLHA SEU TIME  -  RANKING E TIMES PROPRIOS'] },
      { label: 'RANKING', color: 0x6fa0ff, lines: ['OS MELHORES DE CADA MODO', 'CLASSICO, ESTILO, PONTOS, COM ITENS E DREAM TEAM'] },
      { label: 'LENDAS', color: 0xff6bd5, lines: ['CUMPRA DESAFIOS PARA LIBERAR LENDAS', 'E JOGUE COM ELAS NO SEU TIME'] },
      { label: 'DESAFIOS DREAM', color: 0xffd23a, lines: ['METAS BEM DIFICEIS DO MODO DREAM TEAM', 'CADA UMA LIBERA UM CRAQUE (JORDAN, KOBE, BIRD...)', 'PARA O MONTE SEU TIME'] },
      { label: 'LOJA', color: 0x3ad6ff, lines: ['SKINS: TENIS, MUNHEQUEIRA, BOLA, QUADRA, UNIFORME', 'VALEM EM TODOS OS MODOS', 'ITENS: PARA USAR NO MODO COM ITENS'] },
      { label: 'VOLTAR', color: 0xb8b0d0, lines: ['VOLTA PARA A TELA INICIAL'] },
    ];
    // colunas
    const COLS = [
      { x: 20, title: 'JOGAR', color: 0x6dff6d },
      { x: 246, title: 'MAIS', color: 0x6fa0ff },
    ];
    for (const c of COLS) {
      drawPanel(this.g, c.x, 48, 214, 104, c.color);
      this.T(c.x + 10, 54, c.title, { color: c.color });
    }
    const NPLAY = 5; // modos de jogo na 1ª coluna
    const texts = OPTS.map((o, i) => this.T(COLS[i < NPLAY ? 0 : 1].x + 24, 68 + (i < NPLAY ? i : i - NPLAY) * 15, o.label, { color: o.color }));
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
      if (at === 0) this.scene.start('Select', { survival: true });
      else if (at === 1) this.scene.start('Select', { survival: true, survStyle: true });
      else if (at === 2) this.scene.start('Select', { survival: true, survPoints: true });
      else if (at === 3) this.scene.restart({ page: 'items' });
      else if (at === 4) this.scene.start('Select', { survival: true, survDream: true });
      else if (at === 5) this.scene.restart({ page: 'ranking' });
      else if (at === 6) this.scene.restart({ page: 'legends' });
      else if (at === 7) this.scene.restart({ page: 'dreamgoals' });
      else if (at === 8) this.scene.restart({ page: 'shop' });
      else this.scene.start('Title');
    };
  }

  async pageRanking(highlight = null) {
    const W = VIEW.W;
    // 16-bit: ESQ/DIR alterna o ranking CLASSICO / ESTILO / PONTOS
    const MODES = ['classico', 'estilo', 'pontos', 'itens', 'dream'];
    const rmode = THEME.modern ? null : this.rankMode || 'classico';
    this.header(rmode ? `RANKING ${rmode.toUpperCase()}` : 'RANKING', 0x6fa0ff);
    if (rmode) {
      this.T(VIEW.W / 2, 30, '< ESQ/DIR: CLASSICO / ESTILO / PONTOS / ITENS / DREAM >', { origin: [0.5, 0], color: 0x7a7290 });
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
    const rows = await topScores(15, rmode);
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
    this.T(16, 44, '#  JOGADOR      PTS CESTAS ASSIST  ARMADOR          TIME', { color: 0x7a7290 });
    rows.forEach((r, i) => {
      const me = this.profile && r.name === this.profile.name;
      const hl = highlight && r.name === highlight.name && r.score === highlight.score;
      // o campo "pg" guarda "Armador | Time"
      const [pg, team] = String(r.pg || '').split(' | ');
      const line = `${String(i + 1).padStart(2)} ${r.name.padEnd(12).slice(0, 12)} ${String(r.score).padStart(3)} ${String(r.baskets).padStart(6)} ${String(r.assists).padStart(6)}  ${rmode === 'dream' ? (team || '-').slice(0, 30) : `${(pg || '').padEnd(16).slice(0, 16)} ${(team || '-').slice(0, 13)}`}`;
      this.T(16, 56 + i * 11, line, { color: hl ? 0x6dff6d : me ? 0xffe14d : 0xd8d0ee });
    });
    this.T(W / 2, VIEW.H - 30, 'ENTER / ESC VOLTAR', { origin: [0.5, 0], color: 0xb8b0d0 });
  }

  pageLegends() {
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
    // atualiza o perfil antes de desenhar (moedas, recorde, desafios)
    // moedas, recorde, desafios e liberação de times usam a escala clássica (cestas + assistências),
    // senão o modo PONTOS (números maiores) liberaria tudo mais rápido
    const base = r.classic ?? r.score;
    const coins = base * COIN_PER_POINT * ((r.items || []).includes('dobro') ? 2 : 1);
    let record = false;
    let got = [];
    let teams = [];
    let dreamGot = [];
    this.hireOffers = null;
    if (p) {
      record = base > (p.best || 0);
      p.coins += coins;
      p.games = (p.games || 0) + 1;
      if (record) p.best = base;
      got = checkChallenges(p, { ...r, score: base });
      // recorde com o time ATUAL libera a versão histórica dele (20+ pontos)
      // times liberados: cada submodo (16-bit) tem a sua lista e a sua exigência, na pontuação do próprio modo
      const umode = THEME.modern ? 'classico' : r.style ? 'estilo' : r.points ? 'pontos' : r.itemsMode ? 'itens' : r.dream ? 'dream' : 'classico';
      // (DREAM TEAM com time montado: a pontuação conta para cada time de onde veio um jogador)
      teams = r.sources ? [...new Set(r.sources)].flatMap((id) => recordTeamScore(p, id, r.score, umode)) : recordTeamScore(p, r.team, THEME.modern ? base : r.score, umode);
      // DREAM TEAM: desafios de jogador e a contratação (escolher 1 de 3)
      if (r.dream) {
        dreamGot = checkDreamGoals(p, r);
        this.hireOffers = rollOffers(p, r.score);
      }
    }
    this.header('FIM DE JOGO', 0x6dff6d);
    this.T(W / 2, 46, `${r.score} PONTOS`, { scale: 3, origin: [0.5, 0], color: 0xffe14d });
    // (64: o desafio de estilo dá pontos de bônus; entram na conta mostrada)
    const bonusTxt = r.bonus ? `  +  ${r.bonus} BONUS DE ESTILO` : '';
    // (PONTOS: de onde veio cada ponto)
    const conta = r.points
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
        this.T(W / 2, y, `TIME HISTORICO LIBERADO${THEME.modern || !(r.style || r.points || r.itemsMode || r.dream) ? '' : r.style ? ' (ESTILO)' : r.points ? ' (PONTOS)' : r.itemsMode ? ' (ITENS)' : ' (DREAM)'}: ${t.name.toUpperCase()}!`, { origin: [0.5, 0], color: 0xffe14d });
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
      if (!isAdmin(p)) await submitScore({ name: p.name, score: r.score, baskets: r.fgm, assists: r.ast, pg: `${r.pg} | ${r.lineup ? lineupShort(r.lineup) : r.teamName || ''}${THEME.modern ? '' : r.style ? ' | ESTILO' : r.points ? ' | PONTOS' : r.itemsMode ? ' | ITENS' : r.dream ? ' | DREAM' : ''}` });
    } else this.T(W / 2, y, 'CONVIDADO: ENTRE NUMA CONTA PARA SALVAR NO RANKING', { origin: [0.5, 0], color: 0xff9a4d });
    if (!this.sys.isActive() || gen !== this.gen) return;
    const rows = (await topScores(5, THEME.modern ? null : r.style ? 'estilo' : r.points ? 'pontos' : r.itemsMode ? 'itens' : r.dream ? 'dream' : 'classico')) || [];
    if (!this.sys.isActive() || gen !== this.gen) return;
    y = Math.max(y + 8, 150);
    this.T(W / 2, y, 'TOP 5', { origin: [0.5, 0], color: 0x6fa0ff });
    rows.forEach((row, i) => {
      const hl = p && row.name === p.name && row.score === r.score;
      const team = String(row.pg || '').split(' | ')[1] || '-';
      if (THEME.modern) return this.rankRow64(row, i, y + 12 + i * 10, hl ? 0x6dff6d : 0xd8d0ee, W / 2 - 170);
      this.T(W / 2, y + 12 + i * 10, `${i + 1}. ${row.name.padEnd(12)} ${String(row.score).padStart(4)}   ${r.dream ? team.slice(0, 29) : team.padEnd(13).slice(0, 13)}`, { origin: [0.5, 0], color: hl ? 0x6dff6d : 0xd8d0ee });
    });
    if (this.hireOffers) {
      this.T(W / 2, VIEW.H - 30, 'ENTER: CONTRATAR 1 JOGADOR (ESCOLHA ENTRE 3)    ESC: MENU', { origin: [0.5, 0], color: 0xffd23a });
      this.onEnter = () => this.scene.restart({ page: 'hire' });
      return;
    }
    this.T(W / 2, VIEW.H - 30, 'ENTER: JOGAR DE NOVO    ESC: MENU', { origin: [0.5, 0], color: 0xb8b0d0 });
    this.onEnter = () => (r.itemsMode ? this.scene.restart({ page: 'items' }) : this.scene.start('Select', { survival: true, survStyle: !!r.style, survPoints: !!r.points, survDream: !!r.dream }));
  }
}
