/**
 * Minimal tween engine driven by the render loop.
 *
 * GSAP would work too, but every animation here is "interpolate a number from
 * A to B over T seconds", and driving it from our own loop lets the scene know
 * when something is animating — so it can stop rendering when idle.
 */
export type Easing = (t: number) => number;

export const ease = {
  linear: (t: number) => t,
  inOutCubic: (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  /** Slight overshoot, used for mechanical movements that "settle". */
  outBack: (t: number) => {
    const c1 = 1.4;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
} satisfies Record<string, Easing>;

interface TweenSpec {
  from: number;
  to: number;
  /** Seconds. 0 applies the final value immediately. */
  duration: number;
  ease?: Easing;
  onUpdate: (value: number) => void;
  onComplete?: () => void;
}

interface ActiveTween extends Required<Omit<TweenSpec, "onComplete">> {
  elapsed: number;
  onComplete?: () => void;
}

export class TweenManager {
  private readonly tweens = new Map<string, ActiveTween>();

  /**
   * Start a tween. A tween with the same key is replaced, so rapid clicks
   * retarget smoothly instead of stacking animations.
   */
  start(key: string, spec: TweenSpec): void {
    if (spec.duration <= 0) {
      this.tweens.delete(key);
      spec.onUpdate(spec.to);
      spec.onComplete?.();
      return;
    }
    this.tweens.set(key, { ease: ease.inOutCubic, elapsed: 0, ...spec });
  }

  get active(): boolean {
    return this.tweens.size > 0;
  }

  update(delta: number): void {
    for (const [key, t] of this.tweens) {
      t.elapsed = Math.min(t.elapsed + delta, t.duration);
      const k = t.ease(t.elapsed / t.duration);
      t.onUpdate(t.from + (t.to - t.from) * k);
      if (t.elapsed >= t.duration) {
        this.tweens.delete(key);
        t.onComplete?.();
      }
    }
  }

  clear(): void {
    this.tweens.clear();
  }
}
