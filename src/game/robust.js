// Correções compartilhadas pelas duas versões (16-bit e 64).
import Phaser from 'phaser';

// Defeito do Phaser: com o controle numa "vaga" que não é a 1ª (o Windows às vezes numera assim),
// a lista interna de controles fica com buracos e, ao trocar de tela, o Phaser tenta desligar um
// controle que não existe — o jogo congelava no menu. Aqui as rotinas de desligar ignoram os buracos.
export function installGamepadFix() {
  const GP = Phaser.Input.Gamepad.GamepadPlugin.prototype;
  if (GP.__fixed) return;
  GP.__fixed = true;
  GP.stopListeners = function () {
    this.target.removeEventListener('gamepadconnected', this.onGamepadHandler);
    this.target.removeEventListener('gamepaddisconnected', this.onGamepadHandler);
    this.sceneInputPlugin.pluginEvents.off(Phaser.Input.Events.UPDATE, this.update);
    for (const p of this.gamepads) if (p) p.removeAllListeners();
  };
  GP.disconnectAll = function () {
    for (const p of this.gamepads) if (p && p.pad) p.pad.connected = false;
  };
}

// A cena do placar é reaproveitada entre partidas: a fila de avisos da partida anterior não pode
// ficar "presa" (o temporizador dela foi destruído junto com a cena).
export function installHudFix(HUDScene) {
  if (HUDScene.prototype.__fixed) return;
  HUDScene.prototype.__fixed = true;
  const hudCreate = HUDScene.prototype.create;
  HUDScene.prototype.create = function (...args) {
    this.queueTimer = null;
    this.toastQueue = [];
    this.livesG = null;
    return hudCreate.apply(this, args);
  };
}
