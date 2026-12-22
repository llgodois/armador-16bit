import Phaser from 'phaser';
import { VIEW, DIFFICULTY, MODES } from '../config.js';
import { playerTexKey, legendTexKey } from '../art/sprites.js';
import { addPlayerArt } from '../ui/portrait.js';
import { TEAMS, FRANCHISES, franchiseOf, historicOf, POS, teamHudColor, fmtHeight } from '../data/teams.js';
import { BUILDS, buildById, buildForPlayer } from '../data/builds.js';
import { LEGENDS } from '../data/legends.js';
import PixelText from '../ui/PixelText.js';
import { drawPanel } from '../ui/widgets.js';
import { sfx } from '../audio/sfx.js';
import { SHOT_PROFILES } from '../game/skills.js';
import { BADGES, badgesOf } from '../data/badges.js';
import { createChampionship } from '../data/championship.js';
import { isUnlocked, unlockOf, isTeamUnlocked, historicRequirement, teamBest, lockText, dreamProgress } from '../data/unlocks.js';
import { DREAM_TEAM, DREAM_ID } from '../data/dreamteam.js';
import { THEME } from '../ui/theme.js';
import { loadCareer, careerCompUnlocked, careerCompPG, careerOverall, careerMVP, CAREER_COMP_OVR } from '../data/career.js';
import { HANDLERS, challengeTeam, handlerUnlocked, handlerBest, STAT_LABEL } from '../game/handlers.js';
import { draftEnter, draftNav, draftNext, drawDraft, draftTex, ratingOf } from '../game/dreamDraft.js';
import { historicsOf, verIndex, seasonOf } from '../game/eras.js';

const BARS = [['three', '3PT'], ['mid', 'MEI'], ['fin', 'FIN'], ['pass', 'PAS'], ['spd', 'VEL'], ['def', 'DEF']];
const DIFF_IDS = Object.keys(DIFFICULTY);
const MODE_IDS = Object.keys(MODES);
const PROFILE_IDS = Object.keys(SHOT_PROFILES);
const SERIES = [1, 3];
const STEP_NAMES = { draft: 'MONTE SEU TIME', home: 'SEU TIME', pg: 'ARMADOR', away: 'ADVERSARIO', rules: 'REGRAS', go: 'CONFIRMAR' };

// =====================================================================
//  MONTE SEU JOGO — em ETAPAS (uma coisa por tela):
//   1 seu time (Leste/Oeste -> time -> atual/histórico)  2 seu armador (do time ou lenda)
//   3 adversário  4 estilo + arremesso  5 dificuldade + modo (+ série)  6 confirmar
//  ENTER/A avança · ESC/B volta · setas navegam
// =====================================================================
export default class SelectScene extends Phaser.Scene {
  constructor() {
    super('Select');
  }

  init(data) {
    this.champMode = !!(data && data.champ);
    this.street = !!(data && data.street);
    this.survival = !!(data && data.survival);
    this.survStyle = !!(data && data.survStyle); // Competitivo ESTILO (16-bit)
    this.survPoints = !!(data && data.survPoints); // Competitivo PONTOS (16-bit)
    this.survItems = !!(data && data.survItems); // Competitivo COM ITENS (16-bit)
    this.survDream = !!(data && data.survDream);
    this.survTime = !!(data && data.survTime); // Competitivo TEMPO (16-bit)
    this.survCoach = !!(data && data.survCoach); // Competitivo TREINADOR (16-bit) // Competitivo DREAM TEAM (16-bit): contra o Dream Team 92
    // nos outros submodos o Dream Team vira jogável (aba DREAM) depois de liberar todos os times
    this.dreamTab = this.survival && !this.survDream;
    this.items = (data && data.items) || [];
    // cada submodo da Sobrevivência tem a sua lista de times liberados
    this.unlockMode = this.survStyle ? 'estilo' : this.survPoints ? 'pontos' : this.survItems ? 'itens' : this.survDream ? 'dream' : this.survCoach ? 'treinador' : this.survTime ? 'tempo' : 'classico';
    // fora do Arcade, lendas bloqueadas precisam ser desbloqueadas (desafio ou moedas)
    this.locks = this.champMode || this.street || this.survival;
  }

  // (16-bit) condutores (Jordan, LeBron, Jokić...): viram o SEU armador em qualquer time, como as lendas.
  // Ficam na lista com cadeado até você cumprir o desafio (numa partida, com o time dele, neste modo).
  pgHandlers() {
    if (THEME.modern || this.survDream) return [];
    if (!this.handlerList) {
      this.handlerList = HANDLERS.map((h) => {
        const t = challengeTeam(h);
        const p = t && [...t.players, ...(Array.isArray(t.bench) ? t.bench : [])].find((x) => x.name === h.name);
        return p ? { h, p } : null;
      }).filter(Boolean);
    }
    return this.handlerList;
  }
  handlerLocked(e) {
    return !!(this.locks && !handlerUnlocked(this.registry.get('profile'), e.p.name, this.unlockMode));
  }
  selHandler() {
    return this.sel.handler ? this.pgHandlers().find((e) => e.p.name === this.sel.handler) || null : null;
  }

