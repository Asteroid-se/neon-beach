// Drift puanı: kesintisiz drift çarpanı büyütür, kısa ara zinciri bozmaz,
// sert çarpışma zinciri sıfırlar. Zincir bitince puan sunucuya yollanır.
import { DRIFT } from '../config/race.js';

export function createDrift({ onBank, onBreak } = {}) {
  let chain = null; // { score, elapsed, streak, gap }

  function bank() {
    const c = chain; chain = null;
    if (c && c.score >= DRIFT.minBank) onBank?.(Math.floor(c.score), Math.round(c.elapsed * 1000));
  }

  return {
    get state() {
      if (!chain) return null;
      return { score: Math.floor(chain.score), mult: mult(chain), drifting: chain.gap === 0 };
    },
    update(dt, physics) {
      const speed = Math.hypot(physics.vx, physics.vz);
      if (chain && physics.hit > DRIFT.crashHit) {
        const lost = Math.floor(chain.score);
        chain = null;
        if (lost > 0) onBreak?.(lost);
        return;
      }
      const drifting = physics.drifting && speed > 8;
      if (drifting) {
        if (!chain) chain = { score: 0, elapsed: 0, streak: 0, gap: 0 };
        // kayma açısı: yanal hız / toplam hız
        const [fx, fz] = physics.forward;
        const lat = Math.abs(physics.vx * fz - physics.vz * fx);
        const slip = Math.min(1, (lat / Math.max(1, speed)) * 2);
        chain.gap = 0;
        chain.streak += dt;
        // en fazla 40 × 1.5 × 5 × 2.5 = 750/sn (sunucu bu oranı aşan puanı reddeder)
        chain.score += dt * Math.min(speed, 40) * (0.5 + slip) * mult(chain) * DRIFT.scoreScale;
      } else if (chain) {
        chain.gap += dt;
        chain.streak = 0;
      }
      if (chain) {
        chain.elapsed += dt;
        if (chain.gap > DRIFT.chainGap || chain.elapsed > DRIFT.maxChainSec) bank();
      }
    },
    /** Yarış başlarken / fotoğraf modunda zinciri kasaya koymadan bırak */
    reset() { chain = null; },
    flush: bank,
  };
}

function mult(c) {
  return Math.min(DRIFT.maxMult, 1 + Math.floor(c.streak / DRIFT.comboEvery));
}
