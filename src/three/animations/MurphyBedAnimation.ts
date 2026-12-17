import type { MurphyBed } from "../furniture/MurphyBed";
import { ease, type TweenManager } from "./Tween";

/** Full open ↔ close travel time, in seconds. */
const FULL_DURATION = 2.0;

/**
 * Drives the Murphy bed between its two states.
 *
 * The tween always starts from the bed's *current* progress, so clicking
 * "close" halfway through an opening reverses smoothly from where it is —
 * and the duration is scaled by the remaining distance.
 */
export class MurphyBedAnimation {
  constructor(
    private readonly bed: MurphyBed,
    private readonly tweens: TweenManager,
  ) {}

  setOpen(open: boolean, animate = true): void {
    const from = this.bed.progress;
    const to = open ? 1 : 0;
    this.tweens.start("murphy-bed", {
      from,
      to,
      duration: animate ? FULL_DURATION * Math.abs(to - from) : 0,
      ease: ease.inOutCubic,
      onUpdate: (t) => this.bed.setProgress(t),
    });
  }
}
