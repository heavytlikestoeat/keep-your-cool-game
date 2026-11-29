import Phaser from 'phaser';
import { PALETTE } from '../config/palette';
import heavyTSheet from '../../assets/sprites/heavy-t.png';
import heavyTMeta from '../../assets/sprites/heavy-t.json';

// optional art: the big meltdown (96x64 frames), the overhead cutaway, the tug-of-war (64x64 frames)
const extraArt = import.meta.glob('../../assets/sprites/heavy-t-{melt,overhead,tug,slip}.png', { eager: true, import: 'default' }) as Record<string, string>;
const tugUrl = extraArt['../../assets/sprites/heavy-t-tug.png'];
const slipUrl = extraArt['../../assets/sprites/heavy-t-slip.png'];
// props
const propArt = import.meta.glob('../../assets/sprites/directory.png', { eager: true, import: 'default' }) as Record<string, string>;
const directoryUrl = propArt['../../assets/sprites/directory.png'];
const meltUrl = extraArt['../../assets/sprites/heavy-t-melt.png'];
const overheadUrl = extraArt['../../assets/sprites/heavy-t-overhead.png'];

/**
 * Draws every placeholder texture in code, so the game runs with zero art files.
 * When Thai's sprite sheets land in assets/sprites, they replace these by key.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.spritesheet('heavyt', heavyTSheet, { frameWidth: heavyTMeta.frameWidth, frameHeight: heavyTMeta.frameHeight });
    if (meltUrl) this.load.spritesheet('heavyt-melt', meltUrl, { frameWidth: 96, frameHeight: 64 });
    if (overheadUrl) this.load.image('heavyt-overhead', overheadUrl);
    if (tugUrl) this.load.spritesheet('heavyt-tug', tugUrl, { frameWidth: 64, frameHeight: 64 });
    if (slipUrl) this.load.spritesheet('heavyt-slip', slipUrl, { frameWidth: 64, frameHeight: 64 });
    if (directoryUrl) this.load.image('directory', directoryUrl);
  }

  create(): void {
    this.makeHeavyTAnims();
    this.makePerson('npc', 24, 46, PALETTE.npc, PALETTE.npcDark);
    this.makePerson('npc-kid', 18, 32, PALETTE.family, PALETTE.npcDark);
    this.makePerson('family', 22, 44, PALETTE.family, PALETTE.npcDark);
    this.makeAppShopper();
    this.makeStaff();
    this.makeCart();
    this.makePickups();
    this.makeDoor();
    this.makeStation();
    this.scene.start('Title');
  }

  private gfx(): Phaser.GameObjects.Graphics {
    return this.make.graphics({ x: 0, y: 0 }, false);
  }

  /** Heavy T's animations, from the PixelLab sprite sheet (tags in heavy-t.json). */
  private makeHeavyTAnims(): void {
    if (this.textures.exists('heavyt-slip')) {
      this.anims.create({ key: 'heavyt-slip', frames: this.anims.generateFrameNumbers('heavyt-slip'), frameRate: 12, repeat: 0 });
    }
    if (this.textures.exists('heavyt-tug')) {
      this.anims.create({ key: 'heavyt-tug', frames: this.anims.generateFrameNumbers('heavyt-tug'), frameRate: 9, repeat: -1 });
    }
    if (this.textures.exists('heavyt-melt')) {
      this.anims.create({ key: 'heavyt-melt', frames: this.anims.generateFrameNumbers('heavyt-melt'), frameRate: 9, repeat: 0 });
    }
    const t = heavyTMeta.tags as Record<string, number[]>;
    const rates: Record<string, { fps: number; repeat: number }> = {
      idle: { fps: 5, repeat: -1 },
      run: { fps: 12, repeat: -1 },
      jump: { fps: 8, repeat: 0 },
      fall: { fps: 8, repeat: -1 },
      land: { fps: 14, repeat: 0 },
      excuse: { fps: 8, repeat: 0 },
      yell: { fps: 10, repeat: 0 },
      bag: { fps: 14, repeat: 0 },
      'f-idle': { fps: 6, repeat: -1 },
      'f-run': { fps: 13, repeat: -1 },
      hurt: { fps: 10, repeat: 0 },
      snap: { fps: 7, repeat: 0 },
      crouch: { fps: 1, repeat: -1 },
      duck: { fps: 10, repeat: -1 },
    };
    for (const [name, [from, to]] of Object.entries(t)) {
      const r = rates[name] ?? { fps: 8, repeat: -1 };
      this.anims.create({
        key: `heavyt-${name}`,
        frames: this.anims.generateFrameNumbers('heavyt', { start: from, end: to }),
        frameRate: r.fps,
        repeat: r.repeat,
      });
    }
  }

  private makePerson(key: string, w: number, h: number, body: number, outline: number): void {
    const g = this.gfx();
    const head = Math.round(w * 0.42);
    g.fillStyle(outline).fillRoundedRect(1, head * 2 - 2, w - 2, h - head * 2 + 2, 3);
    g.fillStyle(body).fillRoundedRect(2, head * 2 - 1, w - 4, h - head * 2 - 1, 3);
    g.fillStyle(outline).fillCircle(w / 2, head, head);
    g.fillStyle(0xe8d2b8).fillCircle(w / 2, head, head - 1);
    g.fillStyle(outline).fillRect(w / 2 - 3, head - 1, 2, 2).fillRect(w / 2 + 2, head - 1, 2, 2);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private makeAppShopper(): void {
    const g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRoundedRect(1, 18, 22, 28, 3);
    g.fillStyle(PALETTE.appShopper).fillRoundedRect(2, 19, 20, 26, 3);
    g.fillStyle(PALETTE.ink).fillCircle(12, 10, 10);
    g.fillStyle(0xe8d2b8).fillCircle(12, 10, 9);
    // earbuds + glowing phone held up to the face
    g.fillStyle(0xffffff).fillRect(2, 9, 2, 3).fillRect(20, 9, 2, 3);
    g.fillStyle(PALETTE.ink).fillRect(15, 13, 7, 10);
    g.fillStyle(0x9fe8ff).fillRect(16, 14, 5, 8);
    g.generateTexture('appshopper', 24, 46);
    g.destroy();
  }

  /** Placeholder Costmore staff: mint polo, lemon name badge. */
  private makeStaff(): void {
    const g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRoundedRect(1, 18, 22, 28, 3);
    g.fillStyle(0x5fd3a8).fillRoundedRect(2, 19, 20, 26, 3);
    g.fillStyle(0xffd447).fillRect(13, 23, 6, 4);
    g.fillStyle(PALETTE.ink).fillCircle(12, 10, 10);
    g.fillStyle(0xc88a5e).fillCircle(12, 10, 9);
    g.fillStyle(PALETTE.ink).fillRect(2, 1, 20, 5).fillRect(15, 9, 2, 2);
    g.generateTexture('staff', 24, 46);
    g.destroy();
  }

  private makeCart(): void {
    const g = this.gfx();
    g.lineStyle(2, PALETTE.ink);
    g.fillStyle(PALETTE.cart).fillRect(2, 4, 30, 16);
    g.strokeRect(2, 4, 30, 16);
    g.lineBetween(32, 4, 36, 0);
    g.fillStyle(PALETTE.ink).fillCircle(8, 24, 3).fillCircle(28, 24, 3);
    g.generateTexture('cart', 38, 28);
    g.destroy();
  }

  private makePickups(): void {
    let g = this.gfx();
    // coffee cup
    g.fillStyle(PALETTE.ink).fillRect(1, 2, 10, 12);
    g.fillStyle(PALETTE.paper).fillRect(2, 3, 8, 10);
    g.fillStyle(PALETTE.coffee).fillRect(2, 6, 8, 4);
    g.fillStyle(PALETTE.ink).fillRect(0, 1, 12, 2);
    g.generateTexture('coffee', 12, 14);
    g.destroy();

    // sample cup (tinted good/gross at runtime)
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(1, 4, 10, 7);
    g.fillStyle(0xffffff).fillRect(2, 5, 8, 5);
    g.fillStyle(PALETTE.ink).fillRect(5, 0, 1, 5);
    g.generateTexture('sample', 12, 11);
    g.destroy();

    // hot dog combo
    g = this.gfx();
    g.fillStyle(0xd9a55a).fillRoundedRect(0, 2, 18, 7, 3);
    g.fillStyle(0xb5473a).fillRoundedRect(2, 3, 14, 4, 2);
    g.fillStyle(0xf2c230).fillRect(4, 4, 10, 1);
    g.generateTexture('hotdog', 18, 10);
    g.destroy();

    // coupon: the coins of this game
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(0, 0, 16, 10);
    g.fillStyle(PALETTE.paper).fillRect(1, 1, 14, 8);
    g.fillStyle(PALETTE.coral).fillRect(1, 1, 4, 8);
    g.fillStyle(PALETTE.paper).fillRect(2, 3, 2, 1).fillRect(2, 6, 2, 1);
    g.fillStyle(PALETTE.ink).fillRect(7, 3, 6, 1).fillRect(7, 6, 4, 1);
    g.generateTexture('coupon', 16, 10);
    g.destroy();

    // placeholder store directory (checkpoint) in case the art is missing
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(16, 40, 4, 20).fillRect(0, 0, 36, 42);
    g.fillStyle(PALETTE.blue).fillRect(2, 2, 32, 38);
    g.generateTexture('directory-ph', 36, 60);
    g.destroy();

    // ingredient (a glinting star)
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillCircle(7, 7, 7);
    g.fillStyle(PALETTE.ingredient).fillCircle(7, 7, 6);
    g.fillStyle(0xffffff).fillRect(4, 4, 2, 2);
    g.generateTexture('ingredient', 14, 14);
    g.destroy();

    // a fly, the tell for a gross sample
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(0, 0, 2, 2);
    g.generateTexture('fly', 2, 2);
    g.destroy();
  }

  private makeDoor(): void {
    const g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(0, 0, 36, 60);
    g.fillStyle(PALETTE.coral).fillRect(3, 3, 30, 57);
    g.fillStyle(PALETTE.paper).fillRect(6, 8, 24, 20);
    g.generateTexture('exit', 36, 60);
    g.destroy();
  }

  private makeStation(): void {
    const g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(0, 10, 40, 22);
    g.fillStyle(PALETTE.paper).fillRect(2, 12, 36, 18);
    g.fillStyle(PALETTE.coral).fillRect(0, 0, 40, 10);
    g.generateTexture('station', 40, 32);
    g.destroy();
  }
}
