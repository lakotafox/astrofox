"use client";

import { useEffect, useRef, useState } from "react";

// ============================================================
// TYPES
// ============================================================

type GameState =
  | "TRANSITION"
  | "TITLE"
  | "STAGE_INTRO"
  | "PLAYING"
  | "PLAYER_DEATH"
  | "LEVEL_COMPLETE"
  | "GAME_OVER"
  | "VICTORY"
  | "SHOP";

interface SaveData {
  lifetimePoints: number;
  highScore: number;
  totalRuns: number;
  upgradeLevels: Record<string, number>;
  shipColorIndex: number;
  shipShapeIndex: number;
}

interface UpgradeDef {
  key: string;
  name: string;
  desc: string;
  maxLevel: number;
  costs: number[];
  icon: number[][];
}

interface Vec2 {
  x: number;
  y: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isPlayer: boolean;
  w: number;
  h: number;
  active: boolean;
}

interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  lives: number;
  invincibleTimer: number;
  visible: boolean;
  fireTimer: number;
  respawnTimer: number;
  dead: boolean;
  dualFighter: boolean;
}

type EnemyType = "zako" | "bee" | "bossGalaga" | "minion";

interface Enemy {
  x: number;
  y: number;
  w: number;
  h: number;
  type: EnemyType;
  state: "entering" | "formation" | "diving" | "tractoring" | "dead";
  hp: number;
  maxHp: number;
  points: number;
  formCol: number;
  formRow: number;
  path: Vec2[] | null;
  pathT: number;
  pathSpeed: number;
  animFrame: number;
  animTimer: number;
  canFire: boolean;
  fireTimer: number;
  active: boolean;
  entryDelay: number;
  tractorBeamActive: boolean;
  tractorTimer: number;
  hasCapturedShip: boolean;
}

interface FinalBoss {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  moveTimer: number;
  fireTimer: number;
  minionTimer: number;
  flashTimer: number;
  vx: number;
  vy: number;
  active: boolean;
  entering: boolean;
  enterT: number;
  defeated: boolean;
  defeatTimer: number;
  bossType: number;
  specialTimer: number;
  invisible: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface Star {
  x: number;
  y: number;
  speed: number;
  brightness: number;
  size: number;
}

interface LevelConfig {
  name: string;
  subtitle: string;
  rows: number;
  cols: number;
  typePerRow: EnemyType[];
  diveInterval: number;
  diveCount: number;
  enemyFireRate: number;
  enemyBulletSpeed: number;
  swaySpeed: number;
  swayWidth: number;
  entryWaves: number;
  frenzyThreshold: number;
  isBoss: boolean;
}

// ============================================================
// CONSTANTS
// ============================================================

const GW = 480;
const GH = 640;
const PX = 2;
const PLAYER_SPEED = 4;
const FIRE_COOLDOWN = 12;
const MAX_BULLETS = 2;
const INVINCIBLE_FRAMES = 120;
const RESPAWN_DELAY = 60;

const FORM_TOP = 70;
const FORM_ROW_H = 34;
const FORM_COL_W = 44;

const EXPLOSION_COLORS = ["#e76e55", "#f7d51d", "#fff", "#ff6600", "#ff4444"];

const BOSS_NAMES = [
  "SENTINEL", "HYDRA", "SERPENT", "KRAKEN", "CHIMERA",
  "WYRM", "COLOSSUS", "PHANTOM", "TITAN", "OMEGA",
];

const BOSS_COLORS: string[][] = [
  ["#9c27b0", "#cc00ff", "#ff0066"],
  ["#00bcd4", "#00e5ff", "#ff1744"],
  ["#4caf50", "#69f0ae", "#ffab00"],
  ["#e91e63", "#ff4081", "#d500f9"],
  ["#ff9800", "#ffab40", "#ff3d00"],
  ["#2196f3", "#448aff", "#e040fb"],
  ["#795548", "#a1887f", "#ff6e40"],
  ["#607d8b", "#90a4ae", "#00e676"],
  ["#f44336", "#ff5252", "#ffd740"],
  ["#ff1744", "#ff9100", "#76ff03"],
];

function generateBossSprite(bossNum: number): number[][] {
  const w = 14 + bossNum * 2;
  const h = 10 + Math.floor(bossNum * 0.8);
  const half = Math.floor(w / 2);
  const sprite: number[][] = [];
  for (let y = 0; y < h; y++) {
    const row: number[] = new Array(w).fill(0);
    const t = y / (h - 1);
    // Body shape — rounder for early bosses, more tentacle-y for later
    let bodyW: number;
    if (t < 0.6) {
      bodyW = Math.floor(half * (0.5 + 0.5 * Math.sin(t / 0.6 * Math.PI)));
    } else if (bossNum >= 3) {
      // Tentacle region
      bodyW = Math.floor(half * (0.8 - (t - 0.6) * 0.5));
    } else {
      bodyW = Math.floor(half * (1 - t) * 1.2);
    }
    bodyW = Math.min(bodyW, half);
    for (let x = 0; x < half; x++) {
      const d = half - x;
      if (d <= bodyW) {
        const depth = Math.min(5, Math.floor((1 - d / Math.max(bodyW, 1)) * 4) + 1);
        row[x] = depth;
        row[w - 1 - x] = depth;
      }
    }
    // Tentacles for boss 3+
    if (bossNum >= 3 && t > 0.65) {
      const tentacles = Math.min(bossNum - 1, 6);
      for (let ti = 0; ti < tentacles; ti++) {
        const tx = Math.floor((ti + 1) * half / (tentacles + 1));
        const wobble = Math.floor(Math.sin(y * 2 + ti * 1.5) * (bossNum > 5 ? 2 : 1));
        const px = Math.min(w - 1, Math.max(0, tx + wobble));
        const mx = Math.min(w - 1, Math.max(0, w - 1 - tx + wobble));
        row[px] = Math.max(row[px], 1);
        row[mx] = Math.max(row[mx], 1);
      }
    }
    // Eye slits for boss 2+
    if (bossNum >= 1 && t > 0.2 && t < 0.4) {
      const eyeOff = Math.floor(half * 0.4);
      if (eyeOff < half && w - 1 - (half - eyeOff) >= 0) {
        row[half - eyeOff] = 5;
        row[half + eyeOff - (w % 2 === 0 ? 1 : 0)] = 5;
      }
    }
    sprite.push(row);
  }
  return sprite;
}

const BOSS_SPRITES = Array.from({ length: 10 }, (_, i) => generateBossSprite(i));

function generateLevel(idx: number): LevelConfig {
  const isBoss = (idx + 1) % 10 === 0;
  const sector = Math.floor(idx / 10);
  const local = idx % 10;
  const progress = idx / 99;

  if (isBoss) {
    return {
      name: BOSS_NAMES[sector],
      subtitle: `BOSS ${sector + 1}`,
      rows: 0, cols: 0, typePerRow: [],
      diveInterval: 0, diveCount: 0,
      enemyFireRate: 0, enemyBulletSpeed: 3 + sector * 0.5,
      swaySpeed: 0, swayWidth: 0,
      entryWaves: 0, frenzyThreshold: 0,
      isBoss: true,
    };
  }

  const rows = Math.min(7, 3 + Math.floor(progress * 4));
  const cols = Math.min(10, 6 + Math.floor(progress * 4));
  const types: EnemyType[] = [];
  for (let r = 0; r < rows; r++) {
    if (r === 0 || (r === 1 && progress > 0.3)) types.push("bossGalaga");
    else if (r < rows / 2) types.push("bee");
    else types.push("zako");
  }

  const sectorLetter = String.fromCharCode(65 + sector);
  const difficulties = ["EASY", "MODERATE", "MEDIUM", "TOUGH", "HARD", "INTENSE", "BRUTAL", "EXTREME", "NIGHTMARE", "HELL"];

  return {
    name: `SECTOR ${sectorLetter}-${local + 1}`,
    subtitle: difficulties[sector] || "HELL",
    rows, cols, typePerRow: types,
    diveInterval: Math.max(18, 180 - idx * 1.6),
    diveCount: Math.min(6, 1 + Math.floor(progress * 5)),
    enemyFireRate: Math.max(12, 240 - idx * 2.3),
    enemyBulletSpeed: 2 + progress * 3.5,
    swaySpeed: 0.008 + progress * 0.025,
    swayWidth: 25 + progress * 50,
    entryWaves: Math.min(7, 1 + Math.floor(progress * 6)),
    frenzyThreshold: Math.floor(progress * 14),
    isBoss: false,
  };
}

const LEVELS: LevelConfig[] = Array.from({ length: 100 }, (_, i) => generateLevel(i));

const SHIP_COLORS = ["#4fc3f7", "#66bb6a", "#ffee58", "#ef5350", "#ab47bc"];
const SHIP_COLOR_NAMES = ["CYAN", "GREEN", "YELLOW", "RED", "PURPLE"];
const SHIP_SHAPE_NAMES = ["VIPER", "DART", "FALCON", "PHANTOM", "TRIDENT", "RAPTOR", "MANTIS", "COBRA", "ECLIPSE", "OMEGA"];

const DEFAULT_SAVE: SaveData = {
  lifetimePoints: 0,
  highScore: 0,
  totalRuns: 0,
  upgradeLevels: { fireRate: 0, shipSpeed: 0, extraLife: 0, shield: 0, magnet: 0, rapidFire: 0, scoreBoost: 0, rearBooster: 0, piercing: 0, lucky: 0, spreadShot: 0, critHit: 0, turbo: 0, armor: 0, tracker: 0, salvage: 0 },
  shipColorIndex: 0,
  shipShapeIndex: 0,
};

function upgCosts(base: number): number[] {
  return [1, 2.5, 5, 10, 18, 30, 50, 80, 130, 200].map(m => Math.floor(base * m));
}

const UPGRADE_DEFS: UpgradeDef[] = [
  { key: "fireRate", name: "FIREPOWER", desc: "+1 MAX BULLET", maxLevel: 10, costs: upgCosts(300),
    icon: [[0,1,0],[0,1,0],[1,1,1],[0,1,0]] },
  { key: "shipSpeed", name: "SHIP SPEED", desc: "MOVE FASTER", maxLevel: 10, costs: upgCosts(300),
    icon: [[0,0,1],[1,1,1],[1,1,1],[0,0,1]] },
  { key: "extraLife", name: "EXTRA LIFE", desc: "+1 STARTING", maxLevel: 10, costs: upgCosts(500),
    icon: [[0,1,1,0],[1,1,1,1],[1,1,1,1],[0,1,1,0]] },
  { key: "shield", name: "SHIELD", desc: "+20 I-FRAMES", maxLevel: 10, costs: upgCosts(400),
    icon: [[0,1,1,0],[1,0,0,1],[1,0,0,1],[0,1,1,0]] },
  { key: "magnet", name: "LASER STR", desc: "+1 BEAM WIDTH", maxLevel: 10, costs: upgCosts(500),
    icon: [[1,0,0,1],[1,0,0,1],[1,1,1,1],[0,1,1,0]] },
  { key: "rapidFire", name: "RAPID FIRE", desc: "-1 COOLDOWN", maxLevel: 10, costs: upgCosts(350),
    icon: [[1,0,1,0],[0,1,0,1],[1,0,1,0],[0,1,0,1]] },
  { key: "scoreBoost", name: "SCORE BOOST", desc: "+10% MULT", maxLevel: 10, costs: upgCosts(600),
    icon: [[0,1,0],[1,1,1],[0,1,0],[1,0,1]] },
  { key: "rearBooster", name: "REAR BOOST", desc: "+0.5 FWD SPD", maxLevel: 10, costs: upgCosts(400),
    icon: [[0,1,0],[1,1,1],[0,1,0],[0,1,0]] },
  { key: "piercing", name: "PIERCING", desc: "PASS THRU KILLS", maxLevel: 10, costs: upgCosts(500),
    icon: [[0,1,1,0],[0,1,1,0],[0,1,1,0],[1,1,1,1]] },
  { key: "lucky", name: "LUCKY", desc: "+8% CREDITS", maxLevel: 10, costs: upgCosts(400),
    icon: [[0,1,1,0],[1,1,0,0],[0,0,1,1],[0,1,1,0]] },
  { key: "spreadShot", name: "SPREAD SHOT", desc: "+SIDE BULLET", maxLevel: 10, costs: upgCosts(700),
    icon: [[1,0,0,1],[0,1,1,0],[0,1,1,0],[0,1,1,0]] },
  { key: "critHit", name: "CRIT HIT", desc: "+5% 2X DMG", maxLevel: 10, costs: upgCosts(500),
    icon: [[1,0,0,1],[0,1,1,0],[0,1,1,0],[1,0,0,1]] },
  { key: "turbo", name: "TURBO", desc: "+0.5 BULLET SPD", maxLevel: 10, costs: upgCosts(300),
    icon: [[0,1,1,0],[1,1,1,1],[0,1,1,0],[1,1,1,1]] },
  { key: "armor", name: "ARMOR", desc: "+1 HIT ABSORB", maxLevel: 10, costs: upgCosts(800),
    icon: [[1,1,1,1],[1,0,0,1],[1,1,1,1],[0,1,1,0]] },
  { key: "tracker", name: "TRACKER", desc: "HOMING BULLETS", maxLevel: 10, costs: upgCosts(700),
    icon: [[0,1,0],[1,0,1],[0,1,0],[1,1,1]] },
  { key: "salvage", name: "SALVAGE", desc: "+20 PTS/KILL", maxLevel: 10, costs: upgCosts(250),
    icon: [[1,1,1,1],[1,0,0,1],[1,0,0,1],[1,1,1,1]] },
];

// ============================================================
// SPRITES (pixel art as number arrays)
// ============================================================

const SHIP_SPRITE = [
  [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
  [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
  [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
  [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
  [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
];

const SHIP_SHAPES: number[][][] = [
  // 0: VIPER (default)
  SHIP_SPRITE,
  // 1: DART (narrow/pointed)
  [
    [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
    [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
    [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
  ],
  // 2: FALCON (wide wings)
  [
    [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    [1, 1, 1, 0, 1, 1, 0, 1, 1, 1],
    [1, 0, 0, 0, 1, 1, 0, 0, 0, 1],
  ],
  // 3: PHANTOM (angular/stealth)
  [
    [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
    [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    [1, 1, 1, 1, 0, 0, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  ],
  // 4: TRIDENT (three-pronged)
  [
    [0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    [0, 1, 0, 1, 1, 1, 1, 0, 1, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
  ],
  // 5: RAPTOR (forward-swept)
  [
    [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
    [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  ],
  // 6: MANTIS (insect-like)
  [
    [0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  ],
  // 7: COBRA (hooded/flared)
  [
    [0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 0, 1, 1, 1, 1, 0, 1, 1],
    [0, 1, 0, 0, 0, 0, 0, 0, 1, 0],
  ],
  // 8: ECLIPSE (crescent)
  [
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 0, 0, 0, 0, 1, 1, 0],
    [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
    [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
  ],
  // 9: OMEGA (heavy/blocky)
  [
    [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 0, 0, 0, 0, 1, 1, 0],
  ],
];

const ZAKO_FRAMES = [
  [
    [0, 1, 1, 0, 0, 0, 0, 1, 1, 0],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 0, 1, 1, 1, 1, 0, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 0, 0, 0, 0, 1, 1, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
  ],
  [
    [0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    [0, 1, 0, 1, 1, 1, 1, 0, 1, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
    [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
  ],
];

const BEE_FRAMES = [
  [
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
    [1, 0, 1, 0, 0, 0, 0, 1, 0, 1],
    [0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
  ],
  [
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
    [0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
  ],
];

const BOSS_GALAGA_SPRITE = [
  [0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0],
  [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
  [0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0],
  [0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0],
];

// Boss sprites are procedurally generated — see BOSS_SPRITES above

// ============================================================
// SOUND ENGINE
// ============================================================

class SoundEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private bossInterval: number | null = null;

  init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.gain = this.ctx.createGain();
    this.gain.gain.value = 0.3;
    this.gain.connect(this.ctx.destination);
  }

  private ok() {
    if (!this.ctx) this.init();
    if (this.ctx!.state === "suspended") this.ctx!.resume();
    return this.ctx!;
  }

  shoot() {
    const c = this.ok();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(880, c.currentTime);
    o.frequency.linearRampToValueAtTime(440, c.currentTime + 0.08);
    g.gain.setValueAtTime(0.15, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.08);
    o.connect(g).connect(this.gain!);
    o.start();
    o.stop(c.currentTime + 0.08);
  }

  enemyHit() {
    const c = this.ok();
    const buf = c.createBuffer(1, c.sampleRate * 0.12, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = c.createBufferSource();
    n.buffer = buf;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.1, c.currentTime);
    ng.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.12);
    n.connect(ng).connect(this.gain!);
    n.start();
    n.stop(c.currentTime + 0.12);

    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(600, c.currentTime);
    o.frequency.linearRampToValueAtTime(200, c.currentTime + 0.12);
    g.gain.setValueAtTime(0.1, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.12);
    o.connect(g).connect(this.gain!);
    o.start();
    o.stop(c.currentTime + 0.12);
  }

  playerDeath() {
    const c = this.ok();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(440, c.currentTime);
    o.frequency.linearRampToValueAtTime(110, c.currentTime + 0.5);
    g.gain.setValueAtTime(0.2, c.currentTime);
    g.gain.linearRampToValueAtTime(0, c.currentTime + 0.5);
    o.connect(g).connect(this.gain!);
    o.start();
    o.stop(c.currentTime + 0.5);
  }

  levelStart() {
    const c = this.ok();
    [523, 659, 784, 1047].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "square";
      o.frequency.value = f;
      const t = c.currentTime + i * 0.1;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.1, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g).connect(this.gain!);
      o.start(t);
      o.stop(t + 0.15);
    });
  }

  bossWarning() {
    const c = this.ok();
    for (let i = 0; i < 4; i++) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sawtooth";
      o.frequency.value = 80;
      const t = c.currentTime + i * 0.2;
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g).connect(this.gain!);
      o.start(t);
      o.stop(t + 0.15);
    }
  }

  victory() {
    const c = this.ok();
    const chords = [
      [262, 330, 392],
      [330, 392, 523],
      [392, 523, 659],
      [523, 659, 784],
    ];
    chords.forEach((chord, ci) => {
      chord.forEach((f) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "square";
        o.frequency.value = f;
        const t = c.currentTime + ci * 0.25;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.08, t + 0.03);
        g.gain.linearRampToValueAtTime(0.08, t + 0.2);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        o.connect(g).connect(this.gain!);
        o.start(t);
        o.stop(t + 0.25);
      });
    });
  }

  gameOver() {
    const c = this.ok();
    [392, 349, 330, 262].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      const t = c.currentTime + i * 0.2;
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g).connect(this.gain!);
      o.start(t);
      o.stop(t + 0.3);
    });
  }

  tractorBeam() {
    const c = this.ok();
    // Eerie pulsing beam sound
    for (let i = 0; i < 6; i++) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = 200 + Math.sin(i * 0.5) * 60;
      const t = c.currentTime + i * 0.12;
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g).connect(this.gain!);
      o.start(t);
      o.stop(t + 0.1);
    }
  }

  freeShip() {
    const c = this.ok();
    [392, 523, 659, 784, 1047].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "square";
      o.frequency.value = f;
      const t = c.currentTime + i * 0.08;
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g).connect(this.gain!);
      o.start(t);
      o.stop(t + 0.15);
    });
  }

  startBossMusic() {
    this.stopBossMusic();
    const pattern = [65, 65, 82, 82, 98, 98, 82, 82];
    let idx = 0;
    this.bossInterval = window.setInterval(() => {
      const c = this.ok();
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sawtooth";
      o.frequency.value = pattern[idx % pattern.length];
      g.gain.setValueAtTime(0.08, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15);
      o.connect(g).connect(this.gain!);
      o.start();
      o.stop(c.currentTime + 0.15);
      idx++;
    }, 200);
  }

  stopBossMusic() {
    if (this.bossInterval !== null) {
      clearInterval(this.bossInterval);
      this.bossInterval = null;
    }
  }

  menuMove() {
    const c = this.ok();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(1200, c.currentTime);
    o.frequency.linearRampToValueAtTime(800, c.currentTime + 0.04);
    g.gain.setValueAtTime(0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.04);
    o.connect(g).connect(this.gain!);
    o.start();
    o.stop(c.currentTime + 0.04);
  }

  purchase() {
    const c = this.ok();
    [523, 659, 784, 1047].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "square";
      o.frequency.value = f;
      const t = c.currentTime + i * 0.07;
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(g).connect(this.gain!);
      o.start(t);
      o.stop(t + 0.12);
    });
  }

  error() {
    const c = this.ok();
    [300, 200].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sawtooth";
      o.frequency.value = f;
      const t = c.currentTime + i * 0.08;
      g.gain.setValueAtTime(0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g).connect(this.gain!);
      o.start(t);
      o.stop(t + 0.1);
    });
  }

  destroy() {
    this.stopBossMusic();
    this.ctx?.close();
    this.ctx = null;
  }
}

// ============================================================
// SPRITE DRAWING
// ============================================================

function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: number[][],
  x: number,
  y: number,
  color: string,
  flash: boolean,
  scale = PX,
) {
  const w = sprite[0].length;
  const h = sprite.length;
  const ox = Math.floor(x) - (w * scale) / 2;
  const oy = Math.floor(y) - (h * scale) / 2;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const v = sprite[r][c];
      if (v === 0) continue;
      if (flash) {
        ctx.fillStyle = "#fff";
      } else if (v === 1) {
        ctx.fillStyle = color;
      } else if (v === 2) {
        // lighter shade
        ctx.fillStyle = brighten(color, 40);
      } else if (v === 3) {
        ctx.fillStyle = brighten(color, 80);
      } else if (v === 4) {
        ctx.fillStyle = brighten(color, 120);
      } else {
        ctx.fillStyle = "#fff";
      }
      ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
    }
  }
}