  // etapa do armador: todos os escolhíveis (o do time, condutores, lendas), em 2 abas: LIBERADOS / BLOQUEADOS
  pgEntries() {
    const hs = this.pgHandlers();
    // seu jogador da carreira (só no Competitivo 16-bit, fora do Dream)
    if (this.careerC === undefined) this.careerC = this.survival && !THEME.modern && !this.survDream ? loadCareer() : null;
    const cr = this.careerC && this.careerC.player ? this.careerC : null;
    return [
      { kind: 't', lock: false },
      ...(cr ? [{ kind: 'c', lock: !careerCompUnlocked(cr) }] : []),
      ...hs.map((e) => ({ kind: 'h', e, lock: this.handlerLocked(e) })),
      ...LEGENDS.map((l, i) => ({ kind: 'l', li: i + 1, lock: this.legendLocked(i + 1) })),
    ];
  }
  pgVisible(tab) {
    return this.pgEntries().filter((x) => x.lock === (tab === 1));
  }
  pgApply(x) {
    this.sel.career = !!(x && x.kind === 'c');
    this.sel.handler = x && x.kind === 'h' ? x.e.p.name : null;
    this.sel.legend = x && x.kind === 'l' ? x.li : 0;
  }

  legendLocked(i) {
    if (!this.locks || !i) return false;
    return !isUnlocked(this.registry.get('profile'), LEGENDS[i - 1].id);
  }

  create() {
    this.cameras.main.setBackgroundColor('#0b0b14');
    this.careerC = undefined; // (relido a cada abertura: a carreira pode ter mudado)
    const prev = this.registry.get('setup') || { home: 'ondas', away: 'astros', build: 'chutador' };
    this.sel = {
      home: this.frIndex(prev.home),
      away: this.frIndex(prev.away),
      homeH: !!TEAMS.find((t) => t.id === prev.home && t.era),
      awayH: !!TEAMS.find((t) => t.id === prev.away && t.era),
      build: Math.max(0, BUILDS.findIndex((b) => b.id === prev.build)),
      legend: prev.legend ? LEGENDS.findIndex((l) => l.id === prev.legend) + 1 : 0,
      diff: Math.max(0, DIFF_IDS.indexOf(prev.diff || 'normal')),
      mode: Math.max(0, MODE_IDS.indexOf(prev.mode || 'pontos')),
      profile: Math.max(0, PROFILE_IDS.indexOf(prev.profile || 'normal')),
      series: 0,
      mates: prev.matesOnCommand ? 1 : 0,
      homeD: false,
      awayD: false,
    };
    if (this.team('home') === this.team('away')) this.sel.away = (this.sel.home + 1) % FRANCHISES.length;
    // o estilo (build) não é escolhido: é o do armador (ponto forte dele)
    this.steps = this.champMode || this.survival ? ['home', 'pg', 'rules', 'go'] : ['home', 'pg', 'away', 'rules', 'go'];
    // DREAM TEAM: você monta o time com jogadores dos times liberados (o PG é você)
    this.draft = null;
    this.sel.homeC = !!this.survDream;
    if (this.survDream) {
      this.steps = ['draft', 'rules', 'go'];
      // (sem a etapa do armador: a lenda escolhida em outro modo entrava no lugar do PG montado)
      this.sel.legend = 0;
    }
    // COMPETITIVO: o adversário é sempre o mesmo — Chicago Bulls 96 (Jordan) — para o ranking ser justo
    if (this.survival) {
      this.sel.away = FRANCHISES.findIndex((t) => t.id === 'touros');
      this.sel.awayH = true;
      this.sel.awayD = this.survDream; // DREAM TEAM: o adversário é o Dream Team 92
      this.sel.homeD = this.dreamTab && prev.home === DREAM_ID;
    }
    this.step = 0;
    // a cena é reaproveitada entre partidas: zera a trava de 'já iniciou' e a mensagem
    this.started = false;
    this.flash = null;
    this.enterStep();

    const bg = this.add.graphics();
    for (let x = 0; x < VIEW.W; x += 6) bg.fillStyle([0x2b1f15, 0x261b13, 0x2f2217][(x / 6) % 3]).fillRect(x, 0, 6, VIEW.H);
    bg.fillStyle(0x0b0b14, 0.75).fillRect(0, 0, VIEW.W, VIEW.H);
    this.g = this.add.graphics();
    this.dyn = [];
    const kb = this.input.keyboard;
    const nav = (dx, dy) => {
      this.nav(dx, dy);
      sfx.play('select');
      this.refresh();
    };
    kb.on('keydown-UP', () => nav(0, -1));
    kb.on('keydown-W', () => nav(0, -1));
    kb.on('keydown-DOWN', () => nav(0, 1));
    kb.on('keydown-S', () => nav(0, 1));
    kb.on('keydown-LEFT', () => nav(-1, 0));
    kb.on('keydown-A', () => nav(-1, 0));
    kb.on('keydown-RIGHT', () => nav(1, 0));
    kb.on('keydown-D', () => nav(1, 0));
    kb.on('keydown-V', () => {
      const s = this.steps[this.step];
      if (s === 'home' || s === 'away') {
        this.sel[s + 'H'] = !this.sel[s + 'H'];
        this.cur.ver = this.sel[s + 'H'] ? 1 : 0;
        sfx.play('select');
        this.refresh();
      }
    });
    kb.on('keydown-M', () => sfx.toggleMute());
    kb.on('keydown-ESC', () => this.back());
    kb.on('keydown-ENTER', () => this.next());
    this.refresh();
  }

