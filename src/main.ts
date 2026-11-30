import Phaser from 'phaser';
import { VIEW } from './config/tuning';
import { PALETTE } from './config/palette';
import { BootScene } from './scenes/BootScene';
import { TitleScene, SnapScene, ResultsScene, JumpScene } from './scenes/MenuScenes';
import { Level1Scene } from './scenes/Level1Scene';
import { HudScene } from './scenes/HudScene';
import { PauseScene, TutorialScene } from './scenes/OverlayScenes';

(window as unknown as { game: Phaser.Game }).game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: VIEW.width,
  height: VIEW.height,
  backgroundColor: PALETTE.blue,
  pixelArt: true,
  roundPixels: true,
  scale: {
    // fill the screen; the play area stays 768×432 in the middle (see systems/PlayArea)
    mode: Phaser.Scale.EXPAND,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { activePointers: 4 },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: new URLSearchParams(location.search).has('debug') },
  },
  scene: [BootScene, TitleScene, JumpScene, Level1Scene, HudScene, SnapScene, ResultsScene, PauseScene, TutorialScene],
});
