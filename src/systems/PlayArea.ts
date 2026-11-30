import Phaser from 'phaser';
import { VIEW } from '../config/tuning';

/**
 * The game always draws a 768×432 play area. On screens with a different shape (a wide phone,
 * a tall browser window) the canvas fills the screen and the play area sits in the middle; the
 * spare bands at the sides hold the touch controls on phones.
 */
export function playOffset(scene: Phaser.Scene): { x: number; y: number } {
  return {
    x: Math.max(0, Math.round((scene.scale.width - VIEW.width) / 2)),
    y: Math.max(0, Math.round((scene.scale.height - VIEW.height) / 2)),
  };
}

/** Menus, HUD and overlays: keep drawing in 0..768 × 0..432 and shift the camera to center it. */
export function centerPlayArea(scene: Phaser.Scene, onResize?: () => void): void {
  const apply = () => {
    const o = playOffset(scene);
    const cam = scene.cameras.main;
    cam.setSize(scene.scale.width, scene.scale.height);
    cam.setScroll(-o.x, -o.y);
    onResize?.();
  };
  apply();
  scene.scale.on('resize', apply);
  scene.events.once('shutdown', () => scene.scale.off('resize', apply));
}

/** The level: its camera is a 768×432 window in the middle of the screen. */
export function levelViewport(scene: Phaser.Scene): void {
  const apply = () => {
    const o = playOffset(scene);
    scene.cameras.main.setViewport(o.x, o.y, VIEW.width, VIEW.height);
  };
  apply();
  scene.scale.on('resize', apply);
  scene.events.once('shutdown', () => scene.scale.off('resize', apply));
}