  // ------------------------------------------------------------------ dados
  frIndex(id) {
    const t = TEAMS.find((x) => x.id === id);
    return Math.max(0, FRANCHISES.findIndex((f) => f.id === (t ? franchiseOf(t) : id)));
  }
  team(side) {
    const fr = FRANCHISES[this.sel[side]];
    return (this.sel[side + 'H'] && historicOf(fr.id)) || fr;
  }
  confList(conf) {
    if (conf === 'D') return [DREAM_TEAM];
    return FRANCHISES.filter((t) => t.conf === conf).sort((a, b) => a.name.localeCompare(b.name));
  }
  star() {
    const legend = this.sel.legend ? LEGENDS[this.sel.legend - 1] : null;
    const home = this.team('home');
    if (this.sel.career && this.careerC) {
      const ci = careerCompPG(this.careerC);
      return { info: ci, tex: legendTexKey(this, ci, home) };
    }
    const hd = !legend && this.selHandler();
    if (hd) return { info: hd.p, tex: legendTexKey(this, { ...hd.p, id: `bh_${hd.p.name}` }, home) };
    return { info: legend || home.players[0], tex: legend ? legendTexKey(this, legend, home) : (home.draft && draftTex(this, home, 0)) || playerTexKey(home.id, 0) };
  }

  // estado de navegação da etapa atual
  enterStep() {
    const s = this.steps[this.step];
    if (s === 'draft') return draftEnter(this);
    if (s === 'home' || s === 'away') {
      const fr = FRANCHISES[this.sel[s]];
      const list = this.confList(fr.conf);
      this.cur = { focus: 'grid', conf: fr.conf, idx: Math.max(0, list.indexOf(fr)), ver: this.sel[s + 'H'] ? 1 : 0 };
      if (this.sel[s + 'D']) Object.assign(this.cur, { conf: 'D', idx: 0, ver: 0 });
    } else if (s === 'pg') {
      if (this.sel.handler && !this.selHandler()) this.sel.handler = null;
      const all = this.pgEntries();
      const isCur = (x) => (x.kind === 'c' ? !!this.sel.career : this.sel.career ? false : x.kind === 'h' ? x.e.p.name === this.sel.handler : x.kind === 'l' ? x.li === this.sel.legend && !this.sel.handler : !this.sel.handler && !this.sel.legend);
      const now = all.find(isCur) || all[0];
      const tab = now.lock ? 1 : 0;
      this.cur = { tab, idx: Math.max(0, this.pgVisible(tab).indexOf(now)) };
    }
    else this.cur = { row: 0 };
  }

  nav(dx, dy) {
    const s = this.steps[this.step];
    if (s === 'draft') return draftNav(this, dx, dy);
    const c = this.cur;
    if (s === 'home' || s === 'away') {
      if (c.focus === 'tabs') {
        if (dx) {
          const confs = s === 'home' && this.dreamTab ? ['E', 'W', 'D'] : ['E', 'W'];
          c.conf = confs[(confs.indexOf(c.conf) + dx + confs.length) % confs.length];
          c.idx = 0;
          this.sel[s + 'D'] = c.conf === 'D';
          if (c.conf !== 'D') {
            this.sel[s] = FRANCHISES.indexOf(this.confList(c.conf)[0]);
            this.sel[s + 'H'] = c.ver === 1;
          }
        }
        if (dy > 0) c.focus = 'grid';
      } else if (c.focus === 'grid') {
        const n = this.confList(c.conf).length;
        if (dy < 0 && c.idx < 2) c.focus = 'tabs';
        else if (dy) c.idx = Math.max(0, Math.min(n - 1, c.idx + dy * 2));
        if (dx) c.idx = Math.min(n - 1, c.idx % 2 === 0 ? c.idx + 1 : c.idx - 1);
        // pré-visualiza na hora
        this.sel[s + 'D'] = c.conf === 'D';
        if (c.conf !== 'D') {
          this.sel[s] = FRANCHISES.indexOf(this.confList(c.conf)[c.idx]);
          this.sel[s + 'H'] = c.ver === 1;
        }
      } else if (c.focus === 'ver' && (dx || dy)) {
        c.ver = 1 - c.ver;
        this.sel[s + 'H'] = c.ver === 1;
      }
    } else if (s === 'pg') {
      // ESQ/DIR troca a aba (LIBERADOS / BLOQUEADOS); CIMA/BAIXO anda na lista
      if (dx) {
        c.tab = 1 - c.tab;
        c.idx = 0;
      }
      const vis = this.pgVisible(c.tab);
      if (dy && vis.length) c.idx = (c.idx + dy + vis.length) % vis.length;
      if (vis.length) this.pgApply(vis[c.idx]);
      else this.pgApply(null);
    } else if (s === 'rules') {
      const rows = this.rowsOf(s);
      if (dy) c.row = (c.row + dy + rows.length) % rows.length;
      if (dx) {
        const key = rows[c.row];
        const n = { build: BUILDS.length, profile: PROFILE_IDS.length, diff: DIFF_IDS.length, mode: MODE_IDS.length, series: SERIES.length, mates: 2 }[key];
        this.sel[key] = (this.sel[key] + dx + n) % n;
      }
    }
  }

  rowsOf() {
    // (16-bit) colegas arremessam sozinhos ou só quando você manda
    const m = THEME.modern ? [] : ['mates'];
    if (this.survival) return ['profile', ...m]; // competitivo: dificuldade fixa no DIFICIL
    return this.champMode ? ['profile', 'diff', 'mode', 'series', ...m] : ['profile', 'diff', 'mode', ...m];
  }