function brighten(hex: string, amount: number): string {
  const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + amount);
  const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + amount);
  const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + amount);
  return `rgb(${r},${g},${b})`;
}

// ============================================================
// BEZIER PATH UTILITIES
// ============================================================

function bezierPoint(pts: Vec2[], t: number): Vec2 {
  const p = pts.map((pt) => ({ ...pt }));
  const n = p.length - 1;
  for (let r = 1; r <= n; r++) {
    for (let i = 0; i <= n - r; i++) {
      p[i].x = (1 - t) * p[i].x + t * p[i + 1].x;
      p[i].y = (1 - t) * p[i].y + t * p[i + 1].y;
    }
  }
  return p[0];
}

function entryPath(
  side: "left" | "right" | "top",
  tx: number,
  ty: number,
): Vec2[] {
  if (side === "top") {
    return [
      { x: tx, y: -40 },
      { x: tx + 80, y: GH * 0.2 },
      { x: tx - 60, y: GH * 0.4 },
      { x: tx, y: ty },
    ];
  }
  if (side === "left") {
    return [
      { x: -40, y: GH * 0.35 },
      { x: GW * 0.3, y: GH * 0.15 },
      { x: GW * 0.7, y: GH * 0.45 },
      { x: tx, y: ty },
    ];
  }
  return [
    { x: GW + 40, y: GH * 0.35 },
    { x: GW * 0.7, y: GH * 0.15 },
    { x: GW * 0.3, y: GH * 0.45 },
    { x: tx, y: ty },
  ];
}

function divePath(ex: number, ey: number, px: number): Vec2[] {
  const dx = Math.random() > 0.5 ? 80 : -80;
  return [
    { x: ex, y: ey },
    { x: ex + dx, y: ey + 120 },
    { x: px + (Math.random() - 0.5) * 80, y: GH * 0.65 },
    { x: px + (Math.random() - 0.5) * 60, y: GH + 30 },
  ];
}

// ============================================================
// GAME ENGINE
// ============================================================

class GalagaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animId = 0;
  private lastTime = 0;
  private accum = 0;
  private readonly TICK = 1000 / 60;

  private state: GameState = "TRANSITION";
  private stateTimer = 0;
  private frameCount = 0;
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private currentLevel = 0;

  private player!: Player;
  private enemies: Enemy[] = [];
  private bullets: Bullet[] = [];
  private particles: Particle[] = [];
  private stars: Star[] = [];
  private boss: FinalBoss | null = null;
  private capturedByEnemy: Enemy | null = null;

  private shakeIntensity = 0;
  private shakeDuration = 0;

  private formOffset = 0;
  private formTime = 0;
  private diveTimer = 0;
  private fireTimer = 0;

  private keys = new Set<string>();
  private sound: SoundEngine;
  private onExit: () => void;

  // Save / shop state
  private saveData: SaveData;
  private shopCursor = 0;
  private shopColorCursor = 0;
  private shopSection: "upgrades" | "colors" | "shapes" = "upgrades";
  private shopFlashTimer = 0;
  private shopErrorTimer = 0;
  private shopPurchaseFlash: number[] = [];
  private lastRunScore = 0;
  private effectiveFireCooldown = FIRE_COOLDOWN;
  private effectivePlayerSpeed = PLAYER_SPEED;
  private effectiveStartingLives = 3;
  private effectiveMaxBullets = MAX_BULLETS;
  private effectiveInvincibleFrames = INVINCIBLE_FRAMES;
  private effectiveBulletWidth = 4;
  private effectiveScoreMultiplier = 1.0;
  private effectiveForwardSpeed = 0;
  private effectivePiercing = 0;
  private effectiveLucky = 1.0;
  private effectiveSpreadCount = 0;
  private effectiveCritChance = 0;
  private effectiveBulletSpeed = 8;
  private effectiveArmor = 0;
  private effectiveTracking = 0;
  private effectiveSalvage = 0;
  private armorHitsLeft = 0;
  private shipColor = SHIP_COLORS[0];
  private currentShipSprite: number[][] = SHIP_SPRITE;
  private shopShapeCursor = 0;
  private shopTickerOffset = 0;
  private shopMarqueeHue = 0;
  private shopCursorGhost: { y: number; alpha: number }[] = [];
  private shopStaticTimer = 0;
  private shopUpgradeScroll = 0;
  private cheatBuffer: string[] = [];
  private cheatFlashTimer = 0;

  private scale = 1;
  private scaleX = 1;
  private offX = 0;
  private offY = 0;

  // Transition & mouse cursor
  private mouseX = GW / 2;
  private mouseY = GH / 2;
  private transitionAlpha = 0;
  private cursorMorphT = 0;

  // Dynamic letterbox
  private targetScalePct = 1;
  private currentScalePct = 1;
  private maxScale = 1;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundResize: () => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private timeouts: number[] = [];

  constructor(canvas: HTMLCanvasElement, onExit: () => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.onExit = onExit;
    this.sound = new SoundEngine();
    this.saveData = this.loadSave();
    this.applyUpgrades();
    this.resetPlayer();
    this.initStars();
    this.resize();

    this.boundKeyDown = (e) => this.onKeyDown(e);
    this.boundKeyUp = (e) => this.onKeyUp(e);
    this.boundResize = () => this.resize();
    this.boundMouseMove = (e) => this.onMouseMove(e);
  }

  start() {
    window.addEventListener("keydown", this.boundKeyDown);
    window.addEventListener("keyup", this.boundKeyUp);
    window.addEventListener("resize", this.boundResize);
    this.canvas.addEventListener("mousemove", this.boundMouseMove);
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  destroy() {
    cancelAnimationFrame(this.animId);
    window.removeEventListener("keydown", this.boundKeyDown);
    window.removeEventListener("keyup", this.boundKeyUp);
    window.removeEventListener("resize", this.boundResize);
    this.canvas.removeEventListener("mousemove", this.boundMouseMove);
    this.timeouts.forEach((t) => clearTimeout(t));
    this.sound.destroy();
  }

  // ---- Resize ----

  private resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.canvas.style.width = window.innerWidth + "px";
    this.canvas.style.height = window.innerHeight + "px";
    const sx = this.canvas.width / GW;
    const sy = this.canvas.height / GH;
    this.maxScale = Math.min(sx, sy);
    this.scale = this.maxScale;
    this.scaleX = this.scale;
    this.offX = (this.canvas.width - GW * this.scale) / 2;
    this.offY = (this.canvas.height - GH * this.scale) / 2;
  }

  // ---- Save / Upgrades ----

  private loadSave(): SaveData {
    try {
      const raw = localStorage.getItem("galaga_save");
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_SAVE, ...parsed, upgradeLevels: { ...DEFAULT_SAVE.upgradeLevels, ...parsed.upgradeLevels } };
      }
    } catch { /* ignore */ }
    return { ...DEFAULT_SAVE, upgradeLevels: { ...DEFAULT_SAVE.upgradeLevels } };
  }

  private saveSave() {
    localStorage.setItem("galaga_save", JSON.stringify(this.saveData));
  }

  private applyUpgrades() {
    const lvl = this.saveData.upgradeLevels;
    this.effectiveMaxBullets = MAX_BULLETS + (lvl.fireRate || 0);
    this.effectivePlayerSpeed = PLAYER_SPEED + (lvl.shipSpeed || 0) * 0.5;
    this.effectiveStartingLives = 3 + (lvl.extraLife || 0);
    this.effectiveInvincibleFrames = INVINCIBLE_FRAMES + (lvl.shield || 0) * 20;
    this.effectiveBulletWidth = 4 + (lvl.magnet || 0);
    this.effectiveFireCooldown = Math.max(2, FIRE_COOLDOWN - (lvl.rapidFire || 0));
    this.effectiveScoreMultiplier = 1.0 + (lvl.scoreBoost || 0) * 0.1;
    this.effectiveForwardSpeed = (lvl.rearBooster || 0) * 0.5;
    this.effectivePiercing = (lvl.piercing || 0);
    this.effectiveLucky = 1.0 + (lvl.lucky || 0) * 0.08;
    this.effectiveSpreadCount = Math.floor((lvl.spreadShot || 0) / 2);
    this.effectiveCritChance = (lvl.critHit || 0) * 0.05;
    this.effectiveBulletSpeed = 8 + (lvl.turbo || 0) * 0.5;
    this.effectiveArmor = (lvl.armor || 0);
    this.effectiveTracking = (lvl.tracker || 0) * 0.01;
    this.effectiveSalvage = (lvl.salvage || 0) * 20;
    this.shipColor = SHIP_COLORS[this.saveData.shipColorIndex] || SHIP_COLORS[0];
    this.shopColorCursor = this.saveData.shipColorIndex;
    this.currentShipSprite = SHIP_SHAPES[this.saveData.shipShapeIndex] || SHIP_SHAPES[0];
    this.shopShapeCursor = this.saveData.shipShapeIndex || 0;
  }

  // ---- Stars ----

  private initStars() {
    this.stars = [];
    for (let i = 0; i < 120; i++) {
      const layer = Math.floor(Math.random() * 3);
      this.stars.push({
        x: Math.random() * GW,
        y: Math.random() * GH,
        speed: 0.3 + layer * 0.6,
        brightness: 0.25 + layer * 0.3,
        size: 1 + layer,
      });
    }
  }

  private updateStars() {
    for (const s of this.stars) {
      s.y += s.speed;
      if (s.y > GH) {
        s.y = 0;
        s.x = Math.random() * GW;
      }
    }
  }

  // ---- Player ----

  private resetPlayer() {
    this.player = {
      x: GW / 2,
      y: GH - 50,
      w: 10 * PX,
      h: 5 * PX,
      lives: this.effectiveStartingLives,
      invincibleTimer: 0,
      visible: true,
      fireTimer: 0,
      respawnTimer: 0,
      dead: false,
      dualFighter: false,
    };
    this.armorHitsLeft = this.effectiveArmor;
  }

  // ---- Input ----

  private onKeyDown(e: KeyboardEvent) {
    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)
    ) {
      e.preventDefault();
    }
    this.keys.add(e.key);

    if (e.key === "Escape") {
      if (this.state === "SHOP") {
        this.onExit();
        return;
      }
      this.onExit();
      return;
    }

    if (this.state === "SHOP") {
      this.handleShopInput(e.key);
      return;
    }

    // Cheat code: up down left right on title screen
    if (this.state === "TITLE") {
      const cheatSeq = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
      this.cheatBuffer.push(e.key);
      if (this.cheatBuffer.length > cheatSeq.length) this.cheatBuffer.shift();
      if (this.cheatBuffer.length === cheatSeq.length && this.cheatBuffer.every((k, i) => k === cheatSeq[i])) {
        this.saveData.lifetimePoints = 999999;
        this.saveSave();
        this.sound.purchase();
        this.cheatBuffer = [];
        this.cheatFlashTimer = 180;
      }
    }

    if (e.key === "Enter" || e.key === " ") {
      if (this.state === "TRANSITION") {
        this.state = "TITLE";
        this.stateTimer = 0;
        this.transitionAlpha = 1;
        this.cursorMorphT = 1;
      } else if (this.state === "TITLE") {
        this.sound.init();
        this.startLevel(0);
        this.cheatBuffer = [];
      } else if (this.state === "GAME_OVER") {
        if (e.key === "Enter") {
          this.enterShop();
        }
      } else if (this.state === "VICTORY") {
        if (e.key === "Enter") {
          this.enterShop();
        }
      }
    }
  }

  private onKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.key);
  }

  private onMouseMove(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const cx = (e.clientX - rect.left) * dpr;
    const cy = (e.clientY - rect.top) * dpr;
    this.mouseX = (cx - this.offX) / this.scale;
    this.mouseY = (cy - this.offY) / this.scale;
  }

  // ---- Shop ----

  private enterShop() {
    this.lastRunScore = this.score;
    this.saveData.lifetimePoints += Math.floor((this.score + (this.currentLevel * 100)) * this.effectiveLucky);
    this.saveData.totalRuns++;
    if (this.score > this.saveData.highScore) {
      this.saveData.highScore = this.score;
    }
    this.saveSave();
    this.state = "SHOP";
    this.stateTimer = 0;
    this.shopCursor = 0;
    this.shopSection = "upgrades";
    this.shopFlashTimer = 0;
    this.shopErrorTimer = 0;
    this.shopPurchaseFlash = [];
    this.targetScalePct = 1.0;
    this.sound.stopBossMusic();
  }

  private handleShopInput(key: string) {
    if (key === " ") {
      // Start new game
      this.score = 0;
      this.combo = 0;
      this.applyUpgrades();
      this.resetPlayer();
      this.startLevel(0);
      return;
    }

    const VISIBLE_UPGRADES = 7;

    if (key === "ArrowUp" || key === "w") {
      if (this.shopSection === "shapes") {
        this.shopSection = "colors";
        this.sound.menuMove();
      } else if (this.shopSection === "colors") {
        this.shopSection = "upgrades";
        this.shopCursor = UPGRADE_DEFS.length - 1;
        this.shopUpgradeScroll = Math.max(0, UPGRADE_DEFS.length - VISIBLE_UPGRADES);
        this.sound.menuMove();
      } else if (this.shopCursor > 0) {
        const prevY = this.getShopCursorY();
        this.shopCursor--;
        if (this.shopCursor < this.shopUpgradeScroll) this.shopUpgradeScroll = this.shopCursor;
        this.shopCursorGhost.push({ y: prevY, alpha: 0.6 });
        this.sound.menuMove();
      }
    }

    if (key === "ArrowDown" || key === "s") {
      if (this.shopSection === "upgrades") {
        if (this.shopCursor < UPGRADE_DEFS.length - 1) {
          const prevY = this.getShopCursorY();
          this.shopCursor++;
          if (this.shopCursor >= this.shopUpgradeScroll + VISIBLE_UPGRADES) {
            this.shopUpgradeScroll = this.shopCursor - VISIBLE_UPGRADES + 1;
          }
          this.shopCursorGhost.push({ y: prevY, alpha: 0.6 });
          this.sound.menuMove();
        } else {
          this.shopSection = "colors";
          this.sound.menuMove();
        }
      } else if (this.shopSection === "colors") {
        this.shopSection = "shapes";
        this.sound.menuMove();
      }
    }

    if (key === "ArrowLeft" || key === "a") {
      if (this.shopSection === "colors") {
        this.shopColorCursor = (this.shopColorCursor - 1 + SHIP_COLORS.length) % SHIP_COLORS.length;
        this.saveData.shipColorIndex = this.shopColorCursor;
        this.shipColor = SHIP_COLORS[this.shopColorCursor];
        this.saveSave();
        this.shopStaticTimer = 6;
        this.sound.menuMove();
      } else if (this.shopSection === "shapes") {
        this.shopShapeCursor = (this.shopShapeCursor - 1 + SHIP_SHAPES.length) % SHIP_SHAPES.length;
        this.saveData.shipShapeIndex = this.shopShapeCursor;
        this.currentShipSprite = SHIP_SHAPES[this.shopShapeCursor];
        this.saveSave();
        this.shopStaticTimer = 6;
        this.sound.menuMove();
      }
    }

    if (key === "ArrowRight" || key === "d") {
      if (this.shopSection === "colors") {
        this.shopColorCursor = (this.shopColorCursor + 1) % SHIP_COLORS.length;
        this.saveData.shipColorIndex = this.shopColorCursor;
        this.shipColor = SHIP_COLORS[this.shopColorCursor];
        this.saveSave();
        this.shopStaticTimer = 6;
        this.sound.menuMove();
      } else if (this.shopSection === "shapes") {
        this.shopShapeCursor = (this.shopShapeCursor + 1) % SHIP_SHAPES.length;
        this.saveData.shipShapeIndex = this.shopShapeCursor;
        this.currentShipSprite = SHIP_SHAPES[this.shopShapeCursor];
        this.saveSave();
        this.shopStaticTimer = 6;
        this.sound.menuMove();
      }
    }

    if (key === "Enter") {
      if (this.shopSection === "upgrades") {
        this.tryPurchaseUpgrade();
      }
    }
  }

  private getShopCursorY(): number {
    return 138 + (this.shopCursor - this.shopUpgradeScroll) * 42;
  }

  private tryPurchaseUpgrade() {
    const def = UPGRADE_DEFS[this.shopCursor];
    const currentLevel = this.saveData.upgradeLevels[def.key] || 0;
    if (currentLevel >= def.maxLevel) {
      this.shopErrorTimer = 30;
      this.sound.error();
      return;
    }
    const cost = def.costs[currentLevel];
    if (this.saveData.lifetimePoints < cost) {
      this.shopErrorTimer = 30;
      this.sound.error();
      return;
    }
    this.saveData.lifetimePoints -= cost;
    this.saveData.upgradeLevels[def.key] = currentLevel + 1;
    this.saveSave();
    this.applyUpgrades();
    this.shopFlashTimer = 20;
    this.shopPurchaseFlash.push(this.shopCursor);
    this.sound.purchase();
  }

  // ---- Level init ----

  private startLevel(idx: number) {
    this.currentLevel = idx;
    this.state = "STAGE_INTRO";
    this.stateTimer = 0;

    // Dynamic letterbox: narrow early, expands to full screen by level 100
    this.targetScalePct = 0.5 + (idx / 99) * 0.5;

    this.enemies = [];
    this.bullets = [];
    this.particles = [];
    this.boss = null;
    this.formTime = 0;
    this.formOffset = 0;

    const cfg = LEVELS[idx];
    this.diveTimer = cfg.diveInterval;
    this.fireTimer = cfg.enemyFireRate;

    this.player.x = GW / 2;
    this.player.y = GH - 50;
    this.player.dead = false;
    this.player.invincibleTimer = 60;
    this.player.visible = true;

    if (cfg.isBoss) {
      const sector = Math.floor(idx / 10);
      const bSprite = BOSS_SPRITES[sector];
      const bossHp = 30 + sector * 25;
      this.boss = {
        x: GW / 2,
        y: -80,
        w: bSprite[0].length * PX,
        h: bSprite.length * PX,
        hp: bossHp,
        maxHp: bossHp,
        phase: 1,
        moveTimer: 0,
        fireTimer: 0,
        minionTimer: 0,
        flashTimer: 0,
        vx: 0,
        vy: 0,
        active: true,
        entering: true,
        enterT: 0,
        defeated: false,
        defeatTimer: 0,
        bossType: sector,
        specialTimer: 0,
        invisible: false,
      };
    } else {
      const sides: ("left" | "right" | "top")[] = ["top", "left", "right"];
      for (let r = 0; r < cfg.rows; r++) {
        for (let c = 0; c < cfg.cols; c++) {
          const type = cfg.typePerRow[r];
          const hp = type === "bossGalaga" ? 2 : 1;
          const pts =
            type === "zako" ? 100 : type === "bee" ? 150 : 400;
          const wave = r % cfg.entryWaves;
          const fx = formX(c);
          const fy = formY(r);
          const side = sides[wave % sides.length];

          this.enemies.push({
            x: -100,
            y: -100,
            w: type === "bossGalaga" ? 12 * PX : 10 * PX,
            h: type === "bossGalaga" ? 7 * PX : 6 * PX,
            type,
            state: "entering",
            hp,
            maxHp: hp,
            points: pts,
            formCol: c,
            formRow: r,
            path: entryPath(side, fx, fy),
            pathT: 0,
            pathSpeed: 0.012 + Math.random() * 0.004,
            animFrame: 0,
            animTimer: 0,
            canFire: false,
            fireTimer: 60 + Math.random() * 120,
            active: true,
            entryDelay: wave * 60 + c * 4,
            tractorBeamActive: false,
            tractorTimer: 0,
            hasCapturedShip: false,
          });
        }
      }
    }

    this.sound.levelStart();
    if (cfg.isBoss) {
      const t = window.setTimeout(() => this.sound.startBossMusic(), 2500);
      this.timeouts.push(t);
    }
  }

  // ---- Main loop ----

  private loop = (ts: number) => {
    this.animId = requestAnimationFrame(this.loop);
    const dt = ts - this.lastTime;
    this.lastTime = ts;
    this.accum += dt;

    while (this.accum >= this.TICK) {
      this.update();
      this.accum -= this.TICK;
    }
    this.render();
  };

  // ---- Update ----

  private update() {
    this.frameCount++;
    this.updateStars();
    this.updateParticles();
    if (this.shakeDuration > 0) this.shakeDuration--;

    switch (this.state) {
      case "TRANSITION":
        this.stateTimer++;
        this.transitionAlpha = Math.min(1, this.stateTimer / 240);
        this.cursorMorphT = Math.min(1, this.stateTimer / 180);
        if (this.stateTimer >= 240) {
          this.state = "TITLE";
          this.stateTimer = 0;
        }
        break;
      case "TITLE":
        if (this.cheatFlashTimer > 0) this.cheatFlashTimer--;
        break;
      case "STAGE_INTRO":
        this.stateTimer++;
        if (this.stateTimer >= 150) {
          this.state = "PLAYING";
          this.stateTimer = 0;
        }
        break;
      case "PLAYING":
        this.updatePlaying();
        break;
      case "PLAYER_DEATH":
        this.stateTimer++;
        this.updateEnemies();
        this.updateBullets();
        if (this.boss?.active) this.updateBoss();
        if (this.stateTimer >= RESPAWN_DELAY) {
          if (this.player.lives <= 0) {
            this.state = "GAME_OVER";
            this.stateTimer = 0;
            this.sound.gameOver();
            this.sound.stopBossMusic();
          } else {
            this.player.dead = false;
            this.player.x = GW / 2;
            this.player.y = GH - 50;
            this.player.invincibleTimer = this.effectiveInvincibleFrames;
            this.armorHitsLeft = this.effectiveArmor;
            this.state = "PLAYING";
          }
        }
        break;
      case "LEVEL_COMPLETE":
        this.stateTimer++;
        if (this.stateTimer >= 150) {
          if (this.currentLevel < 99) {
            this.startLevel(this.currentLevel + 1);
          } else {
            this.state = "VICTORY";
            this.stateTimer = 0;
            this.sound.victory();
          }
        }
        break;
      case "GAME_OVER":
        this.stateTimer++;
        break;
      case "SHOP":
        this.stateTimer++;
        if (this.shopFlashTimer > 0) this.shopFlashTimer--;
        if (this.shopErrorTimer > 0) this.shopErrorTimer--;
        if (this.shopStaticTimer > 0) this.shopStaticTimer--;
        this.shopTickerOffset += 0.8;
        this.shopMarqueeHue = (this.shopMarqueeHue + 2) % 360;
        // Decay cursor ghosts
        for (let i = this.shopCursorGhost.length - 1; i >= 0; i--) {
          this.shopCursorGhost[i].alpha -= 0.08;
          if (this.shopCursorGhost[i].alpha <= 0) this.shopCursorGhost.splice(i, 1);
        }
        // Decay purchase flash
        if (this.shopPurchaseFlash.length > 0 && this.shopFlashTimer <= 0) {
          this.shopPurchaseFlash = [];
        }
        break;
      case "VICTORY":
        this.stateTimer++;
        // Victory particles
        if (this.stateTimer % 10 === 0) {
          this.spawnExplosion(
            Math.random() * GW,
            Math.random() * GH * 0.6,
            8,
          );
        }
        break;
    }

    // Animate letterbox scale
    if (Math.abs(this.currentScalePct - this.targetScalePct) > 0.001) {
      this.currentScalePct += (this.targetScalePct - this.currentScalePct) * 0.02;
      this.resize();
    }
  }

  private updatePlaying() {
    // Player movement
    if (!this.player.dead) {
      if (this.keys.has("ArrowLeft") || this.keys.has("a")) {
        this.player.x = Math.max(this.player.w / 2, this.player.x - this.effectivePlayerSpeed);
      }
      if (this.keys.has("ArrowRight") || this.keys.has("d")) {
        this.player.x = Math.min(
          GW - this.player.w / 2,
          this.player.x + this.effectivePlayerSpeed,
        );
      }

      // Vertical movement (rear booster enables forward, backward always available)
      if ((this.keys.has("ArrowUp") || this.keys.has("w")) && this.effectiveForwardSpeed > 0) {
        this.player.y = Math.max(this.player.h / 2, this.player.y - this.effectiveForwardSpeed);
      }
      if (this.keys.has("ArrowDown") || this.keys.has("s")) {
        this.player.y = Math.min(GH - 20, this.player.y + 3);
      }

      // Firing
      this.player.fireTimer--;
      if (
        (this.keys.has(" ") || this.keys.has("ArrowUp") || this.keys.has("w")) &&
        this.player.fireTimer <= 0
      ) {
        const count = this.bullets.filter(
          (b) => b.isPlayer && b.active,
        ).length;
        const maxBullets = this.player.dualFighter ? this.effectiveMaxBullets * 2 : this.effectiveMaxBullets;
        if (count < maxBullets) {
          const bSpd = -this.effectiveBulletSpeed;
          const bw = this.effectiveBulletWidth;
          if (this.player.dualFighter) {
            // Fire from both ships
            this.bullets.push({
              x: this.player.x - 12, y: this.player.y - this.player.h / 2,
              vx: 0, vy: bSpd, isPlayer: true, w: bw, h: 12, active: true,
            });
            this.bullets.push({
              x: this.player.x + 12, y: this.player.y - this.player.h / 2,
              vx: 0, vy: bSpd, isPlayer: true, w: bw, h: 12, active: true,
            });
            // Spread shots for dual
            for (let sp = 1; sp <= this.effectiveSpreadCount; sp++) {
              const ang = sp * 0.15;
              this.bullets.push({
                x: this.player.x - 12, y: this.player.y - this.player.h / 2,
                vx: Math.sin(-ang) * -bSpd, vy: Math.cos(ang) * bSpd, isPlayer: true, w: bw, h: 12, active: true,
              });
              this.bullets.push({
                x: this.player.x + 12, y: this.player.y - this.player.h / 2,
                vx: Math.sin(ang) * -bSpd, vy: Math.cos(ang) * bSpd, isPlayer: true, w: bw, h: 12, active: true,
              });
            }
          } else {
            this.bullets.push({
              x: this.player.x, y: this.player.y - this.player.h / 2,
              vx: 0, vy: bSpd, isPlayer: true, w: bw, h: 12, active: true,
            });
            // Spread shots
            for (let sp = 1; sp <= this.effectiveSpreadCount; sp++) {
              const ang = sp * 0.15;
              this.bullets.push({
                x: this.player.x, y: this.player.y - this.player.h / 2,
                vx: Math.sin(-ang) * -bSpd, vy: Math.cos(ang) * bSpd, isPlayer: true, w: bw, h: 12, active: true,
              });
              this.bullets.push({
                x: this.player.x, y: this.player.y - this.player.h / 2,
                vx: Math.sin(ang) * -bSpd, vy: Math.cos(ang) * bSpd, isPlayer: true, w: bw, h: 12, active: true,
              });
            }
          }
          this.player.fireTimer = this.effectiveFireCooldown;
          this.sound.shoot();
        }
      }

      // Invincibility
      if (this.player.invincibleTimer > 0) {
        this.player.invincibleTimer--;
        this.player.visible =
          Math.floor(this.player.invincibleTimer / 4) % 2 === 0;
      } else {
        this.player.visible = true;
      }
    }

    // Formation sway
    const cfg = LEVELS[this.currentLevel];
    this.formTime += cfg.swaySpeed;
    this.formOffset = Math.sin(this.formTime * Math.PI * 2) * cfg.swayWidth;

    this.updateEnemies();
    this.updateBullets();
    if (this.boss?.active) this.updateBoss();
    this.checkCollisions();

    // Combo decay
    if (this.comboTimer > 0) this.comboTimer--;
    else this.combo = 0;

    // Win check
    if (!cfg.isBoss) {
      if (this.enemies.every((e) => !e.active)) {
        this.state = "LEVEL_COMPLETE";
        this.stateTimer = 0;
        this.sound.levelStart();
      }
    } else if (this.boss && this.boss.defeated && this.boss.defeatTimer <= 0) {
      this.sound.stopBossMusic();
      if (this.currentLevel >= 99) {
        this.state = "VICTORY";
        this.stateTimer = 0;
        this.sound.victory();
      } else {
        this.state = "LEVEL_COMPLETE";
        this.stateTimer = 0;
        this.sound.levelStart();
      }
    }
  }

  // ---- Enemies ----

  private updateEnemies() {
    const cfg = LEVELS[this.currentLevel];

    for (const e of this.enemies) {
      if (!e.active) continue;

      // Animation
      e.animTimer++;
      if (e.animTimer >= 15) {
        e.animTimer = 0;
        e.animFrame = e.animFrame === 0 ? 1 : 0;
      }

      if (e.state === "entering") {
        if (e.entryDelay > 0) {
          e.entryDelay--;
          continue;
        }
        if (e.path) {
          e.pathT += e.pathSpeed;
          if (e.pathT >= 1) {
            e.state = "formation";
            e.x = formX(e.formCol) + this.formOffset;
            e.y = formY(e.formRow);
          } else {
            const p = bezierPoint(e.path, Math.min(e.pathT, 1));
            e.x = p.x;
            e.y = p.y;
          }
        }
      } else if (e.state === "formation") {
        const tx = formX(e.formCol) + this.formOffset;
        const ty = formY(e.formRow);
        e.x += (tx - e.x) * 0.12;
        e.y += (ty - e.y) * 0.12;
      } else if (e.state === "diving") {
        if (e.path) {
          e.pathT += e.pathSpeed;
          // Boss Galaga tractor beam: stop midway and activate beam
          if (e.type === "bossGalaga" && e.tractorTimer > 0 && !e.tractorBeamActive && e.y > GH * 0.45) {
            e.state = "tractoring";
            e.tractorBeamActive = true;
            e.path = null;
            this.sound.tractorBeam();
          } else if (e.pathT >= 1) {
            e.active = false; // flew off screen
          } else {
            const p = bezierPoint(e.path, Math.min(e.pathT, 1));
            e.x = p.x;
            e.y = p.y;
          }
        }
        // Fire during dive
        if (e.canFire) {
          e.fireTimer--;
          if (e.fireTimer <= 0) {
            e.canFire = false;
            this.bullets.push({
              x: e.x,
              y: e.y + e.h / 2,
              vx: 0,
              vy: cfg.enemyBulletSpeed,
              isPlayer: false,
              w: 3,
              h: 6,
              active: true,
            });
          }
        }
      } else if (e.state === "tractoring") {
        // Tractor beam active — count down, check for capture
        e.tractorTimer--;
        if (e.tractorTimer <= 0) {
          e.tractorBeamActive = false;
          e.state = "formation"; // return to formation
        }
        // Check if player is in the beam
        if (e.tractorBeamActive && !this.player.dead && this.player.invincibleTimer <= 0) {
          const beamBotW = 50;
          const beamTopW = 12;
          if (this.player.y > e.y) {
            const t = Math.min(1, (this.player.y - e.y) / (GH - e.y));
            const beamW = beamTopW + (beamBotW - beamTopW) * t;
            if (Math.abs(this.player.x - e.x) < beamW / 2) {
              this.capturePlayer(e);
            }
          }
        }
      }
    }

    // Dive scheduling (only during PLAYING)
    if (this.state === "PLAYING" && !cfg.isBoss) {
      this.diveTimer--;
      if (this.diveTimer <= 0) {
        this.diveTimer = cfg.diveInterval;
        const candidates = this.enemies.filter(
          (e) => e.active && e.state === "formation",
        );
        const count = Math.min(cfg.diveCount, candidates.length);
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * candidates.length);
          const e = candidates.splice(idx, 1)[0];
          if (!e) continue;
          e.state = "diving";
          e.path = divePath(e.x, e.y, this.player.x);
          e.pathT = 0;
          e.pathSpeed = 0.012 + this.currentLevel * 0.004;
          e.canFire = true;
          e.fireTimer = 20 + Math.floor(Math.random() * 30);
          // Boss Galagas have a chance to do a tractor beam dive
          if (e.type === "bossGalaga" && !e.hasCapturedShip && Math.random() < 0.3) {
            e.tractorTimer = 150;
            e.canFire = false;
            e.pathSpeed = 0.008; // slower approach
          }
        }
      }

      // Frenzy mode
      if (cfg.frenzyThreshold > 0) {
        const alive = this.enemies.filter((e) => e.active);
        if (
          alive.length > 0 &&
          alive.length <= cfg.frenzyThreshold
        ) {
          for (const e of alive) {
            if (e.state === "formation" && Math.random() < 0.03) {
              e.state = "diving";
              e.path = divePath(e.x, e.y, this.player.x);
              e.pathT = 0;
              e.pathSpeed = 0.018;
              e.canFire = true;
              e.fireTimer = 15 + Math.floor(Math.random() * 20);
            }
          }
        }
      }

      // Formation enemy firing
      this.fireTimer--;
      if (this.fireTimer <= 0) {
        this.fireTimer = cfg.enemyFireRate;
        const shooters = this.enemies.filter(
          (e) => e.active && e.state === "formation",
        );
        if (shooters.length > 0) {
          const s = shooters[Math.floor(Math.random() * shooters.length)];
          const dx = this.player.x - s.x;
          const angle = Math.atan2(GH, dx) * 0.3;
          this.bullets.push({
            x: s.x,
            y: s.y + s.h / 2,
            vx: Math.sin(angle) * cfg.enemyBulletSpeed * 0.3,
            vy: cfg.enemyBulletSpeed,
            isPlayer: false,
            w: 3,
            h: 6,
            active: true,
          });
        }
      }
    }
  }

  // ---- Boss ----

  private updateBoss() {
    const b = this.boss!;
    if (!b.active) return;
    const bt = b.bossType;

    // Entrance
    if (b.entering) {
      b.enterT += 0.008;
      b.y = -80 + (90 - -80) * Math.min(b.enterT, 1);
      if (b.enterT >= 1) b.entering = false;
      return;
    }

    // Defeat sequence
    if (b.defeated) {
      b.defeatTimer--;
      if (b.defeatTimer % 6 === 0 && b.defeatTimer > 0) {
        this.spawnExplosion(
          b.x + (Math.random() - 0.5) * b.w * 2,
          b.y + (Math.random() - 0.5) * b.h * 2,
          15 + bt * 2,
        );
        this.shakeIntensity = 6 + bt;
        this.shakeDuration = 8;
      }
      return;
    }

    // Phase check
    const pct = b.hp / b.maxHp;
    if (pct <= 0.33 && b.phase < 3) {
      b.phase = 3;
      this.shakeIntensity = 8 + bt;
      this.shakeDuration = 20;
    } else if (pct <= 0.66 && b.phase < 2) {
      b.phase = 2;
      this.shakeIntensity = 5 + bt;
      this.shakeDuration = 15;
    }

    b.moveTimer++;
    b.specialTimer++;
    if (b.flashTimer > 0) b.flashTimer--;

    // ---- Movement per boss type ----
    const spd = 1 + bt * 0.15;
    if (bt <= 1) {
      // SENTINEL / HYDRA: sine movement
      b.x = GW / 2 + Math.sin(b.moveTimer * 0.02 * spd) * (140 + b.phase * 20);
      if (b.phase >= 2) b.y = 90 + Math.sin(b.moveTimer * 0.015 * spd) * 25;
    } else if (bt === 2) {
      // SERPENT: wide sine wave
      b.x = GW / 2 + Math.sin(b.moveTimer * 0.025) * 200;
      b.y = 80 + Math.sin(b.moveTimer * 0.04) * 40;
    } else if (bt === 3) {
      // KRAKEN: slow drift, creeping down in phase 3
      b.x = GW / 2 + Math.sin(b.moveTimer * 0.012) * 120;
      b.y = (b.phase === 3 ? 110 : 90) + Math.sin(b.moveTimer * 0.008) * 15;
    } else if (bt === 4) {
      // CHIMERA: teleport every 180 frames
      if (b.specialTimer % 180 === 0 && b.phase >= 2) {
        b.x = 60 + Math.random() * (GW - 120);
        b.y = 60 + Math.random() * 80;
        this.spawnExplosion(b.x, b.y, 6);
      } else {
        b.x += Math.sin(b.moveTimer * 0.03) * 2;
      }
    } else if (bt === 5) {
      // WYRM: diagonal sweeps
      b.x = GW / 2 + Math.sin(b.moveTimer * 0.018) * 190;
      b.y = 90 + Math.cos(b.moveTimer * 0.025) * 50;
    } else if (bt === 6) {
      // COLOSSUS: very slow, screen shake pulses
      b.x = GW / 2 + Math.sin(b.moveTimer * 0.008) * 100;
      b.y = 90 + Math.sin(b.moveTimer * 0.005) * 10;
      if (b.specialTimer % 120 === 0) {
        this.shakeIntensity = 4;
        this.shakeDuration = 10;
      }
    } else if (bt === 7) {
      // PHANTOM: teleport + invisible phases
      b.x = GW / 2 + Math.sin(b.moveTimer * 0.03) * 160;
      b.y = 80 + Math.sin(b.moveTimer * 0.02) * 30;
      b.invisible = b.specialTimer % 240 > 180;
      if (b.specialTimer % 240 === 180) {
        b.x = 60 + Math.random() * (GW - 120);
        this.spawnExplosion(b.x, b.y, 5);
      }
    } else if (bt === 8) {
      // TITAN: combined patterns
      const moveMode = Math.floor(b.moveTimer / 300) % 3;
      if (moveMode === 0) {
        b.x = GW / 2 + Math.sin(b.moveTimer * 0.025) * 180;
      } else if (moveMode === 1) {
        b.vx += (Math.random() - 0.5) * 1.2;
        b.vx *= 0.94;
        b.x += b.vx;
      } else {
        if (b.specialTimer % 150 === 0) {
          b.x = 60 + Math.random() * (GW - 120);
          this.spawnExplosion(b.x, b.y, 8);
        }
      }
      b.x = Math.max(b.w, Math.min(GW - b.w, b.x));
      b.y = 80 + Math.sin(b.moveTimer * 0.02) * 35;
    } else {
      // OMEGA: full chaos — all movement types, creeps forward
      const moveMode = Math.floor(b.moveTimer / 200) % 4;
      if (moveMode === 0) b.x = GW / 2 + Math.sin(b.moveTimer * 0.03) * 200;
      else if (moveMode === 1) { b.vx += (Math.random() - 0.5) * 1.5; b.vx *= 0.93; b.x += b.vx; }
      else if (moveMode === 2) b.x = GW / 2 + Math.sin(b.moveTimer * 0.02) * Math.cos(b.moveTimer * 0.035) * 180;
      else if (b.specialTimer % 120 === 0) { b.x = 60 + Math.random() * (GW - 120); this.spawnExplosion(b.x, b.y, 10); }
      b.x = Math.max(b.w, Math.min(GW - b.w, b.x));
      b.y = (b.phase === 3 ? 120 : 85) + Math.sin(b.moveTimer * 0.025) * 40;
    }

    // ---- Firing per boss type ----
    b.fireTimer++;
    const baseRate = Math.max(12, 70 - bt * 5);
    const rate = b.phase === 3 ? baseRate * 0.4 : b.phase === 2 ? baseRate * 0.65 : baseRate;
    const bulletSpd = 3 + bt * 0.3;

    if (b.fireTimer >= rate) {
      b.fireTimer = 0;
      if (!b.invisible) {
        if (bt <= 1) {
          // Single/triple shots
          const count = b.phase >= 2 ? 3 : 1;
          for (let i = 0; i < count; i++) {
            const a = count === 1 ? 0 : (i - 1) * 0.3;
            this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.sin(a) * bulletSpd, vy: Math.cos(a) * bulletSpd, isPlayer: false, w: 4, h: 6, active: true });
          }
        } else if (bt === 2) {
          // Spiral pattern
          const spiralCount = 3 + b.phase * 2;
          for (let i = 0; i < spiralCount; i++) {
            const a = (b.moveTimer * 0.1) + (i / spiralCount) * Math.PI * 2;
            this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.sin(a) * bulletSpd, vy: Math.cos(a) * bulletSpd, isPlayer: false, w: 4, h: 4, active: true });
          }
        } else if (bt === 3) {
          // Wave bullets from sides (tentacle slaps)
          const waveCount = 4 + b.phase * 2;
          for (let i = 0; i < waveCount; i++) {
            const a = -0.6 + (i / (waveCount - 1)) * 1.2;
            this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.sin(a) * bulletSpd, vy: bulletSpd, isPlayer: false, w: 4, h: 6, active: true });
          }
        } else if (bt === 4) {
          // Random burst
          const burstCount = 3 + b.phase * 2;
          for (let i = 0; i < burstCount; i++) {
            const a = (Math.random() - 0.5) * 1.5;
            this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.sin(a) * bulletSpd, vy: bulletSpd * (0.7 + Math.random() * 0.6), isPlayer: false, w: 4, h: 5, active: true });
          }
        } else if (bt === 5) {
          // Breath attack — wide fan
          const fanCount = 5 + b.phase * 3;
          for (let i = 0; i < fanCount; i++) {
            const a = -0.8 + (i / (fanCount - 1)) * 1.6;
            this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.sin(a) * bulletSpd * 1.2, vy: Math.cos(a) * bulletSpd, isPlayer: false, w: 3, h: 5, active: true });
          }
        } else if (bt === 6) {
          // Massive spread
          const spreadNum = 5 + b.phase * 3;
          for (let i = -Math.floor(spreadNum / 2); i <= Math.floor(spreadNum / 2); i++) {
            this.bullets.push({ x: b.x, y: b.y + b.h, vx: i * 1.0, vy: bulletSpd, isPlayer: false, w: 5, h: 7, active: true });
          }
        } else if (bt === 7) {
          // Targeted shots (when visible)
          const ang = Math.atan2(this.player.y - b.y, this.player.x - b.x);
          for (let i = 0; i < 2 + b.phase; i++) {
            const spread = (i - (1 + b.phase) / 2) * 0.12;
            this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.cos(ang + spread) * bulletSpd * 1.3, vy: Math.sin(ang + spread) * bulletSpd * 1.3, isPlayer: false, w: 4, h: 4, active: true });
          }
        } else {
          // TITAN / OMEGA: everything
          const pattern = Math.floor(b.moveTimer / 60) % 4;
          if (pattern === 0) {
            for (let i = -3; i <= 3; i++) this.bullets.push({ x: b.x, y: b.y + b.h, vx: i * 1.1, vy: bulletSpd, isPlayer: false, w: 4, h: 6, active: true });
          } else if (pattern === 1) {
            const sc = 4 + b.phase * 2;
            for (let i = 0; i < sc; i++) { const a = (b.moveTimer * 0.08) + (i / sc) * Math.PI * 2; this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.sin(a) * bulletSpd, vy: Math.cos(a) * bulletSpd, isPlayer: false, w: 4, h: 4, active: true }); }
          } else if (pattern === 2) {
            const ang = Math.atan2(this.player.y - b.y, this.player.x - b.x);
            for (let i = 0; i < 3; i++) this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.cos(ang) * (bulletSpd + i * 0.5), vy: Math.sin(ang) * (bulletSpd + i * 0.5), isPlayer: false, w: 5, h: 5, active: true });
          } else {
            const fc = 7 + b.phase * 2;
            for (let i = 0; i < fc; i++) { const a = -1 + (i / (fc - 1)) * 2; this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.sin(a) * bulletSpd, vy: bulletSpd, isPlayer: false, w: 3, h: 5, active: true }); }
          }
        }
      }
    }

    // Homing shots for bosses 4+
    if (bt >= 4 && b.phase >= 2 && b.fireTimer % 45 === 0 && !b.invisible) {
      const ang = Math.atan2(this.player.y - b.y, this.player.x - b.x);
      this.bullets.push({ x: b.x, y: b.y + b.h, vx: Math.cos(ang) * 2.5, vy: Math.sin(ang) * 2.5, isPlayer: false, w: 5, h: 5, active: true });
    }

    // Minion spawning — scales with boss type
    if (b.phase >= 2 || bt >= 3) {
      b.minionTimer++;
      const mRate = Math.max(80, 300 - bt * 20 - (b.phase - 1) * 40);
      if (b.minionTimer >= mRate) {
        b.minionTimer = 0;
        const count = Math.min(8, 2 + bt + (b.phase - 1) * 2);
        for (let i = 0; i < count; i++) {
          this.enemies.push({
            x: b.x + (i - count / 2) * 30, y: b.y + 20,
            w: 8 * PX, h: 5 * PX, type: "minion", state: "diving",
            hp: 1 + Math.floor(bt / 4), maxHp: 1 + Math.floor(bt / 4), points: 50 + bt * 10,
            formCol: 0, formRow: 0,
            path: divePath(b.x + (i - count / 2) * 30, b.y + 20, this.player.x + (Math.random() - 0.5) * 100),
            pathT: 0, pathSpeed: 0.015 + bt * 0.002,
            animFrame: 0, animTimer: 0, canFire: true,
            fireTimer: 20 + Math.floor(Math.random() * 30),
            active: true, entryDelay: i * 5,
            tractorBeamActive: false, tractorTimer: 0, hasCapturedShip: false,
          });
        }
      }
    }
  }

  // ---- Bullets ----

  private updateBullets() {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      if (!b.active) {
        this.bullets.splice(i, 1);
        continue;
      }
      // Tracking: player bullets home toward nearest enemy
      if (b.isPlayer && this.effectiveTracking > 0) {
        let nearest: { x: number; y: number } | null = null;
        let nearDist = Infinity;
        for (const e of this.enemies) {
          if (!e.active) continue;
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < nearDist) { nearDist = d; nearest = e; }
        }
        if (this.boss?.active && !this.boss.defeated) {
          const d = Math.hypot(this.boss.x - b.x, this.boss.y - b.y);
          if (d < nearDist) { nearest = this.boss; }
        }
        if (nearest) {
          const ang = Math.atan2(nearest.y - b.y, nearest.x - b.x);
          b.vx += Math.cos(ang) * this.effectiveTracking;
          b.vy += Math.sin(ang) * this.effectiveTracking;
        }
      }
      b.x += b.vx;
      b.y += b.vy;
      if (b.y < -20 || b.y > GH + 20 || b.x < -20 || b.x > GW + 20) {
        this.bullets.splice(i, 1);
      }
    }
  }

  // ---- Collisions ----

  private aabb(
    ax: number, ay: number, aw: number, ah: number,
    bx: number, by: number, bw: number, bh: number,
  ): boolean {
    return (
      ax - aw / 2 < bx + bw / 2 &&
      ax + aw / 2 > bx - bw / 2 &&
      ay - ah / 2 < by + bh / 2 &&
      ay + ah / 2 > by - bh / 2
    );
  }

  private checkCollisions() {
    // Player bullets vs enemies
    for (const bullet of this.bullets) {
      if (!bullet.active || !bullet.isPlayer) continue;
      for (const e of this.enemies) {
        if (!e.active) continue;
        if (this.aabb(bullet.x, bullet.y, bullet.w, bullet.h, e.x, e.y, e.w, e.h)) {
          // Crit hit check
          const dmg = (this.effectiveCritChance > 0 && Math.random() < this.effectiveCritChance) ? 2 : 1;
          e.hp -= dmg;
          if (e.hp <= 0) {
            // Piercing: bullet survives on kill
            if (this.effectivePiercing <= 0 || Math.random() > this.effectivePiercing * 0.33) {
              bullet.active = false;
            }
          } else {
            bullet.active = false;
          }
          if (e.hp <= 0) {
            e.active = false;
            e.state = "dead";
            this.spawnExplosion(e.x, e.y, 12);
            this.combo++;
            this.comboTimer = 60;
            this.score += Math.floor((e.points + this.effectiveSalvage) * Math.min(this.combo, 8) * this.effectiveScoreMultiplier);
            this.sound.enemyHit();
            // Free captured ship → dual fighter
            if (e.hasCapturedShip && !this.player.dead) {
              this.player.dualFighter = true;
              this.capturedByEnemy = null;
              this.sound.freeShip();
            }
          } else {
            this.sound.enemyHit();
          }
          break;
        }
      }

      // Player bullets vs boss
      if (
        this.boss?.active &&
        !this.boss.defeated &&
        !this.boss.entering
      ) {
        if (
          this.aabb(
            bullet.x, bullet.y, bullet.w, bullet.h,
            this.boss.x, this.boss.y, this.boss.w, this.boss.h,
          )
        ) {
          bullet.active = false;
          this.boss.hp--;
          this.boss.flashTimer = 6;
          this.score += 10;
          this.sound.enemyHit();
          if (this.boss.hp <= 0) {
            this.boss.defeated = true;
            this.boss.defeatTimer = 120;
            this.score += 5000;
            this.shakeIntensity = 10;
            this.shakeDuration = 30;
            this.spawnExplosion(this.boss.x, this.boss.y, 30);
          }
        }
      }
    }

    // Enemy bullets / bodies vs player
    if (!this.player.dead && this.player.invincibleTimer <= 0) {
      for (const bullet of this.bullets) {
        if (!bullet.active || bullet.isPlayer) continue;
        if (
          this.aabb(
            bullet.x, bullet.y, bullet.w, bullet.h,
            this.player.x, this.player.y, this.player.w, this.player.h,
          )
        ) {
          bullet.active = false;
          this.killPlayer();
          return;
        }
      }

      for (const e of this.enemies) {
        if (!e.active) continue;
        if (
          this.aabb(
            this.player.x, this.player.y, this.player.w, this.player.h,
            e.x, e.y, e.w, e.h,
          )
        ) {
          e.active = false;
          this.spawnExplosion(e.x, e.y, 8);
          this.killPlayer();
          return;
        }
      }

      // Boss body
      if (this.boss?.active && !this.boss.defeated) {
        if (
          this.aabb(
            this.player.x, this.player.y, this.player.w, this.player.h,
            this.boss.x, this.boss.y, this.boss.w, this.boss.h,
          )
        ) {
          this.killPlayer();
        }
      }
    }
  }

  private killPlayer() {
    // Armor absorbs hits
    if (this.armorHitsLeft > 0) {
      this.armorHitsLeft--;
      this.player.invincibleTimer = 60;
      this.shakeIntensity = 3;
      this.shakeDuration = 8;
      this.sound.enemyHit();
      return;
    }
    // Dual fighter absorbs one hit
    if (this.player.dualFighter) {
      this.player.dualFighter = false;
      this.player.invincibleTimer = this.effectiveInvincibleFrames;
      this.spawnExplosion(this.player.x + 12, this.player.y, 10);
      this.shakeIntensity = 4;
      this.shakeDuration = 10;
      this.sound.playerDeath();
      return;
    }
    this.player.dead = true;
    this.player.lives--;
    this.spawnExplosion(this.player.x, this.player.y, 20);
    this.shakeIntensity = 8;
    this.shakeDuration = 20;
    this.sound.playerDeath();
    this.combo = 0;
    this.state = "PLAYER_DEATH";
    this.stateTimer = 0;
  }

  private capturePlayer(captor: Enemy) {
    this.player.dead = true;
    this.player.lives--;
    this.sound.playerDeath();
    this.combo = 0;
    captor.tractorBeamActive = false;
    captor.tractorTimer = 0;
    captor.hasCapturedShip = true;
    captor.state = "formation";
    this.capturedByEnemy = captor;
    this.state = "PLAYER_DEATH";
    this.stateTimer = 0;
  }

  // ---- Particles ----

  private spawnExplosion(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 20 + Math.random() * 20,
        maxLife: 40,
        color: EXPLOSION_COLORS[Math.floor(Math.random() * EXPLOSION_COLORS.length)],
        size: 2 + Math.random() * 3,
      });
    }
  }

  private updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.97;
      p.vy *= 0.97;
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  // ---- Render ----

  private render() {
    const ctx = this.ctx;
    let sx = 0, sy = 0;
    if (this.shakeDuration > 0) {
      sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // During transition: canvas transparent so page particles show through
    if (this.state === "TRANSITION") {
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.fillStyle = `rgba(10,10,26,${this.transitionAlpha})`;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } else {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    ctx.setTransform(
      this.scale, 0, 0, this.scale,
      this.offX + sx * this.scale,
      this.offY + sy * this.scale,
    );

    // Background
    if (this.state !== "TRANSITION") {
      ctx.fillStyle = "#0a0a1a";
      ctx.fillRect(0, 0, GW, GH);
    }

    // Stars
    for (const s of this.stars) {
      ctx.globalAlpha = this.state === "TRANSITION"
        ? s.brightness * this.transitionAlpha
        : s.brightness;
      ctx.fillStyle = "#fff";
      ctx.fillRect(Math.floor(s.x), Math.floor(s.y), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    switch (this.state) {
      case "TRANSITION":
        this.renderTransition(ctx);
        break;
      case "TITLE":
        this.renderTitle(ctx);
        break;
      case "STAGE_INTRO":
        this.renderStageIntro(ctx);
        break;
      case "PLAYING":
      case "PLAYER_DEATH":
        this.renderGame(ctx);
        break;
      case "LEVEL_COMPLETE":
        this.renderGame(ctx);
        this.renderLevelComplete(ctx);
        break;
      case "GAME_OVER":
        this.renderGame(ctx);
        this.renderGameOver(ctx);
        break;
      case "VICTORY":
        this.renderGame(ctx);
        this.renderVictory(ctx);
        break;
      case "SHOP":
        this.renderShop(ctx);
        break;
    }

    // Side-only letterbox bars (drawn on top of game content)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.currentScalePct < 0.999) {
      const gamePixelW = GW * this.scale;
      const barInset = gamePixelW * (1 - this.currentScalePct) / 2;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, this.offX + barInset, this.canvas.height);
      ctx.fillRect(
        this.offX + gamePixelW - barInset, 0,
        this.canvas.width - (this.offX + gamePixelW - barInset), this.canvas.height,
      );
    }
  }

  private renderTitle(ctx: CanvasRenderingContext2D) {
    const t = performance.now() * 0.001;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = '24px "Press Start 2P", monospace';
    ctx.fillStyle = "#f7d51d";
    ctx.fillText("GALAGA", GW / 2, GH * 0.28);

    ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillStyle = "#92cc41";
    ctx.fillText("ASTRO FOX ARCADE", GW / 2, GH * 0.34);

    // Demo enemies
    drawSprite(
      ctx, ZAKO_FRAMES[Math.floor(t * 3) % 2],
      GW * 0.3 + Math.sin(t) * 15, GH * 0.44, "#92cc41", false,
    );
    drawSprite(
      ctx, BEE_FRAMES[Math.floor(t * 3) % 2],
      GW * 0.5, GH * 0.44 + Math.sin(t * 1.3) * 8, "#f7d51d", false,
    );
    drawSprite(
      ctx, BOSS_GALAGA_SPRITE,
      GW * 0.7 + Math.sin(t * 0.8) * 15, GH * 0.44, "#e76e55", false,
    );

    // Point table
    ctx.font = '7px "Press Start 2P", monospace';
    const labels = [
      { name: "ZAKO", pts: "100", color: "#92cc41" },
      { name: "BEE", pts: "150", color: "#f7d51d" },
      { name: "BOSS GALAGA", pts: "400", color: "#e76e55" },
    ];
    labels.forEach((l, i) => {
      const ly = GH * 0.54 + i * 22;
      ctx.fillStyle = l.color;
      ctx.textAlign = "left";
      ctx.fillText(l.name, GW * 0.25, ly);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "right";
      ctx.fillText(l.pts + " PTS", GW * 0.75, ly);
    });

    // Blink
    if (Math.floor(t * 2) % 2 === 0) {
      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.fillText("PRESS SPACE", GW / 2, GH * 0.72);
    }

    ctx.font = '6px "Press Start 2P", monospace';
    ctx.fillStyle = "#555";
    ctx.textAlign = "center";
    ctx.fillText("ARROWS / WASD + SPACE", GW / 2, GH * 0.8);
    ctx.fillText("ESC TO EXIT", GW / 2, GH * 0.85);

    // Cheat code flash
    if (this.cheatFlashTimer > 0) {
      const flash = Math.floor(this.cheatFlashTimer / 6) % 2 === 0;
      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillStyle = flash ? "#f7d51d" : "#ff6600";
      ctx.textAlign = "center";
      ctx.fillText("MASTER MODE UNLOCKED", GW / 2, GH * 0.92);
    }

    // Ship cursor follows mouse
    drawSprite(ctx, this.currentShipSprite, this.mouseX, this.mouseY, this.shipColor, false);
    ctx.fillStyle = "#f7d51d";
    const cfh = 2 + Math.random() * 4;
    ctx.fillRect(this.mouseX - 2, this.mouseY + (this.currentShipSprite.length * PX) / 2, 4, cfh);
  }

  private renderTransition(ctx: CanvasRenderingContext2D) {
    // Ship cursor morph: small dot → full ship
    if (this.cursorMorphT > 0.05) {
      const sprScale = Math.max(1, Math.round(PX * (0.3 + this.cursorMorphT * 0.7)));
      ctx.globalAlpha = Math.min(1, this.cursorMorphT * 1.5);
      drawSprite(ctx, this.currentShipSprite, this.mouseX, this.mouseY, this.shipColor, false, sprScale);
      if (this.cursorMorphT > 0.5) {
        ctx.globalAlpha = (this.cursorMorphT - 0.5) * 2;
        ctx.fillStyle = "#f7d51d";
        const sprH = this.currentShipSprite.length * sprScale;
        const flameH = 2 + Math.random() * 4;
        ctx.fillRect(this.mouseX - 2, this.mouseY + sprH / 2, 4, flameH);
      }
      ctx.globalAlpha = 1;
    }
  }

  private renderStageIntro(ctx: CanvasRenderingContext2D) {
    const cfg = LEVELS[this.currentLevel];
    const alpha =
      this.stateTimer < 30
        ? this.stateTimer / 30
        : this.stateTimer > 120
          ? 1 - (this.stateTimer - 120) / 30
          : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = '16px "Press Start 2P", monospace';
    ctx.fillStyle = "#f7d51d";
    ctx.fillText(`STAGE ${this.currentLevel + 1}`, GW / 2, GH * 0.4);

    ctx.font = '12px "Press Start 2P", monospace';
    ctx.fillStyle = "#92cc41";
    ctx.fillText(cfg.name, GW / 2, GH * 0.48);

    ctx.font = '9px "Press Start 2P", monospace';
    ctx.fillStyle = "#e76e55";
    ctx.fillText(cfg.subtitle, GW / 2, GH * 0.55);

    ctx.globalAlpha = 1;
  }

  private renderGame(ctx: CanvasRenderingContext2D) {
    // Bullets
    for (const b of this.bullets) {
      if (!b.active) continue;
      ctx.fillStyle = b.isPlayer ? this.shipColor : "#e76e55";
      // Trail
      ctx.globalAlpha = 0.3;
      ctx.fillRect(
        b.x - b.w / 2,
        b.y - b.h / 2 + (b.isPlayer ? 4 : -4),
        b.w,
        b.h * 0.6,
      );
      ctx.globalAlpha = 1;
      ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    }

    // Enemies
    for (const e of this.enemies) {
      if (!e.active) continue;
      const flash = false;
      if (e.type === "zako" || e.type === "minion") {
        drawSprite(ctx, ZAKO_FRAMES[e.animFrame], e.x, e.y, "#92cc41", flash);
      } else if (e.type === "bee") {
        drawSprite(ctx, BEE_FRAMES[e.animFrame], e.x, e.y, "#f7d51d", flash);
      } else if (e.type === "bossGalaga") {
        drawSprite(
          ctx, BOSS_GALAGA_SPRITE, e.x, e.y,
          e.hp < e.maxHp ? "#ff8888" : "#e76e55", flash,
        );
        // Show captured ship above boss in formation
        if (e.hasCapturedShip) {
          drawSprite(ctx, this.currentShipSprite, e.x, e.y - FORM_ROW_H, this.shipColor, false);
        }
      }

      // Tractor beam visual
      if (e.tractorBeamActive) {
        const beamTopW = 12;
        const beamBotW = 50;
        const beamBottom = GH;
        ctx.globalAlpha = 0.3 + Math.sin(this.frameCount * 0.15) * 0.15;
        ctx.fillStyle = "#4fc3f7";
        ctx.beginPath();
        ctx.moveTo(e.x - beamTopW / 2, e.y + e.h / 2);
        ctx.lineTo(e.x + beamTopW / 2, e.y + e.h / 2);
        ctx.lineTo(e.x + beamBotW / 2, beamBottom);
        ctx.lineTo(e.x - beamBotW / 2, beamBottom);
        ctx.closePath();
        ctx.fill();
        // Inner bright core
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.moveTo(e.x - beamTopW / 4, e.y + e.h / 2);
        ctx.lineTo(e.x + beamTopW / 4, e.y + e.h / 2);
        ctx.lineTo(e.x + beamBotW / 4, beamBottom);
        ctx.lineTo(e.x - beamBotW / 4, beamBottom);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Boss
    if (this.boss?.active && !this.boss.defeated) {
      const bt = this.boss.bossType;
      const colors = BOSS_COLORS[bt] || BOSS_COLORS[0];
      const bossColor = colors[this.boss.phase - 1] || colors[0];
      if (!this.boss.invisible) {
        drawSprite(
          ctx, BOSS_SPRITES[bt],
          this.boss.x, this.boss.y,
          bossColor,
          this.boss.flashTimer > 0,
          PX,
        );
      } else {
        // Ghostly outline when invisible
        ctx.globalAlpha = 0.15 + Math.sin(this.frameCount * 0.1) * 0.1;
        drawSprite(ctx, BOSS_SPRITES[bt], this.boss.x, this.boss.y, bossColor, false, PX);
        ctx.globalAlpha = 1;
      }
    }

    // Player
    if (!this.player.dead && this.player.visible) {
      if (this.player.dualFighter) {
        // Dual fighter: two ships side by side
        drawSprite(ctx, this.currentShipSprite, this.player.x - 12, this.player.y, this.shipColor, false);
        drawSprite(ctx, this.currentShipSprite, this.player.x + 12, this.player.y, this.shipColor, false);
        ctx.fillStyle = "#f7d51d";
        const flameH = 2 + Math.random() * 4;
        ctx.fillRect(this.player.x - 12 - 2, this.player.y + 5 * PX, 4, flameH);
        ctx.fillRect(this.player.x + 12 - 2, this.player.y + 5 * PX, 4, flameH);
      } else {
        drawSprite(ctx, this.currentShipSprite, this.player.x, this.player.y, this.shipColor, false);
        // Engine flame
        ctx.fillStyle = "#f7d51d";
        const flameH = 2 + Math.random() * 4;
        ctx.fillRect(this.player.x - 2, this.player.y + 5 * PX, 4, flameH);
        ctx.fillStyle = "#e76e55";
        ctx.fillRect(this.player.x - 1, this.player.y + 5 * PX + flameH, 2, flameH * 0.6);
      }
    }

    // Particles
    for (const p of this.particles) {
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // HUD
    this.renderHUD(ctx);
  }

  private renderHUD(ctx: CanvasRenderingContext2D) {
    ctx.textBaseline = "top";

    // Score
    ctx.font = '9px "Press Start 2P", monospace';
    ctx.fillStyle = "#f7d51d";
    ctx.textAlign = "left";
    ctx.fillText(`SCORE ${String(this.score).padStart(8, "0")}`, 10, 10);

    // Combo
    if (this.combo > 1) {
      ctx.fillStyle = "#ff6600";
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.fillText(`x${Math.min(this.combo, 8)} COMBO`, 10, 26);
    }

    // Level
    ctx.textAlign = "center";
    ctx.fillStyle = "#92cc41";
    ctx.font = '7px "Press Start 2P", monospace';
    const isBossLvl = (this.currentLevel + 1) % 10 === 0;
    const lbl = isBossLvl ? BOSS_NAMES[Math.floor(this.currentLevel / 10)] : `STAGE ${this.currentLevel + 1}`;
    ctx.fillText(lbl, GW / 2, 10);

    // Lives
    for (let i = 0; i < this.player.lives; i++) {
      const lx = GW - 18 - i * 22;
      ctx.fillStyle = this.shipColor;
      ctx.fillRect(lx - 3, 10, 6, 3);
      ctx.fillRect(lx - 5, 13, 10, 3);
    }

    // Boss HP bar
    if (this.boss?.active && !this.boss.defeated && !this.boss.entering) {
      const bw = 200, bh = 8;
      const bx = (GW - bw) / 2, by = 26;
      const pct = this.boss.hp / this.boss.maxHp;
      ctx.fillStyle = "#333";
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = pct > 0.66 ? "#92cc41" : pct > 0.33 ? "#f7d51d" : "#e76e55";
      ctx.fillRect(bx, by, bw * pct, bh);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = "#fff";
      ctx.font = '6px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText(BOSS_NAMES[this.boss.bossType] || "BOSS", GW / 2, by + bh + 4);
    }

    // ESC hint
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.font = '6px "Press Start 2P", monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText("ESC", GW - 10, GH - 10);
    ctx.textBaseline = "top";
  }

  private renderLevelComplete(ctx: CanvasRenderingContext2D) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '16px "Press Start 2P", monospace';
    ctx.fillStyle = "#92cc41";
    ctx.fillText("STAGE CLEAR!", GW / 2, GH * 0.4);
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = "#fff";
    ctx.fillText(`SCORE: ${this.score}`, GW / 2, GH * 0.5);
  }

  // ---- Shop Rendering ----

  private drawPixelBorder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    // Top & bottom edges (inset by corner notch)
    ctx.fillRect(x + 2, y, w - 4, 2);
    ctx.fillRect(x + 2, y + h - 2, w - 4, 2);
    // Left & right edges
    ctx.fillRect(x, y + 2, 2, h - 4);
    ctx.fillRect(x + w - 2, y + 2, 2, h - 4);
  }

  private drawPixelLine(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, color: string) {
    ctx.fillStyle = color;
    for (let i = 0; i < width; i += 4) {
      ctx.fillRect(x + i, y, 2, 1);
    }
  }

  private drawChromaticText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, offset = 1) {
    // Red offset (left)
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = "#ff0000";
    ctx.fillText(text, x - offset, y);
    // Blue offset (right)
    ctx.fillStyle = "#0066ff";
    ctx.fillText(text, x + offset, y);
    // Main text
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private renderShop(ctx: CanvasRenderingContext2D) {
    const t = this.stateTimer;

    // Background
    ctx.fillStyle = "#0a0a1a";
    ctx.fillRect(0, 0, GW, GH);

    // Scanline overlay
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    for (let sy = 0; sy < GH; sy += 3) {
      ctx.fillRect(0, sy, GW, 1);
    }

    // Stars (dimmer)
    for (const s of this.stars) {
      ctx.globalAlpha = s.brightness * 0.4;
      ctx.fillStyle = "#fff";
      ctx.fillRect(Math.floor(s.x), Math.floor(s.y), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Side power gauge (left bar)
    const totalUpgrades = UPGRADE_DEFS.reduce((sum, d) => sum + d.maxLevel, 0);
    const currentUpgrades = UPGRADE_DEFS.reduce((sum, d) => sum + (this.saveData.upgradeLevels[d.key] || 0), 0);
    const powerPct = currentUpgrades / totalUpgrades;
    const gaugeX = 4, gaugeY = 80, gaugeW = 8, gaugeH = 400;
    ctx.fillStyle = "#111";
    ctx.fillRect(gaugeX, gaugeY, gaugeW, gaugeH);
    const fillH = gaugeH * powerPct;
    const gaugeColor = powerPct >= 1 ? "#f7d51d" : powerPct > 0.5 ? "#92cc41" : "#4fc3f7";
    ctx.fillStyle = gaugeColor;
    ctx.fillRect(gaugeX, gaugeY + gaugeH - fillH, gaugeW, fillH);
    ctx.fillStyle = "#333";
    for (let i = 1; i < totalUpgrades; i++) {
      const ny = gaugeY + gaugeH - (gaugeH * i / totalUpgrades);
      ctx.fillRect(gaugeX, ny, gaugeW, 1);
    }
    ctx.save();
    ctx.translate(gaugeX + gaugeW / 2, gaugeY + gaugeH + 12);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '5px "Press Start 2P", monospace';
    ctx.fillStyle = "#555";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("POWER", 0, 0);
    ctx.restore();

    // Main content area
    const mx = 24;
    const mw = GW - 48;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Title — "BLACK MARKET REPAIRS" with marquee color cycling
    ctx.font = '14px "Press Start 2P", monospace';
    const titleText = "BLACK MARKET REPAIRS";
    const hue = this.shopMarqueeHue;
    const marqueeColor = `hsl(${hue}, 80%, 60%)`;
    this.drawChromaticText(ctx, titleText, GW / 2, 30, marqueeColor, 1.5);

    // Decorative blinking stars near title
    const starPositions = [[60, 25], [420, 25], [60, 35], [420, 35]];
    for (const [sx, sy] of starPositions) {
      if (Math.floor(t / 8 + sx) % 3 === 0) {
        ctx.fillStyle = marqueeColor;
        ctx.fillRect(sx, sy, 3, 3);
      }
    }

    // Score summary box
    this.drawPixelBorder(ctx, mx, 50, mw, 50, "#555");

    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textAlign = "left";
    ctx.fillStyle = "#aaa";
    ctx.fillText("RUN SCORE", mx + 12, 65);
    ctx.fillStyle = "#f7d51d";
    ctx.textAlign = "right";
    ctx.fillText(String(this.lastRunScore), mx + mw / 2 - 10, 65);

    ctx.textAlign = "left";
    ctx.fillStyle = "#aaa";
    ctx.fillText("CREDITS", mx + mw / 2 + 10, 65);
    ctx.fillStyle = "#92cc41";
    ctx.textAlign = "right";
    ctx.fillText(String(this.saveData.lifetimePoints), mx + mw - 12, 65);

    ctx.textAlign = "left";
    ctx.fillStyle = "#aaa";
    ctx.fillText("HIGH SCORE", mx + 12, 85);
    ctx.fillStyle = "#f7d51d";
    ctx.textAlign = "right";
    ctx.fillText(String(this.saveData.highScore), mx + mw / 2 - 10, 85);

    ctx.textAlign = "left";
    ctx.fillStyle = "#aaa";
    ctx.fillText("RUNS", mx + mw / 2 + 10, 85);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "right";
    ctx.fillText(String(this.saveData.totalRuns), mx + mw - 12, 85);

    // Separator
    this.drawPixelLine(ctx, mx, 108, mw, "#333");

    // Upgrade section header
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "#666";
    ctx.fillText("= SYSTEM UPGRADES =", GW / 2, 122);

    // Upgrade rows — scrollable, show 7 at a time
    const rowStartY = 138;
    const rowH = 42;
    const VISIBLE_UPGRADES = 7;
    const scroll = this.shopUpgradeScroll;
    const maxScroll = Math.max(0, UPGRADE_DEFS.length - VISIBLE_UPGRADES);

    // Scroll indicators
    if (scroll > 0) {
      ctx.fillStyle = "#666";
      ctx.font = '6px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("▲ MORE ▲", GW / 2, rowStartY - 6);
    }

    for (let vi = 0; vi < VISIBLE_UPGRADES; vi++) {
      const i = vi + scroll;
      if (i >= UPGRADE_DEFS.length) break;
      const def = UPGRADE_DEFS[i];
      const ry = rowStartY + vi * rowH;
      const level = this.saveData.upgradeLevels[def.key] || 0;
      const isSelected = this.shopSection === "upgrades" && this.shopCursor === i;
      const isError = isSelected && this.shopErrorTimer > 0;
      const isPurchaseFlash = this.shopPurchaseFlash.includes(i) && this.shopFlashTimer > 0;

      // Row background on select
      if (isSelected) {
        ctx.fillStyle = isError ? "rgba(231,110,85,0.15)" : "rgba(79,195,247,0.08)";
        ctx.fillRect(mx, ry - 2, mw, rowH - 2);
      }

      // Cursor — vibrating thruster icon
      if (isSelected) {
        const cx = mx + 8;
        const cy = ry + 6;
        const vibX = (Math.random() - 0.5) * 2;
        const vibY = (Math.random() - 0.5) * 2;
        ctx.fillStyle = this.shipColor;
        ctx.fillRect(cx + vibX + 1, cy + vibY, 4, 2);
        ctx.fillRect(cx + vibX, cy + vibY + 2, 6, 2);
        ctx.fillStyle = "#f7d51d";
        ctx.fillRect(cx + vibX + 2, cy + vibY + 4, 2, 1 + Math.random() * 2);
      }

      // Upgrade icon
      const icon = def.icon;
      const iconX = mx + 22;
      const iconY = ry + 2;
      ctx.fillStyle = isSelected ? "#fff" : "#aaa";
      for (let ir = 0; ir < icon.length; ir++) {
        for (let ic = 0; ic < icon[ir].length; ic++) {
          if (icon[ir][ic]) {
            ctx.fillRect(iconX + ic * 3, iconY + ir * 3, 2, 2);
          }
        }
      }

      // Name
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.textAlign = "left";
      ctx.fillStyle = isSelected ? "#fff" : "#ccc";
      ctx.fillText(def.name, mx + 42, ry + 8);

      // Description + level pips on same line
      ctx.font = '5px "Press Start 2P", monospace';
      ctx.fillStyle = "#777";
      ctx.fillText(def.desc, mx + 42, ry + 20);

      // Level pips
      const pipX = mx + 42;
      const pipY = ry + 28;
      for (let p = 0; p < def.maxLevel; p++) {
        const filled = p < level;
        const isFlickering = isPurchaseFlash && p === level - 1 && Math.floor(t / 2) % 2 === 0;
        if (filled && !isFlickering) {
          ctx.fillStyle = "#92cc41";
        } else if (isFlickering) {
          ctx.fillStyle = "#fff";
        } else {
          ctx.fillStyle = "#333";
        }
        ctx.fillRect(pipX + p * 12, pipY, 8, 5);
        ctx.strokeStyle = "#555";
        ctx.lineWidth = 0.5;
        ctx.strokeRect(pipX + p * 12, pipY, 8, 5);
      }

      // Cost or OVERCLOCKED
      ctx.font = '6px "Press Start 2P", monospace';
      ctx.textAlign = "right";
      if (level >= def.maxLevel) {
        ctx.fillStyle = "#f7d51d";
        ctx.fillText("OVERCLOCKED", mx + mw - 12, ry + 8);
      } else {
        const cost = def.costs[level];
        const canAfford = this.saveData.lifetimePoints >= cost;
        ctx.fillStyle = canAfford ? "#92cc41" : "#e76e55";
        ctx.fillText(`${cost} CR`, mx + mw - 12, ry + 8);
      }
    }

    // Bottom scroll indicator
    const upgradeBottomY = rowStartY + VISIBLE_UPGRADES * rowH;
    if (scroll < maxScroll) {
      ctx.fillStyle = "#666";
      ctx.font = '6px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillText("▼ MORE ▼", GW / 2, upgradeBottomY - 6);
    }

    // === HULL PAINT section ===
    const colorSepY = rowStartY + VISIBLE_UPGRADES * rowH + 4;
    this.drawPixelLine(ctx, mx, colorSepY, mw, "#333");

    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "#666";
    ctx.fillText("= HULL PAINT =", GW / 2, colorSepY + 12);

    const colorRowY = colorSepY + 24;
    const isColorSection = this.shopSection === "colors";

    if (isColorSection) {
      ctx.fillStyle = "rgba(79,195,247,0.08)";
      ctx.fillRect(mx, colorRowY - 4, mw, 36);
    }

    // Color swatches
    const swatchSize = 16;
    const swatchGap = 14;
    const totalSwatchW = SHIP_COLORS.length * swatchSize + (SHIP_COLORS.length - 1) * swatchGap;
    const swatchStartX = (GW - totalSwatchW) / 2;

    for (let i = 0; i < SHIP_COLORS.length; i++) {
      const sx = swatchStartX + i * (swatchSize + swatchGap);
      const sy = colorRowY;
      const isActive = i === this.shopColorCursor;

      ctx.fillStyle = SHIP_COLORS[i];
      ctx.fillRect(sx, sy, swatchSize, swatchSize);

      if (isActive) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - 2, sy - 2, swatchSize + 4, swatchSize + 4);
        ctx.fillStyle = "#fff";
        ctx.fillRect(sx + swatchSize / 2 - 2, sy - 6, 4, 3);
      }

      ctx.font = '4px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = isActive ? "#fff" : "#555";
      ctx.fillText(SHIP_COLOR_NAMES[i], sx + swatchSize / 2, sy + swatchSize + 8);
    }

    // === HULL SCHEMATICS section ===
    const shapeSepY = colorRowY + 40;
    this.drawPixelLine(ctx, mx, shapeSepY, mw, "#333");

    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "#666";
    ctx.fillText("= HULL SCHEMATICS =", GW / 2, shapeSepY + 12);

    const shapeRowY = shapeSepY + 22;
    const isShapeSection = this.shopSection === "shapes";

    if (isShapeSection) {
      ctx.fillStyle = "rgba(79,195,247,0.08)";
      ctx.fillRect(mx, shapeRowY - 4, mw, 52);
    }

    // Shape name + arrows
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = isShapeSection ? "#fff" : "#aaa";
    const shapeName = SHIP_SHAPE_NAMES[this.shopShapeCursor];
    ctx.fillText(shapeName, GW / 2, shapeRowY + 6);

    // Left/right arrows
    if (isShapeSection) {
      ctx.fillStyle = "#fff";
      ctx.fillText("<", GW / 2 - 60, shapeRowY + 6);
      ctx.fillText(">", GW / 2 + 60, shapeRowY + 6);
    }

    // Shape preview (3x scale)
    const shapePreviewX = GW / 2;
    const shapePreviewY = shapeRowY + 30;

    if (this.shopStaticTimer > 0) {
      const pw = this.currentShipSprite[0].length * 3;
      const ph = this.currentShipSprite.length * 3;
      for (let py = 0; py < ph; py += 2) {
        for (let px = 0; px < pw; px += 2) {
          ctx.fillStyle = Math.random() > 0.5 ? "#fff" : "#000";
          ctx.globalAlpha = 0.6;
          ctx.fillRect(shapePreviewX - pw / 2 + px, shapePreviewY - ph / 2 + py, 2, 2);
        }
      }
      ctx.globalAlpha = 1;
    } else {
      drawSprite(ctx, this.currentShipSprite, shapePreviewX, shapePreviewY, this.shipColor, false, 3);
      ctx.fillStyle = "#f7d51d";
      const flameH = 3 + Math.random() * 6;
      ctx.fillRect(shapePreviewX - 3, shapePreviewY + this.currentShipSprite.length * 1.5, 6, flameH);
      ctx.fillStyle = "#e76e55";
      ctx.fillRect(shapePreviewX - 1, shapePreviewY + this.currentShipSprite.length * 1.5 + flameH, 2, flameH * 0.6);
    }

    // Separator before controls
    const ctrlSepY = shapePreviewY + 24;
    this.drawPixelLine(ctx, mx, ctrlSepY, mw, "#333");

    // Controls
    const ctrlY = ctrlSepY + 14;
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = "center";

    if (Math.floor(t / 20) % 2 === 0) {
      this.drawChromaticText(ctx, "SPACE = LAUNCH", GW / 2, ctrlY, "#92cc41");
    }

    ctx.font = '6px "Press Start 2P", monospace';
    ctx.fillStyle = "#777";
    ctx.fillText("ENTER = BUY   ESC = EXIT", GW / 2, ctrlY + 16);

    // Bottom scrolling ticker
    const tickerY = GH - 14;
    ctx.fillStyle = "#111";
    ctx.fillRect(0, tickerY - 6, GW, 16);
    this.drawPixelLine(ctx, 0, tickerY - 7, GW, "#333");

    const tickerText = "    SYSTEM STATUS: STABLE...  TARGET ACQUIRED...  DEFY THE HIGH SCORE...  CREDITS EARNED: " + this.saveData.lifetimePoints + "...  TOTAL RUNS: " + this.saveData.totalRuns + "...  ";
    ctx.font = '5px "Press Start 2P", monospace';
    ctx.textAlign = "left";
    ctx.fillStyle = "#4a4a4a";
    const charW = 5;
    const tickerTotalW = tickerText.length * charW;
    const offset = this.shopTickerOffset % tickerTotalW;
    ctx.fillText(tickerText + tickerText, -offset, tickerY);

    // Final scanline pass on top (subtle)
    ctx.fillStyle = "rgba(0,0,0,0.06)";
    for (let sy = 0; sy < GH; sy += 2) {
      ctx.fillRect(0, sy, GW, 1);
    }
  }

  private renderGameOver(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 0, GW, GH);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '20px "Press Start 2P", monospace';
    ctx.fillStyle = "#e76e55";
    ctx.fillText("GAME OVER", GW / 2, GH * 0.35);
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = "#fff";
    ctx.fillText(`FINAL SCORE: ${this.score}`, GW / 2, GH * 0.48);
    if (this.stateTimer > 90 && Math.floor(this.stateTimer / 30) % 2 === 0) {
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillStyle = "#92cc41";
      ctx.fillText("PRESS ENTER FOR SHOP", GW / 2, GH * 0.6);
    }
  }

  private renderVictory(ctx: CanvasRenderingContext2D) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '20px "Press Start 2P", monospace';
    ctx.fillStyle = "#f7d51d";
    ctx.fillText("VICTORY!", GW / 2, GH * 0.3);
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = "#92cc41";
    ctx.fillText("COMMAND SHIP DESTROYED", GW / 2, GH * 0.4);
    ctx.font = '12px "Press Start 2P", monospace';
    ctx.fillStyle = "#fff";
    ctx.fillText(`FINAL SCORE: ${this.score}`, GW / 2, GH * 0.52);
    if (this.stateTimer > 180 && Math.floor(this.stateTimer / 30) % 2 === 0) {
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillStyle = "#92cc41";
      ctx.fillText("PRESS ENTER FOR SHOP", GW / 2, GH * 0.65);
    }
  }
}

// ============================================================
// HELPERS
// ============================================================

function formX(col: number): number {
  const start = GW / 2 - (8 * FORM_COL_W) / 2;
  return start + col * FORM_COL_W + FORM_COL_W / 2;
}

function formY(row: number): number {
  return FORM_TOP + row * FORM_ROW_H;
}

// ============================================================
// REACT COMPONENT
// ============================================================

interface GalagaGameProps {
  onExit: () => void;
}

export function GalagaGame({ onExit }: GalagaGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GalagaEngine | null>(null);
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GalagaEngine(canvas, onExit);
    engineRef.current = engine;
    engine.start();

    requestAnimationFrame(() => setOpacity(1));

    return () => {
      engine.destroy();
    };
  }, [onExit]);

  return (
    <div
      className="fixed inset-0 z-[100]"
      style={{
        opacity,
        transition: "opacity 3s ease-in",
      }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ imageRendering: "pixelated", cursor: "none" }}
      />
    </div>
  );
}
