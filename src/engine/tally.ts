import type { Caught, Point, Sim, Snapshot } from "./types";

const KEEP_CAUGHT = 12;

/** Runs a game's deals and keeps score. Knows nothing about workers or screens, so tests can use it directly. */
export class Tally {
  total = 0;
  readonly counts: Float64Array;
  readonly sums: Float64Array;
  private readonly history: Point[][];
  private readonly nextAt: Float64Array;
  private caught: Caught[] = [];
  private dealt = false;

  constructor(readonly sim: Sim) {
    this.counts = new Float64Array(sim.keys);
    this.sums = new Float64Array(sim.keys);
    this.history = Array.from({ length: sim.keys }, () => []);
    this.nextAt = new Float64Array(sim.keys).fill(1);
  }

  deal(times: number) {
    const { sim, counts, sums, nextAt } = this;
    const share = sim.mode === "share";
    for (let i = 0; i < times; i++) {
      const key = sim.deal();
      this.total++;
      counts[key]++;
      sums[key] += sim.value;
      if (share) {
        // Every box's share moves on every deal, so they all share one clock.
        if (this.total >= nextAt[0]) this.recordAll();
      } else if (counts[key] >= nextAt[key]) {
        this.history[key].push({ n: counts[key], p: sums[key] / counts[key] });
        nextAt[key] = nextStep(counts[key]);
      }
      if (sim.rare?.has(key)) {
        const { cards } = sim.sample() as { cards: number[] };
        this.caught.push({ deal: this.total, key, cards });
        // Rarest first, then newest, so a royal flush is never pushed out by a straight flush.
        this.caught.sort((a, b) => b.key - a.key || b.deal - a.deal);
        if (this.caught.length > KEEP_CAUGHT) this.caught.pop();
      }
    }
    if (times > 0) this.dealt = true;
  }

  private recordAll() {
    for (let k = 0; k < this.sim.keys; k++) this.history[k].push({ n: this.total, p: this.counts[k] / this.total });
    this.nextAt[0] = nextStep(this.total);
  }

  snapshot(focus: number, running: boolean): Snapshot {
    return {
      total: this.total,
      counts: this.counts.slice(),
      sums: this.sums.slice(),
      sample: this.dealt ? this.sim.sample() : null,
      history: this.history[focus] ?? [],
      caught: this.caught.slice(),
      running,
    };
  }
}

/** Record less often as the count grows: about 60 points for every tenfold increase. */
const nextStep = (n: number) => Math.max(n + 1, Math.ceil(n * 1.04));
