import Phaser from 'phaser';
import { VIEW, DEBUG } from './config.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import SelectScene from './scenes/SelectScene.js';
import GameScene from './scenes/GameScene.js';
import HUDScene from './scenes/HUDScene.js';
import MenuScene from './scenes/MenuScene.js';
import ChampionshipScene from './scenes/ChampionshipScene.js';
import TrainingScene from './scenes/TrainingScene.js';
import CareerScene from './scenes/CareerScene.js';
import AllStarScene from './scenes/AllStarScene.js';
import FranchiseScene from './scenes/FranchiseScene.js';
import RemapScene from './scenes/RemapScene.js';
import GameOverScene from './scenes/GameOverScene.js';
import LoginScene from './scenes/LoginScene.js';
import CompetitiveScene from './scenes/CompetitiveScene.js';
import { installPadBridge64, installErrorBox } from './v3d/padBridge64.js';
import { installNews } from './ui/news16.js';
import { installLoginPad } from './v3d/loginpad64.js';
import { installGamepadFix, installHudFix } from './game/robust.js';
import { installRoster64 } from './v3d/teams64.js';
import { installEraSelect } from './game/eras.js';
import { applyEraFix } from './game/eraFix.js';
import { installExtraEras16 } from './data/extraEras16.js';
import './data/dreamteam.js'; // Dream Team 92 (Sobrevivência DREAM TEAM)

// correções e elencos compartilhados com o 64 (antes de criar o jogo)
installGamepadFix();
installHudFix(HUDScene);
installRoster64(); // elencos 2026-27, atributos do 2K27 e históricos a mais
installEraSelect(SelectScene); // várias épocas por franquia na escolha do time
installExtraEras16(); // times reais de armadores e condutores que faltavam (só no 16-bit)
applyEraFix(); // históricos na mesma escala de notas dos elencos 2026-27 (só no 16-bit)

// Maior zoom INTEIRO que cabe na janela: pixels sempre nítidos (1px = NxN).
function integerZoom() {
  return Math.max(1, Math.floor(Math.min(window.innerWidth / VIEW.W, window.innerHeight / VIEW.H)));
}

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  backgroundColor: '#0b0b14',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.NONE,
    width: VIEW.W,
    height: VIEW.H,
    zoom: integerZoom(),
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { gamepad: true },
  physics: {
    default: 'arcade',
    arcade: { debug: DEBUG.physics },
  },
  // Ordem importa: o HUD é desenhado por cima do Game.
  scene: [BootScene, TitleScene, SelectScene, GameScene, HUDScene, MenuScene, ChampionshipScene, TrainingScene, CareerScene, AllStarScene, FranchiseScene, RemapScene, GameOverScene, LoginScene, CompetitiveScene],
});

window.addEventListener('resize', () => game.scale.setZoom(integerZoom()));
// controle navega todos os menus (na partida, a GameScene lê o controle direto); tolerante a
// analógico com folga, gatilho que mexe o analógico e botão preso
installPadBridge64(game);
installLoginPad(game); // o controle navega nos campos e botões do login
installErrorBox(); // erro aparece na tela em vez de só travar
installNews(game); // ícone de novidades (bolinhas de basquete enquanto não lidas)
// segurança: os campos de texto do login só existem na tela de login
game.events.on('step', () => {
  const ov = document.getElementById('login-ov');
  if (ov && !game.scene.isActive('Login')) ov.remove();
});

if (import.meta.env.DEV) window.__game = game;