  buildOf() {
    return buildById(buildForPlayer(this.star().info));
  }

  next() {
    sfx.play('select');
    const s = this.steps[this.step];
    const c = this.cur;
    if (s === 'draft') return draftNext(this);
    if ((s === 'home' || s === 'away') && c.focus !== 'ver' && !(c.conf === 'D' && c.focus === 'grid')) {
      if (c.focus === 'tabs') c.focus = 'grid';
      else c.focus = 'ver';
      return this.refresh();
    }
    // fora do Arcade, a versão histórica precisa ser liberada no Competitivo
    if ((s === 'home' || s === 'away') && this.locks && !isTeamUnlocked(this.registry.get('profile'), this.team(s), this.unlockMode)) {
      const t = this.team(s);
      const fr = FRANCHISES[this.sel[s]];
      const d = t.dream ? dreamProgress(this.registry.get('profile'), this.unlockMode) : null;
      this.flash = d ? `BLOQUEADO: LIBERE TODOS OS HISTORICOS DESTE MODO (${d.have}/${d.total})` : `BLOQUEADO: FACA ${lockText(t, this.unlockMode)} NO COMPETITIVO`;
      sfx.play('buzzer');
      return this.refresh();
    }
    // (16-bit) pode jogar de Bulls 96 contra o Bulls 96: o adversário entra com o uniforme claro
    if (s === 'home' && this.survival && THEME.modern && this.team('home') === this.team('away')) {
      this.flash = 'NO COMPETITIVO O ADVERSARIO E O BULLS 96: ESCOLHA OUTRO TIME';
      return this.refresh();
    }
    if (s === 'away' && this.team('away') === this.team('home')) {
      this.flash = 'ESCOLHA UM ADVERSARIO DIFERENTE DO SEU TIME';
      return this.refresh();
    }
    if (s === 'pg' && this.sel.career && this.careerC && !careerCompUnlocked(this.careerC)) {
      this.flash = `BLOQUEADO: SEJA MVP NA CARREIRA E CHEGUE A ${CAREER_COMP_OVR} DE OVERALL`;
      sfx.play('buzzer');
      return this.refresh();
    }
    if (s === 'pg' && this.selHandler() && this.handlerLocked(this.selHandler())) {
      const e = this.selHandler();
      this.flash = `BLOQUEADO: ${e.h.req} ${STAT_LABEL[e.h.stat]} NUMA PARTIDA COM O ${e.h.label.toUpperCase()}`;
      sfx.play('buzzer');
      return this.refresh();
    }
    if (s === 'pg' && this.legendLocked(this.sel.legend)) {
      const u = unlockOf(LEGENDS[this.sel.legend - 1].id);
      this.flash = `BLOQUEADO: ${u ? u.desc.toUpperCase() + ' OU ' + u.price + ' MOEDAS' : 'COMPETITIVO'}`;
      sfx.play('buzzer');
      return this.refresh();
    }
    if (s === 'go') return this.start();
    this.step++;
    this.flash = null;
    this.enterStep();
    this.refresh();
  }

  back() {
    sfx.play('select');
    const s = this.steps[this.step];
    if ((s === 'home' || s === 'away') && this.cur.focus === 'ver') {
      this.cur.focus = 'grid';
      return this.refresh();
    }
    if (this.step === 0) return this.scene.start('Title');
    this.step--;
    this.enterStep();
    this.refresh();
  }

  start() {
    if (this.started) return;
    this.started = true;
    const setup = {
      home: this.team('home').id,
      away: this.team('away').id,
      build: this.buildOf().id,
      legend: this.sel.legend ? LEGENDS[this.sel.legend - 1].id : null,
      diff: DIFF_IDS[this.sel.diff],
      mode: MODE_IDS[this.sel.mode],
      profile: PROFILE_IDS[this.sel.profile],
      matesOnCommand: !THEME.modern && this.sel.mates === 1,
      street: this.street,
      survival: this.survival,
      survStyle: this.survival && this.survStyle,
      survPoints: this.survival && this.survPoints,
      survItems: this.survival && this.survItems,
      survDream: this.survival && this.survDream,
      survCoach: this.survival && this.survCoach,
      survTime: this.survival && this.survTime,
      // time montado (DREAM TEAM): elenco próprio, uniforme do time do seu PG
      ...(this.sel.homeC ? { roster: this.team('home').players, bench: this.team('home').bench, draft: true, sources: this.team('home').sources } : {}),
      items: this.survival && this.survItems ? this.items : [],
    };
    // (16-bit) condutor escolhido: entra como o seu armador, vestindo o uniforme do seu time
    // seu jogador da carreira (atributos limitados a 92 no Competitivo)
    if (this.sel.career && this.careerC && !setup.roster) {
      setup.customPG = careerCompPG(this.careerC);
      setup.legend = null;
    }
    const hd = !this.sel.career && !this.sel.legend && this.selHandler();
    if (hd && !setup.roster) {
      setup.customPG = { ...hd.p, id: `bh_${hd.p.name}` };
      setup.handler = hd.p.name;
    }
    if (this.survival) {
      setup.mode = 'pontos';
      setup.diff = 'dificil';
    }
    this.registry.set('setup', setup);
    if (this.champMode) {
      createChampionship(setup, SERIES[this.sel.series]);
      this.scene.start('Championship');
    } else this.scene.start('Game', setup);
  }

