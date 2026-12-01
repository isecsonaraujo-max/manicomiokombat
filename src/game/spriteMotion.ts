import { FighterState } from './types';

export interface SpriteMotionTransform {
  scaleX: number;
  scaleY: number;
  tiltRad: number;
  offsetX: number;
  offsetY: number;
}

export function computeSpriteMotion(
  state: FighterState,
  frame: number,
  vx: number,
  vy: number,
  facing: 1 | -1,
  tick: number,
  landingSquash: number,
  wavedashChain: number
): SpriteMotionTransform {
  let scaleX = 1;
  let scaleY = 1;
  let tiltRad = 0;
  let offsetX = 0;
  let offsetY = 0;

  const localVx = vx * facing;

  switch (state) {
    case 'IDLE': {
      const breath = Math.sin(tick * 0.095);
      scaleY = 1 + breath * 0.018;
      scaleX = 1 - breath * 0.01;
      tiltRad = Math.sin(tick * 0.048) * 0.012 + localVx * 0.01;
      offsetY = -breath * 0.8;
      break;
    }

    case 'WALK_FWD': {
      const stride = Math.sin(frame * 0.42);
      const bounce = Math.abs(Math.cos(frame * 0.42));
      scaleY = 1 + stride * 0.024;
      scaleX = 1 - stride * 0.016;
      tiltRad = 0.044 + localVx * 0.012;
      offsetY = -bounce * 6;
      offsetX = stride * 1.4;
      break;
    }

    case 'WALK_BACK': {
      const stride = Math.sin(frame * 0.38);
      const bounce = Math.abs(Math.cos(frame * 0.38));
      scaleY = 1 + stride * 0.02;
      scaleX = 1 - stride * 0.014;
      tiltRad = -0.036 + localVx * 0.011;
      offsetY = -bounce * 4.5;
      offsetX = stride * 1.1;
      break;
    }

    case 'DASH_FWD': {
      const t = Math.min(1, frame / 10);
      const burst = 1 - t * 0.75;
      const boost = wavedashChain > 0 ? 1.03 : 1;
      scaleX = (1 + 0.09 * burst) * boost;
      scaleY = 1 - 0.075 * burst;
      tiltRad = 0.145 * burst;
      offsetY = 3 * burst;
      break;
    }

    case 'DASH_BACK': {
      const t = Math.min(1, frame / 10);
      const burst = 1 - t * 0.75;
      scaleX = 1 + 0.07 * burst;
      scaleY = 1 - 0.06 * burst;
      tiltRad = -0.115 * burst;
      offsetY = 2 * burst;
      break;
    }

    case 'CROUCH':
    case 'BLOCK_CROUCH': {
      const settle = Math.max(0, 1 - frame / 5);
      scaleX = 1 + settle * 0.09;
      scaleY = 1 - settle * 0.11;
      offsetY = settle * 3;
      break;
    }

    case 'BLOCK_STAND': {
      const brace = Math.max(0, 1 - frame / 4);
      scaleX = 1 + brace * 0.04;
      scaleY = 1 - brace * 0.04;
      tiltRad = -0.03;
      break;
    }

    case 'JUMP':
    case 'AIR_PUNCH':
    case 'AIR_KICK': {
      if (vy < -7) {
        // Takeoff stretch
        const s = Math.min(1, (-vy - 7) / 10);
        scaleX = 1 - s * 0.08;
        scaleY = 1 + s * 0.095;
      } else if (vy > 5) {
        // Descent stretch
        const s = Math.min(1, (vy - 5) / 11);
        scaleX = 1 - s * 0.06;
        scaleY = 1 + s * 0.075;
      } else {
        // Apex slight tuck
        scaleX = 1.03;
        scaleY = 0.96;
      }
      tiltRad = Math.max(-0.15, Math.min(0.15, localVx * 0.018));
      break;
    }

    case 'PUNCH': {
      if (frame < 4) {
        const t = frame / 4;
        tiltRad = -0.04 * t;
        offsetX = -3 * t;
      } else if (frame < 10) {
        const snap = Math.max(0, 1 - (frame - 4) / 5);
        scaleX = 1 + snap * 0.05;
        scaleY = 1 - snap * 0.03;
        tiltRad = 0.055 * snap;
        offsetX = 6 * snap;
      } else {
        const rec = Math.max(0, 1 - (frame - 10) / 7);
        offsetX = 3 * rec;
      }
      break;
    }

    case 'KICK': {
      if (frame < 6) {
        const t = frame / 6;
        tiltRad = -0.05 * t;
        offsetX = -2 * t;
      } else if (frame < 13) {
        const snap = Math.max(0, 1 - (frame - 6) / 6);
        scaleX = 1 + snap * 0.055;
        scaleY = 1 - snap * 0.03;
        tiltRad = -0.04 * snap;
        offsetX = 5 * snap;
      }
      break;
    }

    case 'UPPERCUT': {
      if (frame < 6) {
        const coil = Math.min(1, frame / 5);
        scaleX = 1 + coil * 0.08;
        scaleY = 1 - coil * 0.09;
        tiltRad = 0.06 * coil;
      } else if (frame < 14) {
        const rise = Math.max(0, 1 - (frame - 6) / 6);
        scaleX = 1 - rise * 0.07;
        scaleY = 1 + rise * 0.1;
        tiltRad = -0.04 * rise;
        offsetX = 8 * rise;
        offsetY = -10 * rise;
      }
      break;
    }

    case 'SWEEP': {
      if (frame >= 5 && frame < 14) {
        const snap = Math.max(0, 1 - (frame - 5) / 8);
        scaleX = 1 + snap * 0.07;
        scaleY = 1 - snap * 0.06;
        offsetX = 7 * snap;
      }
      break;
    }

    case 'LOW_SLASH': {
      if (frame >= 3 && frame < 12) {
        const thrust = Math.max(0, 1 - (frame - 3) / 8);
        scaleX = 1 + thrust * 0.08;
        scaleY = 1 - thrust * 0.05;
        tiltRad = 0.06 * thrust;
        offsetX = 9 * thrust;
      }
      break;
    }

    case 'CHARGE_SLASH': {
      const surge = Math.max(0, 1 - frame / 14);
      scaleX = 1 + surge * 0.1;
      scaleY = 1 - surge * 0.07;
      tiltRad = 0.13 * surge;
      offsetX = 8 * surge;
      break;
    }

    case 'SPIN_SLASH': {
      const spin = Math.sin(frame * 0.55);
      scaleX = 1 + Math.abs(spin) * 0.07;
      scaleY = 1 - Math.abs(spin) * 0.04;
      tiltRad = spin * 0.08;
      break;
    }

    case 'KAMEHAMEHA': {
      if (frame < 16) {
        // Gathering Ki coil + subtle vibration
        const charge = frame / 16;
        const vib = Math.sin(frame * 1.4) * 1.4 * charge;
        scaleX = 1 + charge * 0.04;
        scaleY = 1 - charge * 0.05;
        offsetX = -3 * charge + vib;
      } else {
        // Blast surge
        const recoil = Math.max(0, 1 - (frame - 16) / 14);
        scaleX = 1 + recoil * 0.07;
        scaleY = 1 - recoil * 0.05;
        tiltRad = 0.06 * recoil;
        offsetX = 6 * recoil;
      }
      break;
    }

    case 'DRAGON_FIST': {
      const surge = Math.max(0, 1 - frame / 15);
      scaleX = 1 + surge * 0.11;
      scaleY = 1 - surge * 0.08;
      tiltRad = 0.14 * surge;
      offsetX = 9 * surge;
      break;
    }

    case 'SPARTAN_RUSH': {
      const surge = Math.max(0, 1 - frame / 14);
      scaleX = 1 + surge * 0.1;
      scaleY = 1 - surge * 0.07;
      tiltRad = 0.13 * surge;
      offsetX = 8 * surge;
      break;
    }

    case 'GROUND_SLAM': {
      if (frame < 7) {
        const rise = Math.min(1, frame / 6);
        scaleX = 1 - rise * 0.06;
        scaleY = 1 + rise * 0.08;
        offsetY = -12 * rise;
      } else {
        const impact = Math.max(0, 1 - (frame - 7) / 10);
        scaleX = 1 + impact * 0.12;
        scaleY = 1 - impact * 0.1;
        offsetY = 4 * impact;
      }
      break;
    }

    case 'SPARTAN_ROAR': {
      const pulse = Math.sin(frame * 1.1) * 0.03;
      const burst = Math.max(0, 1 - frame / 14);
      scaleX = 1 + burst * 0.07 + pulse;
      scaleY = 1 + burst * 0.06 - pulse;
      break;
    }

    case 'SPECIAL': {
      if (frame < 8) {
        const t = frame / 8;
        tiltRad = -0.06 * t;
        offsetX = -4 * t;
      } else if (frame < 16) {
        const snap = Math.max(0, 1 - (frame - 8) / 7);
        scaleX = 1 + snap * 0.06;
        scaleY = 1 - snap * 0.04;
        tiltRad = 0.075 * snap;
        offsetX = 7 * snap;
      }
      break;
    }

    case 'HITSTUN':
    case 'STUN_PULLED': {
      const recoil = Math.max(0, 1 - frame / 12);
      scaleX = 1 - recoil * 0.07;
      scaleY = 1 + recoil * 0.06;
      tiltRad = -0.11 * recoil;
      offsetX = -5 * recoil;
      break;
    }

    case 'DIZZY': {
      const sway = Math.sin(tick * 0.11);
      tiltRad = sway * 0.065;
      offsetX = sway * 3;
      break;
    }

    case 'WAKEUP': {
      const t = Math.min(1, frame / 14);
      scaleY = 0.86 + t * 0.14;
      scaleX = 1.12 - t * 0.12;
      break;
    }

    case 'DODGE_FWD': {
      const burst = Math.max(0, 1 - frame / 12);
      scaleX = 1 + burst * 0.11;
      scaleY = 1 - burst * 0.08;
      tiltRad = 0.16 * burst;
      break;
    }

    case 'DODGE_BACK': {
      const burst = Math.max(0, 1 - frame / 12);
      scaleX = 1 + burst * 0.08;
      scaleY = 1 - burst * 0.06;
      tiltRad = -0.14 * burst;
      break;
    }

    case 'HEAVY_PUNCH':
    case 'COMBO_STRIKE': {
      if (frame < 4) {
        const t = frame / 4;
        tiltRad = -0.05 * t;
        offsetX = -3 * t;
      } else {
        const snap = Math.max(0, 1 - (frame - 4) / 10);
        scaleX = 1 + snap * 0.07;
        scaleY = 1 - snap * 0.04;
        tiltRad = 0.08 * snap;
        offsetX = 8 * snap;
      }
      break;
    }

    case 'HEAVY_KICK':
    case 'RATAO_CHUTE_RELAMPAGO': {
      const surge = Math.max(0, 1 - Math.abs(frame - 8) / 10);
      scaleX = 1 + surge * 0.09;
      scaleY = 1 - surge * 0.05;
      tiltRad = -0.05 * surge;
      offsetX = 9 * surge;
      break;
    }

    case 'LOW_KICK': {
      const snap = Math.max(0, 1 - Math.abs(frame - 5) / 7);
      scaleX = 1 + snap * 0.06;
      scaleY = 1 - snap * 0.05;
      offsetX = 5 * snap;
      break;
    }

    case 'RATAO_KAMEHAMEHA':
    case 'RATAO_BOLA_ENERGIA':
    case 'RATAO_FANTASMA': {
      if (frame < 12) {
        const c = frame / 12;
        scaleX = 1 + c * 0.04;
        scaleY = 1 - c * 0.05;
        offsetX = -3 * c + Math.sin(frame * 1.4) * 1.2 * c;
      } else {
        const rec = Math.max(0, 1 - (frame - 12) / 12);
        scaleX = 1 + rec * 0.07;
        scaleY = 1 - rec * 0.04;
        offsetX = 6 * rec;
      }
      break;
    }

    case 'RATAO_FURACAO': {
      const spin = Math.sin(frame * 0.7);
      scaleX = 1 + Math.abs(spin) * 0.08;
      scaleY = 1 - Math.abs(spin) * 0.04;
      tiltRad = spin * 0.09;
      break;
    }

    case 'RATAO_TELEPORTE': {
      if (frame < 8) {
        const fade = frame / 8;
        scaleX = 1 - fade * 0.25;
        scaleY = 1 + fade * 0.22;
      } else {
        const appear = Math.min(1, (frame - 8) / 8);
        scaleX = 0.8 + appear * 0.2;
        scaleY = 1.15 - appear * 0.15;
      }
      break;
    }

    case 'RATAO_AURA':
    case 'RATAO_CHUVA': {
      const pulse = Math.sin(frame * 0.9) * 0.03;
      scaleX = 1.04 + pulse;
      scaleY = 1.04 - pulse;
      break;
    }

    case 'RATAO_COMBO_SUPREMO': {
      const flurry = Math.sin(frame * 0.95);
      scaleX = 1 + Math.abs(flurry) * 0.09;
      scaleY = 1 - Math.abs(flurry) * 0.05;
      tiltRad = 0.09 + flurry * 0.05;
      offsetX = 8;
      break;
    }

    case 'RATAO_EXPLOSAO': {
      if (frame < 10) {
        const charge = frame / 10;
        scaleX = 1 - charge * 0.05;
        scaleY = 1 + charge * 0.07;
      } else {
        const boom = Math.max(0, 1 - (frame - 10) / 14);
        scaleX = 1 + boom * 0.14;
        scaleY = 1 - boom * 0.08;
      }
      break;
    }

    case 'LUCARIO_AURA_DASH': {
      if (frame < 5) {
        const crouch = frame / 5;
        scaleX = 1 + crouch * 0.06;
        scaleY = 1 - crouch * 0.07;
        tiltRad = 0.06 * crouch;
      } else {
        const surge = Math.max(0, 1 - (frame - 5) / 14);
        scaleX = 1 + surge * 0.11;
        scaleY = 1 - surge * 0.06;
        tiltRad = 0.12 * surge;
        offsetX = 10 * surge;
      }
      break;
    }

    case 'LUCARIO_AURA_PULSE': {
      if (frame < 7) {
        const charge = frame / 7;
        scaleX = 1 - charge * 0.05;
        scaleY = 1 + charge * 0.05;
        offsetX = -3 * charge;
      } else {
        const blast = Math.max(0, 1 - (frame - 7) / 12);
        scaleX = 1 + blast * 0.11;
        scaleY = 1 - blast * 0.05;
        offsetX = 8 * blast;
      }
      break;
    }

    case 'LUCARIO_SUPER': {
      if (frame < 11) {
        const flare = Math.sin(frame * 0.9) * 0.03;
        scaleX = 1 + flare;
        scaleY = 1.04 - flare;
      } else {
        const burst = Math.max(0, 1 - (frame - 11) / 16);
        scaleX = 1 + burst * 0.14;
        scaleY = 1 + burst * 0.08;
        offsetY = -4 * burst;
      }
      break;
    }

    case 'JOTARO_ORA_RUSH': {
      const flurry = Math.sin(frame * 1.15);
      const surge = Math.max(0, 1 - frame / 18);
      scaleX = 1 + surge * 0.07 + Math.abs(flurry) * 0.04;
      scaleY = 1 - surge * 0.04;
      tiltRad = 0.08 * surge + flurry * 0.035;
      offsetX = 7 * surge + flurry * 2;
      break;
    }

    case 'JOTARO_STAR_SLAM': {
      if (frame < 7) {
        const rise = Math.min(1, frame / 6);
        scaleX = 1 - rise * 0.06;
        scaleY = 1 + rise * 0.08;
        offsetY = -12 * rise;
      } else {
        const impact = Math.max(0, 1 - (frame - 7) / 10);
        scaleX = 1 + impact * 0.12;
        scaleY = 1 - impact * 0.09;
        offsetY = 4 * impact;
      }
      break;
    }

    case 'JOTARO_TIME_STOP': {
      if (frame < 9) {
        const charge = frame / 9;
        scaleX = 1 - charge * 0.04;
        scaleY = 1 + charge * 0.05;
      } else {
        const pulse = Math.max(0, 1 - (frame - 9) / 16);
        scaleX = 1 + pulse * 0.11;
        scaleY = 1 + pulse * 0.07;
        offsetY = -3 * pulse;
      }
      break;
    }

    case 'BARBIE_STAR_DASH': {
      if (frame < 5) {
        const crouch = frame / 5;
        scaleX = 1 + crouch * 0.06;
        scaleY = 1 - crouch * 0.06;
        tiltRad = 0.06 * crouch;
      } else {
        const surge = Math.max(0, 1 - (frame - 5) / 14);
        scaleX = 1 + surge * 0.11;
        scaleY = 1 - surge * 0.05;
        tiltRad = 0.11 * surge;
        offsetX = 10 * surge;
      }
      break;
    }

    case 'BARBIE_HEART_PULSE': {
      if (frame < 7) {
        const charge = frame / 7;
        scaleX = 1 - charge * 0.05;
        scaleY = 1 + charge * 0.05;
        offsetX = -3 * charge;
      } else {
        const blast = Math.max(0, 1 - (frame - 7) / 12);
        scaleX = 1 + blast * 0.11;
        scaleY = 1 - blast * 0.05;
        offsetX = 8 * blast;
      }
      break;
    }

    case 'BARBIE_SUPER': {
      if (frame < 11) {
        const flare = Math.sin(frame * 0.9) * 0.03;
        scaleX = 1 + flare;
        scaleY = 1.04 - flare;
      } else {
        const burst = Math.max(0, 1 - (frame - 11) / 16);
        scaleX = 1 + burst * 0.14;
        scaleY = 1 + burst * 0.08;
        offsetY = -4 * burst;
      }
      break;
    }

    case 'ZE_GOTINHA_SHIELD_DASH': {
      if (frame < 5) {
        const crouch = frame / 5;
        scaleX = 1 + crouch * 0.06;
        scaleY = 1 - crouch * 0.06;
        tiltRad = 0.06 * crouch;
      } else {
        const surge = Math.max(0, 1 - (frame - 5) / 14);
        scaleX = 1 + surge * 0.11;
        scaleY = 1 - surge * 0.05;
        tiltRad = 0.11 * surge;
        offsetX = 10 * surge;
      }
      break;
    }

    case 'ZE_GOTINHA_SUS_PULSE': {
      if (frame < 7) {
        const charge = frame / 7;
        scaleX = 1 - charge * 0.05;
        scaleY = 1 + charge * 0.05;
        offsetX = -3 * charge;
      } else {
        const blast = Math.max(0, 1 - (frame - 7) / 12);
        scaleX = 1 + blast * 0.11;
        scaleY = 1 - blast * 0.05;
        offsetX = 8 * blast;
      }
      break;
    }

    case 'ZE_GOTINHA_SUPER': {
      if (frame < 11) {
        const flare = Math.sin(frame * 0.9) * 0.03;
        scaleX = 1 + flare;
        scaleY = 1.04 - flare;
      } else {
        const burst = Math.max(0, 1 - (frame - 11) / 16);
        scaleX = 1 + burst * 0.14;
        scaleY = 1 + burst * 0.08;
        offsetY = -4 * burst;
      }
      break;
    }

    case 'GHOSTFACE_SHADOW_LUNGE': {
      if (frame < 5) {
        const crouch = frame / 5;
        scaleX = 1 + crouch * 0.06;
        scaleY = 1 - crouch * 0.06;
        tiltRad = 0.06 * crouch;
      } else {
        const surge = Math.max(0, 1 - (frame - 5) / 14);
        scaleX = 1 + surge * 0.12;
        scaleY = 1 - surge * 0.05;
        tiltRad = 0.12 * surge;
        offsetX = 11 * surge;
      }
      break;
    }

    case 'GHOSTFACE_CRIMSON_SLASH': {
      if (frame < 7) {
        const coil = frame / 7;
        scaleX = 1 - coil * 0.05;
        scaleY = 1 + coil * 0.05;
        offsetX = -3 * coil;
      } else {
        const slash = Math.max(0, 1 - (frame - 7) / 13);
        scaleX = 1 + slash * 0.12;
        scaleY = 1 - slash * 0.05;
        tiltRad = 0.08 * slash;
        offsetX = 9 * slash;
      }
      break;
    }

    case 'GHOSTFACE_SUPER': {
      if (frame < 10) {
        const coil = Math.sin(frame * 0.95) * 0.03;
        scaleX = 1 + coil;
        scaleY = 1.04 - coil;
      } else {
        const frenzy = Math.max(0, 1 - (frame - 10) / 18);
        scaleX = 1 + frenzy * 0.14;
        scaleY = 1 + frenzy * 0.07;
        tiltRad = 0.09 * frenzy;
        offsetX = 10 * frenzy;
      }
      break;
    }

    case 'ARROGANTE_CROWN_DASH': {
      if (frame < 5) {
        const crouch = frame / 5;
        scaleX = 1 + crouch * 0.06;
        scaleY = 1 - crouch * 0.07;
        tiltRad = 0.06 * crouch;
      } else {
        const surge = Math.max(0, 1 - (frame - 5) / 14);
        scaleX = 1 + surge * 0.12;
        scaleY = 1 - surge * 0.05;
        tiltRad = 0.12 * surge;
        offsetX = 11 * surge;
      }
      break;
    }

    case 'ARROGANTE_SLIDE_SHOT': {
      if (frame < 6) {
        const stride = frame / 6;
        scaleX = 1 + stride * 0.05;
        scaleY = 1 - stride * 0.05;
        tiltRad = 0.07 * stride;
      } else {
        const slide = Math.max(0, 1 - (frame - 6) / 14);
        scaleX = 1 + slide * 0.13;
        scaleY = 1 - slide * 0.08;
        tiltRad = -0.05 * slide;
        offsetX = 10 * slide;
        offsetY = 4 * slide;
      }
      break;
    }

    case 'ARROGANTE_SUPER': {
      if (frame < 10) {
        const flare = Math.sin(frame * 0.95) * 0.03;
        scaleX = 1 + flare;
        scaleY = 1.05 - flare;
      } else {
        const blitz = Math.max(0, 1 - (frame - 10) / 18);
        scaleX = 1 + blitz * 0.14;
        scaleY = 1 + blitz * 0.07;
        tiltRad = 0.09 * blitz;
        offsetX = 10 * blitz;
      }
      break;
    }

    case 'XANDYNHO_KEYTAR_RUSH': {
      if (frame < 5) {
        const crouch = frame / 5;
        scaleX = 1 + crouch * 0.06;
        scaleY = 1 - crouch * 0.06;
        tiltRad = 0.06 * crouch;
      } else {
        const surge = Math.max(0, 1 - (frame - 5) / 14);
        scaleX = 1 + surge * 0.12;
        scaleY = 1 - surge * 0.05;
        tiltRad = 0.11 * surge;
        offsetX = 10 * surge;
      }
      break;
    }

    case 'XANDYNHO_BASS_DROP': {
      if (frame < 7) {
        const lift = Math.min(1, frame / 6);
        scaleX = 1 - lift * 0.05;
        scaleY = 1 + lift * 0.08;
        offsetY = -9 * lift;
      } else {
        const slam = Math.max(0, 1 - (frame - 7) / 12);
        scaleX = 1 + slam * 0.14;
        scaleY = 1 - slam * 0.11;
        offsetY = 5 * slam;
      }
      break;
    }

    case 'XANDYNHO_SUPER': {
      if (frame < 10) {
        const vibe = Math.sin(frame * 1.1) * 0.03;
        scaleX = 1 + vibe;
        scaleY = 1.05 - vibe;
      } else {
        const crescendo = Math.max(0, 1 - (frame - 10) / 18);
        scaleX = 1 + crescendo * 0.13;
        scaleY = 1 + crescendo * 0.08;
        offsetY = -4 * crescendo;
      }
      break;
    }
  }

  // Elastic landing squash on top of grounded states
  if (landingSquash > 0.01 && state !== 'JUMP' && state !== 'AIR_PUNCH' && state !== 'AIR_KICK') {
    scaleY *= 1 - 0.14 * landingSquash;
    scaleX *= 1 + 0.11 * landingSquash;
    offsetY += 3 * landingSquash;
  }

  return { scaleX, scaleY, tiltRad, offsetX, offsetY };
}

