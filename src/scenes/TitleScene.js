import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { addHoops, playerTexKey } from '../art/sprites.js';
import PixelText from '../ui/PixelText.js';
import { drawPanel, makeMenu, drawControls } from '../ui/widgets.js';
import { sfx } from '../audio/sfx.js';
import { load as loadChamp } from '../data/championship.js';
import { THEME } from '../ui/theme.js';
import { settings64 } from '../v3d/settings64.js'; // (só usado no 64)

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  init(data) {
    this.mode = (data && data.mode) || 'menu';
    this.padPage = !!(data && data.pad);
  }

  create() {
    const W = VIEW.W;
    const cam = this.cameras.main;
    cam.setScroll(0, 0);

    // Fundo: a quadra com uma jogada "congelada" e a câmera passeando devagar
    this.add.image(0, 0, 'court').setOrigin(0);
    addHoops(this);
    const cast = [
      ['ondas', 0, 240, 210, 6], ['astros', 0, 236, 192, 0], ['ondas', 1, 370, 150, 6], ['astros', 1, 356, 140, 0],
      ['ondas', 4, 268, 108, 6], ['astros', 4, 254, 96, 0], ['ondas', 2, 110, 150, 6], ['astros', 2, 124, 140, 0],
      ['ondas', 3, 70, 74, 6], ['astros', 3, 86, 70, 0],
    ];
    for (const [team, i, x, y, frame] of cast) {
      this.add.image(x, y, 'shadow').setDepth(1);
      this.add.sprite(x, y, playerTexKey(team, i), frame).setOrigin(0.5, 1).setDepth(y);
    }
    this.add.image(247, 211, 'ball_shadow').setDepth(1);
    const ball = this.add.image(247, 204, 'ball').setDepth(400);
    this.tweens.add({ targets: ball, y: 196, duration: 210, yoyo: true, repeat: -1, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: cam, scrollY: 40, duration: 6000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.add.rectangle(0, 0, VIEW.W, VIEW.H, 0x0b0b14, 0.55).setOrigin(0).setScrollFactor(0).setDepth(5000);
    const T = (x, y, s, o = {}) => new PixelText(this, x, y, s, { origin: [0.5, 0], depth: 5002, scroll: 0, ...o });
    const g = this.add.graphics().setScrollFactor(0).setDepth(5001);

    sfx.music('menu');
    if (this.mode === 'controls') {
      drawPanel(g, 14, 10, W - 28, VIEW.H - 20, 0x6dff6d);
      T(W / 2, 16, this.padPage ? 'CONTROLES - JOYSTICK' : 'CONTROLES - TECLADO', { scale: 2, color: 0x6dff6d });
      const g2 = this.add.graphics().setScrollFactor(0).setDepth(5002);
      drawControls(this, g2, 24, 40, W - 44, 5003, this.padPage);
      // os textos do drawControls nascem presos ao mundo: fixa na tela
      this.children.list.forEach((o) => (o.type === 'BitmapText' || o.type === 'Text') && o.setScrollFactor(0));
      T(W / 2, VIEW.H - 22, 'ESQ/DIR (LB/RB) TECLADO-JOYSTICK   ENTER PERSONALIZAR   ESC VOLTAR', { color: 0xb8b0d0 });
      const flip = () => this.scene.restart({ mode: 'controls', pad: !this.padPage });
      this.input.keyboard.on('keydown-LEFT', flip);
      this.input.keyboard.on('keydown-RIGHT', flip);
      this.input.keyboard.once('keydown-ESC', () => this.scene.restart({ mode: 'settings' }));
      this.input.keyboard.once('keydown-ENTER', () => this.scene.start('Remap'));
      return;
    }

    // Logo
    if (THEME.modern) {
      // versão 3D: logo "ARMADOR 64" com cara de transmissão
      T(W / 2 - 14, 18, 'ARMADOR', { scale: 5, color: 0xffffff });
      T(W / 2 + 92, 22, '64', { scale: 3.4, color: 0xff7a2e });
      T(W / 2, 72, 'BASQUETE 3D  -  QUADRA INTEIRA  -  PRIMEIRO A 21', { color: 0xa9b8cc });
    } else {
      T(318, 8, 'ARMADOR', { scale: 5, color: 0xffe14d, shadow: 0xa3231c });
      T(318, 50, 'BASQUETE 16-BIT', { color: 0xffffff });
      g.fillStyle(0xffb24d, 1).fillRect(246, 53, 22, 2).fillRect(368, 53, 22, 2);
    }

    const saved = loadChamp();
    let acts;
    // (64: menu enxuto — opções em CONFIGURACOES e a versão 16-bit em MAIS MODOS)
    const opts64 = settings64(this.scene.get('Game')); // (no 16-bit: som e música)
    if (this.mode === 'more') acts = ['street', 'allstar', 'training', 'practice', 'account', 'version', 'back'];
    else if (this.mode === 'settings') acts = [...opts64.map((o) => o.id), 'controls', 'back'];
    else {
      acts = ['arcade', 'competitive', 'career', 'franchise', 'champ'];
      if (saved && !saved.champion) acts.push('continue');
      acts.push('more', 'settings'); // menu enxuto: opções em CONFIGURACOES, a outra versão em MAIS MODOS
    }
    const LABEL = {
      arcade: 'ARCADE',
      competitive: 'COMPETITIVO (SOBREVIVENCIA)',
      account: 'TROCAR DE CONTA',
      practice: 'TREINO LIVRE',
      champ: 'CAMPEONATO',
      career: 'CARREIRA',
      training: 'TREINO E DESAFIOS',
      franchise: 'FRANQUIA',
      more: 'MAIS MODOS',
      version: THEME.modern ? 'VERSAO CLASSICA 16-BIT' : 'NOVO: VERSAO 3D (ARMADOR 64)',
      street: 'RUA 3X3',
      allstar: 'FIM DE SEMANA DAS ESTRELAS',
      back: 'VOLTAR',
      continue: 'CONTINUAR CAMPEONATO',
      controls: 'CONTROLES',
      sound: sfx.muted ? 'SOM: DESLIGADO' : 'SOM: LIGADO',
      music: sfx.musicMuted ? 'MUSICA: DESLIGADA' : 'MUSICA: LIGADA',
      settings: 'CONFIGURACOES',
    };
    for (const o of opts64) LABEL[o.id] = o.label();
    // com muitos itens o espaçamento aperta para caber na tela
    const gap = THEME.modern ? Math.min(17, Math.floor(135 / acts.length)) : Math.min(16, Math.floor(118 / acts.length));
    if (THEME.modern) drawPanel(g, W / 2 - 100, 92, 200, 20 + acts.length * gap, 0xff7a2e);
    // quem está jogando
    const prof = this.registry.get('profile');
    // (16-bit: embaixo à esquerda, o logo ocupa o topo)
    if (THEME.modern) T(W - 8, 4, prof ? `${prof.name}  -  ${prof.coins} MOEDAS` : 'CONVIDADO', { origin: [1, 0], color: prof ? 0x6dff6d : 0x7a7290 });
    else {
      drawPanel(g, 6, 6, 112, 30, 0x6fa0ff);
      T(14, 11, prof ? prof.name.slice(0, 16) : 'CONVIDADO', { origin: [0, 0], color: prof ? 0x6dff6d : 0x7a7290 });
      g.fillStyle(0xe8b923, 1).fillCircle(18, 26, 4);
      g.fillStyle(0xfff2b0, 1).fillRect(17, 24, 1, 3);
      T(27, 22, prof ? `${prof.coins} MOEDAS` : 'SEM CONTA', { origin: [0, 0], color: 0xffe14d });
    }
    const items = acts.map((a) => ({ label: LABEL[a], color: a === 'continue' ? 0x6dff6d : a === 'version' ? 0xff9a4d : a === 'settings' || (this.mode === 'settings' && opts64.some((o) => o.id === a)) ? 0x3ad6ff : undefined }));
    const COLS = 1; // (lista vertical nas duas versões)
    // (16-bit) menu em FAIXAS à direita (ícone + nome + frase), o seu armador grande à esquerda
    // e embaixo à esquerda o quadro que explica a opção marcada
    let m;
    if (THEME.modern) m = makeMenu(this, items, W / 2, 102, { gap, depth: 5002 });
    else {
      const INFO = {
        arcade: ['ARCADE', 'JOGUE PARTIDAS RAPIDAS', 'ball', ['ESCOLHA OS DOIS TIMES.', 'QUEM FIZER 21 VENCE.']],
        competitive: ['COMPETITIVO (SOBREVIVENCIA)', 'MOSTRE SEU TALENTO', 'trophy', ['SOBREVIVENCIA, 3 VIDAS,', 'LOJA E DREAM TEAM.']],
        career: ['CARREIRA', 'CONSTRUA SUA HISTORIA', 'jersey', ['DA FACULDADE A NBA:', 'DRAFT, TEMPORADAS E MAIS.']],
        franchise: ['FRANQUIA', 'MONTE SEU TIME', 'people', ['VOCE MANDA NO TIME:', 'TROCAS, DRAFT, TEMPORADA.']],
        champ: ['CAMPEONATO', 'MATA-MATA ATE O TITULO', 'medal', ['MATA-MATA: JOGO UNICO', 'OU MELHOR DE 3.']],
        continue: ['CONTINUAR', 'VOLTE AO CAMPEONATO', 'play', ['SEU CAMPEONATO AINDA', 'ESTA EM ANDAMENTO.']],
        more: ['MAIS MODOS', 'RUA, ESTRELAS E TREINOS', 'plus', ['RUA 3X3, ESTRELAS,', 'TREINOS E VERSAO 3D.']],
        settings: ['CONFIGURACOES', 'AJUSTE O JOGO DO SEU JEITO', 'gear', ['SOM, MUSICA E', 'CONTROLES DO JOGO.']],
        street: ['RUA 3X3', 'MEIA QUADRA NO ASFALTO', 'hoop', ['UMA CESTA SO,', '3 CONTRA 3 NA RUA.']],
        allstar: ['ESTRELAS', 'FIM DE SEMANA DAS ESTRELAS', 'star', ['3 PONTOS, ENTERRADAS', 'E JOGO DAS ESTRELAS.']],
        training: ['TREINOS', 'LICOES E DESAFIOS', 'cone', ['LICOES DE LEITURA E', 'DESAFIOS DAS LENDAS.']],
        practice: ['TREINO LIVRE', 'A QUADRA E SO SUA', 'ball', ['ARREMESSE E DRIBLE', 'SEM PRESSAO.']],
        account: ['TROCAR DE CONTA', 'ENTRE COM OUTRO APELIDO', 'person', ['CADA CONTA COM SUAS', 'MOEDAS E SKINS.']],
        version: ['ARMADOR 64', 'A VERSAO 3D DO JOGO', 'screen', ['ABRE A VERSAO 3D', '(OUTRA PAGINA).']],
        back: ['VOLTAR', 'MENU PRINCIPAL', 'back', ['VOLTA PARA O MENU', 'PRINCIPAL.']],
        controls: ['CONTROLES', 'TECLADO E JOYSTICK', 'pad', ['BOTOES DO TECLADO', 'E DO JOYSTICK.']],
        sound: ['SOM', 'EFEITOS DO JOGO', 'speaker', ['LIGA/DESLIGA OS EFEITOS', '(ATALHO: TECLA M).']],
        music: ['MUSICA', 'TRILHA DO JOGO', 'note', ['LIGA OU DESLIGA', 'A MUSICA.']],
      };
      // ícones 8x8 (cada pixel vira 2x2)
      const PAL = { o: 0xec7a2c, k: 0x1a1222, y: 0xffd23a, w: 0xffffff, p: 0x7a3ad6, b: 0x2a62e0, g: 0x9aa0ac, r: 0xd42a22, G: 0x6dff6d };
      const ICON = {
        ball: ['..oooo..', '.oookoo.', 'ooookooo', 'kkkkkkkk', 'ooookooo', 'oooookoo', '.oooook.', '..oooo..'],
        trophy: ['yyyyyyyy', 'y.yyyy.y', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '...yy...', '..yyyy..', '.yyyyyy.'],
        jersey: ['pp....pp', 'pppwwppp', 'pppppppp', '.pwwwwp.', '.ppwwpp.', '.pppppp.', '.pppppp.', '.pppppp.'],
        people: ['.yy..yy.', '.yy..yy.', '........', 'yyyyyyyy', 'yyyyyyyy', 'yy.yy.yy', 'yy.yy.yy', 'yy.yy.yy'],
        medal: ['rr....rr', '.rr..rr.', '..rrrr..', '..yyyy..', '.yyyyyy.', '.yykyyy.', '.yyyyyy.', '..yyyy..'],
        play: ['GG......', 'GGGG....', 'GGGGGG..', 'GGGGGGGG', 'GGGGGGGG', 'GGGGGG..', 'GGGG....', 'GG......'],
        plus: ['...ww...', '...ww...', '...ww...', 'wwwwwwww', 'wwwwwwww', '...ww...', '...ww...', '...ww...'],
        gear: ['..g..g..', '.gggggg.', 'gggkkggg', '.gk..kg.', '.gk..kg.', 'gggkkggg', '.gggggg.', '..g..g..'],
        hoop: ['wwwwwwww', 'w......w', 'w.rrrr.w', 'w.r..r.w', 'wwrrrrww', '..w.w...', '..w.w...', '........'],
        star: ['...yy...', '...yy...', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '.yy..yy.', 'yy....yy', '........'],
        cone: ['...oo...', '...ww...', '..oooo..', '..wwww..', '.oooooo.', '.oooooo.', 'oooooooo', 'kkkkkkkk'],
        person: ['..bbbb..', '..bbbb..', '..bbbb..', '...bb...', '.bbbbbb.', 'bbbbbbbb', 'bbbbbbbb', 'bbbbbbbb'],
        screen: ['bbbbbbbb', 'bwwwwwwb', 'bwbbwwwb', 'bwwbwwwb', 'bwbbwwwb', 'bwwwwwwb', 'bbbbbbbb', '..bbbb..'],
        back: ['...w....', '..ww....', '.wwwwwww', 'wwwwwwww', '.wwwwwww', '..ww....', '...w....', '........'],
        pad: ['.gggggg.', 'gggggggg', 'gkgggrgg', 'kkkggggb', 'gkggyggg', 'gggggggg', 'gg....gg', '........'],
        speaker: ['...w....', '..ww..w.', 'wwww...w', 'wwww.w.w', 'wwww.w.w', 'wwww...w', '..ww..w.', '...w....'],
        note: ['...wwww.', '...w..w.', '...w..w.', '...w..w.', '.www.www', 'wwww.www', 'wwww.www', '.ww...w.'],
      };
      const info = (i) => INFO[acts[i]] || [items[i].label, '', 'plus', ['', '']];
      const nameOf = (i) => (acts[i] === 'sound' || acts[i] === 'music' ? items[i].label : info(i)[0]);
      // o seu armador grande à esquerda, driblando
      const hero = this.add.image(78, 198, playerTexKey('astros', 0), 0).setOrigin(0.5, 1).setScale(4).setScrollFactor(0).setDepth(5001);
      this.add.ellipse(78, 198, 50, 10, 0x000000, 0.45).setScrollFactor(0).setDepth(5000);
      const hb = this.add.image(112, 176, 'ball').setScale(3).setScrollFactor(0).setDepth(5002);
      this.tweens.add({ targets: hb, y: 192, duration: 260, yoyo: true, repeat: -1, ease: 'Quad.easeIn' });
      void hero;
      // faixas: fechadas são finas (ícone + nome); a marcada abre e mostra a frase
      const n = acts.length;
      const HS = 15; // fechada
      const HO = 30; // aberta (a marcada)
      const GAP = Math.max(3, Math.min(6, Math.floor((180 - (n - 1) * HS - HO) / Math.max(1, n - 1))));
      const X0 = 214;
      const BW = W - X0 - 20;
      const y0 = 66;
      const SL = 5; // inclinação
      const bg = this.add.graphics().setScrollFactor(0).setDepth(5001);
      const fg = this.add.graphics().setScrollFactor(0).setDepth(5003);
      const titles = acts.map(() => T(0, 0, '', { origin: [0, 0], depth: 5004 }));
      const sub = T(0, 0, '', { origin: [0, 0], depth: 5004 });
      const desc = [0, 1].map((k) => T(14, 214 + k * 11, '', { origin: [0, 0], color: 0xffffff }));
      const dbox = this.add.graphics().setScrollFactor(0).setDepth(5001);
      const pts = (x, y, w, h) => [{ x: x + SL, y }, { x: x + w, y }, { x: x + w - SL, y: y + h }, { x, y: y + h }];
      const icon = (x, y, id, k, dark) => {
        const pat = ICON[id] || ICON.plus;
        pat.forEach((row, yy) => [...row].forEach((ch, xx) => {
          if (ch === '.') return;
          fg.fillStyle(dark && ch === 'y' ? 0x8a6408 : PAL[ch], 1).fillRect(x + xx * k, y + yy * k, k, k);
        }));
      };
      // (texto escuro no amarelo: a sombra some, senão borra)
      const shade = (t, on) => t.shadow && t.shadow.setTint(on ? 0xffe680 : 0x10101a);
      m = {
        index: 0,
        set(i) {
          this.index = (i + n) % n;
          bg.clear();
          fg.clear();
          let y = y0;
          acts.forEach((_, k) => {
            const on = k === this.index;
            const h = on ? HO : HS;
            const x = X0;
            bg.fillStyle(0x000000, 0.45).fillPoints(pts(x + 2, y + 2, BW, h), true);
            bg.fillStyle(on ? 0xffd23a : 0x161a3e, on ? 1 : 0.94).fillPoints(pts(x, y, BW, h), true);
            if (on) bg.fillStyle(0xffe680, 1).fillRect(x + SL + 1, y + 1, BW - SL - 2, 2); // brilho no topo
            bg.lineStyle(1, on ? 0xff9a1f : 0x3a4a8a, 1).strokePoints(pts(x, y, BW, h), true);
            if (on) bg.fillStyle(0xffd23a, 1).fillTriangle(x - 13, y + h / 2 - 5, x - 13, y + h / 2 + 5, x - 6, y + h / 2);
            // ícone: grande na aberta, pequeno nas fechadas
            if (on) icon(x + 12, y + 7, info(k)[2], 2, true);
            else icon(x + 12, y + 4, info(k)[2], 1, false);
            const t = titles[k];
            t.setPosition(x + (on ? 36 : 28), y + (on ? 6 : 4)).setText(nameOf(k)).setColor(on ? 0x2a1a04 : 0xd8d0ee);
            shade(t, on);
            if (on) {
              sub.setPosition(x + 36, y + 18).setText(info(k)[1]).setColor(0x6a4808);
              shade(sub, true);
            }
            y += h + GAP;
          });
          const [, , , txt] = info(this.index);
          dbox.clear();
          drawPanel(dbox, 6, 206, 168, 36, 0x3ad6ff);
          desc.forEach((d, k) => d.setText(txt[k] || ''));
        },
        label(i, t) {
          items[i].label = t;
          this.set(this.index);
        },
      };
      m.set(0);
    }
    this.children.list.forEach((o) => (o.type === 'BitmapText' || o.type === 'Text') && o.setScrollFactor(0));
    if (THEME.modern) T(W / 2, 250, this.mode !== 'menu' ? 'SETAS ESCOLHEM    ENTER / A CONFIRMA    ESC / B VOLTA' : 'SETAS / WASD ESCOLHE    ENTER CONFIRMA', { color: 0x7a7290 });
    else {
      // barra de teclas no rodapé
      g.fillStyle(0x07070f, 0.88).fillRect(0, VIEW.H - 20, W, 20);
      g.fillStyle(0x3a4a8a, 1).fillRect(0, VIEW.H - 20, W, 1);
      let kx = 12;
      for (const [cap, c, what] of [['SETAS', 0x2a62e0, 'ESCOLHER'], ['ENTER', 0x1f9a4a, 'CONFIRMAR'], ['ESC', 0xc8102e, 'VOLTAR']]) {
        const cw = cap.length * 6 + 8;
        g.fillStyle(c, 1).fillRoundedRect(kx, VIEW.H - 16, cw, 12, 3);
        T(kx + cw / 2, VIEW.H - 14, cap, { color: 0xffffff });
        T(kx + cw + 5, VIEW.H - 14, what, { origin: [0, 0], color: 0xd8d0ee });
        kx += cw + 5 + what.length * 6 + 16;
      }
    }

    const kb = this.input.keyboard;
    const nav = (d) => {
      sfx.unlock();
      m.set(m.index + d);
      sfx.play('select');
    };
    // (16-bit: cartões em grade — cima/baixo troca de linha, esq/dir anda no cartão)
    const navV = (d) => {
      if (COLS === 1) return nav(d);
      const i = m.index + d * COLS;
      if (i >= 0 && i < acts.length) nav(d * COLS);
      else if (d > 0 && Math.floor(m.index / COLS) < Math.floor((acts.length - 1) / COLS)) nav(acts.length - 1 - m.index);
    };
    kb.on('keydown-UP', () => navV(-1));
    kb.on('keydown-W', () => navV(-1));
    kb.on('keydown-DOWN', () => navV(1));
    kb.on('keydown-S', () => navV(1));
    if (COLS > 1) {
      kb.on('keydown-LEFT', () => nav(-1));
      kb.on('keydown-A', () => nav(-1));
      kb.on('keydown-RIGHT', () => nav(1));
      kb.on('keydown-D', () => nav(1));
    }
    const enter = () => {
      sfx.unlock();
      sfx.play('select');
      const a = acts[m.index];
      const o64 = this.mode === 'settings' && opts64.find((o) => o.id === a);
      if (o64) {
        o64.act();
        return m.label(m.index, o64.label());
      }
      if (a === 'settings') return this.scene.restart({ mode: 'settings' });
      if (a === 'arcade') this.scene.start('Select', { champ: false });
      else if (a === 'champ') this.scene.start('Select', { champ: true });
      else if (a === 'competitive') this.scene.start('Competitive', { page: 'menu' }); // (sempre na escolha do modo: sem dados o Phaser reaproveita os da última vez)
      else if (a === 'account') this.scene.start('Login');
      else if (a === 'practice') this.scene.start('Training', { tab: 'free' });
      else if (a === 'continue') this.scene.start('Championship');
      else if (a === 'career') this.scene.start('Career');
      else if (a === 'training') this.scene.start('Training');
      else if (a === 'franchise') this.scene.start('Franchise');
      else if (a === 'more') this.scene.restart({ mode: 'more' });
      // as duas versões ficam no mesmo site: 16-bit (index.html) e 3D (3d.html)
      // (no endereço próprio do 64, armador-64, o 16-bit fica no site armador-16bit)
      else if (a === 'version') window.location.href = THEME.modern ? (location.pathname.includes('/armador-64') ? 'https://llgodois.github.io/armador-16bit/' : './index.html') : location.hostname.endsWith('github.io') ? 'https://llgodois.github.io/armador-64/' : './3d.html';
      else if (a === 'back') this.scene.restart({ mode: 'menu' });
      else if (a === 'street') this.scene.start('Select', { champ: false, street: true });
      else if (a === 'allstar') this.scene.start('AllStar');
      else if (a === 'controls') this.scene.restart({ mode: 'controls', pad: !!(navigator.getGamepads && [...navigator.getGamepads()].some(Boolean)) });
      else if (a === 'music') {
        const mm = sfx.toggleMusic();
        m.label(m.index, mm ? 'MUSICA: DESLIGADA' : 'MUSICA: LIGADA');
      } else {
        const muted = sfx.toggleMute();
        m.label(m.index, muted ? 'SOM: DESLIGADO' : 'SOM: LIGADO');
      }
    };
    kb.on('keydown-ENTER', enter);
    kb.on('keydown-SPACE', enter);
    // (64) B do controle / ESC: volta de MAIS MODOS e CONFIGURACOES para o menu
    if (this.mode === 'more' || this.mode === 'settings') {
      kb.once('keydown-ESC', () => {
        sfx.play('select');
        this.scene.restart({ mode: 'menu' });
      });
    }
    kb.on('keydown-M', () => {
      const muted = sfx.toggleMute();
      if (acts.includes('sound')) m.label(acts.indexOf('sound'), muted ? 'SOM: DESLIGADO' : 'SOM: LIGADO');
    });
  }
}