  // ------------------------------------------------------------------ desenho
  T(x, y, s, o = {}) {
    const t = new PixelText(this, x, y, s, o);
    this.dyn.push(t);
    return t;
  }
  // who = { info, colors, index }: na versão 3D vira retrato do jogador cartoon
  sprite(x, y, tex, scale = 2, who = null) {
    const spr = addPlayerArt(this, x, y, tex, scale, who);
    this.dyn.push({ destroy: () => spr.destroy() });
  }

  refresh() {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
    this.g.clear();
    const W = VIEW.W;
    const s = this.steps[this.step];
    // cabeçalho: título + trilha das etapas
    this.T(W / 2, 4, this.survival ? (this.survStyle ? 'COMPETITIVO ESTILO' : this.survPoints ? 'COMPETITIVO PONTOS' : this.survItems ? 'COMPETITIVO COM ITENS' : this.survDream ? 'COMPETITIVO DREAM TEAM' : this.survCoach ? 'COMPETITIVO TREINADOR' : this.survTime ? 'COMPETITIVO TEMPO' : 'COMPETITIVO') : this.champMode ? 'CAMPEONATO' : this.street ? 'RUA 3X3' : 'MONTE SEU JOGO', { scale: 2, origin: [0.5, 0], color: 0xffe14d });
    const parts = this.steps.map((k, i) => `${i + 1} ${STEP_NAMES[k]}`);
    let x = 12;
    const total = parts.join('   ').length * 6;
    x = Math.round((W - total) / 2);
    parts.forEach((p, i) => {
      this.T(x, 22, p, { color: i === this.step ? 0xffe14d : i < this.step ? 0x6dff6d : 0x5a5270 });
      x += (p.length + 3) * 6;
    });
    ({ draft: () => drawDraft(this), home: () => this.drawTeamStep('home'), away: () => this.drawTeamStep('away'), pg: () => this.drawPgStep(), rules: () => this.drawRows('rules'), go: () => this.drawConfirm() })[s]();
    if (this.flash) this.T(W / 2, 236, this.flash, { origin: [0.5, 0], color: 0xff7b6b });
    const hint = {
      draft: 'CIMA/BAIXO JOGADOR  ESQ/DIR POSICAO  ENTER/A ESCOLHE  ESC/B VOLTA',
      home: 'SETAS ESCOLHEM  ENTER/A CONFIRMA  V/Y ATUAL-HISTORICO  ESC/B VOLTA',
      away: 'SETAS ESCOLHEM  ENTER/A CONFIRMA  V/Y ATUAL-HISTORICO  ESC/B VOLTA',
      pg: 'CIMA/BAIXO ESCOLHE  ESQ/DIR TROCA A ABA  ENTER/A CONFIRMA  ESC/B VOLTA',
      rules: 'CIMA/BAIXO LINHA  ESQ/DIR MUDA  ENTER/A CONFIRMA  ESC/B VOLTA',
      go: 'ENTER/A JOGAR   ESC/B VOLTA',
    }[s];
    this.T(W / 2, 256, hint, { origin: [0.5, 0], color: 0x7a7290 });
  }

  // Etapa de time: abas Leste/Oeste, 15 times em 2 colunas e a prévia do time (atual ou histórico)
  drawTeamStep(side) {
    const g = this.g;
    const c = this.cur;
    drawPanel(g, 8, 34, 228, 214, c.focus === 'ver' ? 0x6fa0ff : 0xffe14d);
    const tabs = side === 'home' && this.dreamTab ? [['E', 'LESTE', 46], ['W', 'OESTE', 122], ['D', 'DREAM', 198]] : [['E', 'LESTE', 66], ['W', 'OESTE', 178]];
    const tw = tabs.length === 3 ? 72 : 88;
    tabs.forEach(([cf, name, tx]) => {
      const on = c.conf === cf;
      if (on) g.fillStyle(c.focus === 'tabs' ? 0xffe14d : 0x6fa0ff, 0.25).fillRect(tx - tw / 2, 40, tw, 12);
      this.T(tx, 42, on ? `< ${name} >` : name, { origin: [0.5, 0], color: on ? (c.focus === 'tabs' ? 0xffe14d : 0xffffff) : 0x5a5270 });
    });
    const list = this.confList(c.conf);
    list.forEach((t, i) => {
      const tx = 16 + (i % 2) * 110;
      const ty = 60 + Math.floor(i / 2) * 22;
      const on = i === c.idx && c.focus !== 'tabs';
      if (on) g.fillStyle(c.focus === 'grid' ? 0xffe14d : 0x6fa0ff, 0.22).fillRect(tx - 4, ty - 3, 106, 20);
      g.fillStyle(Phaser.Display.Color.HexStringToColor(t.colors.jersey).color, 1).fillRect(tx, ty, 5, 14);
      this.T(tx + 9, ty, t.city.slice(0, 16), { color: on ? 0xffe14d : 0x9a92b0 });
      this.T(tx + 9, ty + 8, t.name.slice(0, 16), { color: on ? 0xffffff : teamHudColor(t) });
    });

    // prévia
    const team = this.team(side);
    const fr = FRANCHISES[this.sel[side]];
    // época escolhida (várias por franquia; ESQ/DIR troca)
    const hs = historicsOf(fr.id);
    const h = team.era ? team : hs[verIndex(this, side, fr)] || historicOf(fr.id);
    drawPanel(g, 244, 34, 228, 214, teamHudColor(team));
    this.T(252, 40, side === 'home' ? 'SEU TIME' : 'ADVERSARIO', { color: 0x7a7290 });
    this.T(252, 50, team.name, { scale: 2, color: teamHudColor(team) });
    this.T(464, 42, team.city, { origin: [1, 0], color: 0xb8b0d0 });
    this.T(252, 68, team.style.slice(0, 36), { color: 0xd8d0ee });
    this.sprite(268, 120, playerTexKey(team.id, 0), 2, { info: team.players[0], colors: team.colors, index: 0 });
    const p0 = team.players[0];
    this.T(286, 84, p0.name.slice(0, 26), { color: 0xffffff });
    this.T(286, 94, `${p0.nick}  ${fmtHeight(p0.cm)}  NOTA ${ratingOf(p0)}`, { color: 0xffe14d });
    // nota do time (média dos 5)
    this.T(464, 56, `NOTA ${Math.round(team.players.reduce((a, p) => a + ratingOf(p), 0) / team.players.length)}`, { origin: [1, 0], color: 0xffe14d });
    const bad = badgesOf(p0).map((b) => BADGES[b].name);
    if (bad.length) this.T(286, 104, bad.join(', ').slice(0, 30), { color: 0x6fa0ff });
    this.T(428, 115, 'NOTA', { origin: [1, 0], color: 0x5a5270 });
    this.T(464, 115, 'ALT', { origin: [1, 0], color: 0x5a5270 });
    team.players.forEach((p, i) => {
      const ry = 126 + i * 10;
      const o = ratingOf(p);
      this.T(252, ry, POS[i], { color: 0x7a7290 });
      this.T(270, ry, p.name.slice(0, 22), { color: i === 0 ? 0xffe14d : 0xd8d0ee });
      this.T(428, ry, String(o), { origin: [1, 0], color: o >= 90 ? 0x6dff6d : o >= 80 ? 0xffe14d : 0xb8b0d0 });
      this.T(464, ry, fmtHeight(p.cm), { origin: [1, 0], color: p.cm >= 208 ? 0x6fa0ff : 0xb8b0d0 });
    });
    if (team.dream) {
      // Dream Team (aba DREAM): sem épocas; liberado com todos os times do modo
      const d = dreamProgress(this.registry.get('profile'), this.unlockMode);
      const open = !this.locks || isTeamUnlocked(this.registry.get('profile'), team, this.unlockMode);
      g.fillStyle(0x3a3352, 1).fillRect(250, 178, 216, 1);
      this.T(358, 186, 'CARTAS DOURADAS: OS MELHORES DO JOGO', { origin: [0.5, 0], color: 0xffd23a });
      this.T(358, 200, open ? 'LIBERADO!' : `HISTORICOS LIBERADOS NESTE MODO: ${d.have}/${d.total}`, { origin: [0.5, 0], color: open ? 0x6dff6d : 0xff7b6b });
      this.T(358, 216, open ? 'ENTER PARA JOGAR COM ELE' : 'LIBERE TODOS PARA JOGAR COM ELE', { origin: [0.5, 0], color: 0x7a7290 });
      return;
    }
    // versões
    const vy = 182;
    g.fillStyle(0x3a3352, 1).fillRect(250, vy - 4, 216, 1);
    const hLocked = h && this.locks && !isTeamUnlocked(this.registry.get('profile'), h, this.unlockMode);
    const hLabel = h ? `HIST ${seasonOf(h)}${hs.length > 1 ? ` <${hs.indexOf(h) + 1}/${hs.length}>` : ''}${hLocked ? '  [X]' : ''}` : 'HISTORICO';
    [['ATUAL 2026-27', 0], [hLabel, 1]].forEach(([label, k]) => {
      const on = c.ver === k;
      const y = vy + k * 14;
      if (on) g.fillStyle(c.focus === 'ver' ? 0xffe14d : 0x6fa0ff, 0.2).fillRect(250, y - 3, 216, 12);
      this.T(256, y, `${on ? '> ' : '  '}${label}`, { color: on ? (c.focus === 'ver' ? 0xffe14d : 0xffffff) : 0x7a7290 });
    });
    // bloqueada: o que falta aparece aqui (na linha da versão não cabe)
    if (hLocked && c.ver === 1) this.T(358, 216, `FALTA: ${lockText(h, this.unlockMode)}`, { origin: [0.5, 0], color: 0xff7b6b });
    else this.T(358, 216, c.focus === 'ver' ? (hs.length > 1 ? 'CIMA/BAIXO  ESQ/DIR EPOCA  ENTER' : 'CIMA/BAIXO E ENTER') : 'ENTER PARA A VERSAO', { origin: [0.5, 0], color: 0x7a7290 });
  }

  // Etapa do armador: o do time ou uma das lendas
  drawPgStep() {
    const g = this.g;
    const c = this.cur;
    const home = this.team('home');
    drawPanel(g, 8, 34, 200, 214, 0xffe14d);
    // abas: LIBERADOS / BLOQUEADOS (ESQ/DIR troca)
    const vis = this.pgVisible(c.tab);
    const nLock = this.pgEntries().filter((x) => x.lock).length;
    const tabs = [['LIBERADOS', 14, this.pgEntries().length - nLock], ['BLOQUEADOS', 110, nLock]];
    tabs.forEach(([name, x, n], t) => {
      const on = t === c.tab;
      if (on) g.fillStyle(t ? 0xff7b6b : 0x6dff6d, 0.22).fillRect(x - 2, 38, 92, 11);
      this.T(x, 40, `${name} ${n}`, { color: on ? (t ? 0xff7b6b : 0x6dff6d) : 0x5a5270 });
    });
    const labelOf = (x) => (x.kind === 'c' ? `${this.careerC.player.name} (CARREIRA)` : x.kind === 't' ? `DO TIME: ${home.players[0].name}` : x.kind === 'h' ? x.e.p.name : `${String(x.li).padStart(2, ' ')} ${LEGENDS[x.li - 1].name}`);
    const ROWS = 16;
    const start = Math.max(0, Math.min(vis.length - ROWS, c.idx - 8));
    if (!vis.length) this.T(108, 120, c.tab ? 'NADA BLOQUEADO!' : 'NADA LIBERADO', { origin: [0.5, 0], color: 0x7a7290 });
    for (let k = 0; k < ROWS && start + k < vis.length; k++) {
      const i = start + k;
      const x = vis[i];
      const on = i === c.idx;
      const y = 54 + k * 12;
      if (on) g.fillStyle(0xffe14d, 0.22).fillRect(12, y - 2, 192, 11);
      this.T(16, y, `${x.lock ? '[X] ' : ''}${labelOf(x)}`.slice(0, 31), { color: on ? (x.lock ? 0xff7b6b : 0xffe14d) : x.lock ? 0x8a7a90 : x.kind === 't' ? 0x6fa0ff : x.kind === 'c' ? 0x3ad6ff : x.kind === 'h' ? 0xffd23a : 0xd8d0ee });
    }
    const cx = vis[c.idx] || { kind: 't' };
    const { info, tex } = this.star();
    drawPanel(g, 216, 34, 256, 214, teamHudColor(home));
    const hsel = cx.kind === 'h' ? cx.e : null;
    if (cx.kind === 'c' && cx.lock) {
      const ccr = this.careerC;
      this.T(344, 226, `DESAFIO: SER MVP NA CARREIRA E TER ${CAREER_COMP_OVR}`, { origin: [0.5, 0], color: 0xff7b6b });
      this.T(344, 236, `MVP: ${careerMVP(ccr) ? 'OK' : 'AINDA NAO'}  -  OVERALL HOJE: ${careerOverall(ccr)}`, { origin: [0.5, 0], color: 0xffd23a });
    }
    this.T(224, 40, cx.kind === 'c' ? `SEU JOGADOR DA CARREIRA NO ${home.name.toUpperCase()}` : hsel ? `CONDUTOR NO ${home.name.toUpperCase()} (VIRA O SEU ARMADOR)` : cx.kind === 'l' ? `LENDA ${cx.li}/${LEGENDS.length}  NO ${home.name.toUpperCase()}` : `ARMADOR DO ${home.name.toUpperCase()}`, { color: 0x7a7290 });
    // condutor bloqueado: o desafio e o seu melhor até agora (neste modo)
    if (hsel && this.handlerLocked(hsel)) {
      const best = handlerBest(this.registry.get('profile'), hsel.p.name, this.unlockMode);
      this.T(344, 226, `DESAFIO: ${hsel.h.req} ${STAT_LABEL[hsel.h.stat]} NUMA PARTIDA`, { origin: [0.5, 0], color: 0xff7b6b });
      this.T(344, 236, `COM O ${hsel.h.label.toUpperCase()}  -  SEU MELHOR: ${best}`, { origin: [0.5, 0], color: 0xffd23a });
    }
    this.sprite(250, 130, tex, 3, { info, colors: this.team('home').colors, index: 0 });
    this.T(280, 56, info.name.slice(0, 30), { color: 0xffffff });
    this.T(280, 66, `${info.nick}  ${fmtHeight(info.cm)}`, { color: 0xffe14d });
    const bad = badgesOf(info).map((b) => BADGES[b].name);
    this.T(280, 78, (bad.length ? bad.join(', ') : info.desc || '').slice(0, 30), { color: bad.length ? 0x6fa0ff : 0xd8d0ee });
    if (info.desc && bad.length) this.T(280, 88, info.desc.slice(0, 30), { color: 0xd8d0ee });
    // o estilo vem do próprio armador (ponto forte dele)
    const b = this.buildOf();
    this.T(280, 102, `ESTILO: ${b.name.toUpperCase()}`, { color: 0x6dff6d });
    const words = b.desc.split(' ');
    const lines = [''];
    for (const w of words) {
      if ((lines[lines.length - 1] + ' ' + w).trim().length > 30) lines.push(w);
      else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim();
    }
    lines.slice(0, 3).forEach((l, k) => this.T(280, 112 + k * 9, l, { color: 0xb8b0d0 }));
    BARS.forEach(([k, lbl], i) => {
      const bx = 230;
      const by = 146 + i * 13;
      this.T(bx, by, lbl, { color: 0xb8b0d0 });
      const v = info.r[k];
      g.fillStyle(0x3a3352).fillRect(bx + 24, by + 1, 170, 6);
      g.fillStyle(v >= 90 ? 0x6dff6d : v >= 75 ? 0xffe14d : 0xff7b6b).fillRect(bx + 24, by + 1, Math.round((170 * (Math.max(40, v) - 40)) / 59), 6);
      this.T(bx + 200, by, String(v), { color: 0xd8d0ee });
    });
  }

  // Etapas de opções (estilo/arremesso, dificuldade/modo/série): uma linha por escolha com explicação
  drawRows(s) {
    const g = this.g;
    const rows = this.rowsOf(s);
    const info = {
      build: () => ['ESTILO DO ARMADOR', BUILDS[this.sel.build].name, BUILDS[this.sel.build].desc],
      profile: () => ['PERFIL DE ARREMESSO', SHOT_PROFILES[PROFILE_IDS[this.sel.profile]].name, SHOT_PROFILES[PROFILE_IDS[this.sel.profile]].desc],
      diff: () => ['DIFICULDADE', DIFFICULTY[DIFF_IDS[this.sel.diff]].name, 'Afeta a defesa, os roubos, as dobras e o arremesso do adversario'],
      mode: () => ['MODO', MODES[MODE_IDS[this.sel.mode]].name, MODES[MODE_IDS[this.sel.mode]].desc],
      series: () => ['SERIES DO MATA-MATA', SERIES[this.sel.series] === 1 ? 'Jogo unico' : 'Melhor de 3', 'Quantos jogos tem cada serie'],
      mates: () => ['COLEGAS ARREMESSAM', this.sel.mates ? 'So quando voce manda' : 'Sozinhos', this.sel.mates ? 'Eles seguram e devolvem: X sem a bola manda arremessar ou atacar' : 'Os colegas decidem sozinhos quando arremessar'],
    };
    rows.forEach((key, i) => {
      const on = i === this.cur.row;
      const step = rows.length > 4 ? 40 : rows.length > 3 ? 50 : 64;
      const y = 40 + i * step;
      drawPanel(g, 40, y, VIEW.W - 80, step - 4, on ? 0xffe14d : 0x3a3352);
      const [title, value, desc] = info[key]();
      const small = step < 50;
      this.T(52, y + (small ? 5 : 8), title, { color: on ? 0xffe14d : 0x7a7290 });
      if (small) this.T(VIEW.W - 52, y + 5, on ? `<  ${value}  >` : value, { origin: [1, 0], color: on ? 0xffffff : 0xb8b0d0 });
      else this.T(VIEW.W / 2, y + 20, on ? `<  ${value}  >` : value, { scale: 2, origin: [0.5, 0], color: on ? 0xffffff : 0xb8b0d0 });
      this.T(VIEW.W / 2, y + (small ? 21 : step > 50 ? 40 : 33), desc.slice(0, 64), { origin: [0.5, 0], color: 0xd8d0ee });
    });
  }

  drawConfirm() {
    const g = this.g;
    const W = VIEW.W;
    const home = this.team('home');
    const { info, tex } = this.star();
    drawPanel(g, 20, 36, W - 40, 196, 0x6dff6d);
    this.T(W / 2, 44, 'TUDO PRONTO?', { scale: 2, origin: [0.5, 0], color: 0x6dff6d });
    this.sprite(70, 140, tex, 3, { info, colors: this.team('home').colors, index: 0 });
    this.T(110, 70, home.name, { scale: 2, color: teamHudColor(home) });
    this.T(110, 88, `${home.city}${home.era ? '  ' + home.era : ''}`, { color: 0xb8b0d0 });
    this.T(110, 100, `ARMADOR: ${info.name}`, { color: 0xffe14d });
    if (!this.champMode) {
      const away = this.team('away');
      this.T(W - 110, 70, away.name, { scale: 2, origin: [1, 0], color: teamHudColor(away) });
      this.T(W - 110, 88, `${away.city}${away.era ? '  ' + away.era : ''}`, { origin: [1, 0], color: 0xb8b0d0 });
      this.T(W / 2, 124, 'X', { scale: 2, origin: [0.5, 0], color: 0xffffff });
      this.sprite(W - 70, 140, playerTexKey(away.id, 0), 3, { info: away.players[0], colors: away.colors, index: 0 });
    } else this.T(W - 40, 72, 'CHAVE SORTEADA', { origin: [1, 0], color: 0x6fa0ff });
    if (this.survival) this.T(W / 2, 160, this.survDream ? 'ADVERSARIO: O DREAM TEAM DE 92 (CARTAS DOURADAS)' : 'ADVERSARIO FIXO DO COMPETITIVO: O BULLS DE 96', { origin: [0.5, 0], color: this.survDream ? 0xffd23a : 0xff9a4d });
    const lines = [
      `ESTILO ${this.buildOf().name} (DO ARMADOR)  -  ARREMESSO ${SHOT_PROFILES[PROFILE_IDS[this.sel.profile]].name}`,
      `${DIFFICULTY[DIFF_IDS[this.sel.diff]].name}  -  ${MODES[MODE_IDS[this.sel.mode]].name}${this.champMode ? '  -  ' + (SERIES[this.sel.series] === 1 ? 'JOGO UNICO' : 'MELHOR DE 3') : ''}`,
    ];
    lines.forEach((l, i) => this.T(W / 2, 176 + i * 12, l.toUpperCase(), { origin: [0.5, 0], color: 0xd8d0ee }));
    this.T(W / 2, 210, 'ENTER / A PARA JOGAR', { origin: [0.5, 0], color: 0x6dff6d });
  }
}
