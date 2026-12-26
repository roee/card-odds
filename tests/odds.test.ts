import { describe, expect, it } from "vitest";
import { Hand, handOf, score } from "../src/engine/poker";
import { Tally } from "../src/engine/tally";
import { ALL_HANDS, FACTS } from "../src/games/five-card/facts";
import { fiveCardSim } from "../src/games/five-card/sim";
import { cardsFor, holdemSim, startingHand } from "../src/games/holdem/sim";
import longRun from "../src/games/holdem/long-run.json";

/** "As Kh" to card numbers. */
const cards = (text: string) =>
  text.split(" ").map(c => "23456789TJQKA".indexOf(c[0]) + 13 * "shdc".indexOf(c[1]));
const s = (text: string) => score(cards(text), text.split(" ").length);

/** A repeatable random number generator, so a test can't fail by bad luck. */
const seeded = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe("scoring", () => {
  it("counts every one of the 2,598,960 five-card hands correctly", () => {
    const found = new Array(10).fill(0);
    const hand = new Uint8Array(5);
    for (let a = 0; a < 48; a++) for (let b = a + 1; b < 49; b++) for (let c = b + 1; c < 50; c++)
      for (let d = c + 1; d < 51; d++) for (let e = d + 1; e < 52; e++) {
        hand[0] = a; hand[1] = b; hand[2] = c; hand[3] = d; hand[4] = e;
        found[handOf(score(hand, 5))]++;
      }
    for (const f of FACTS) expect(found[f.hand]).toBe(f.ways);
    expect(FACTS.reduce((n, f) => n + f.ways, 0)).toBe(ALL_HANDS);
  }, 60_000);

  it("finds the best five of seven", () => {
    expect(handOf(s("As Ks Qs Js Ts 2h 3d"))).toBe(Hand.RoyalFlush);
    expect(handOf(s("5s 4s 3s 2s As Kh Kd"))).toBe(Hand.StraightFlush);
    expect(handOf(s("9s 9h 9d 9c Ks Kh Kd"))).toBe(Hand.FourOfAKind);
    expect(handOf(s("9s 9h 9d 5c 5s 5h Kd"))).toBe(Hand.FullHouse);
    expect(handOf(s("Qs Kh As 2d 3c 9h 7d"))).toBe(Hand.HighCard);
  });

  it("breaks ties the way poker does", () => {
    expect(s("Ah 2s 3d 4c 5h")).toBeLessThan(s("2s 3d 4c 5h 6s"));
    expect(s("Ks Kh 9d 9c 5s 5h Ad")).toBe(s("Ks Kh 9d 9c Ad 2s 3h"));
    expect(s("As Kh Qd 9c 7s 3h 2d")).toBe(s("Ah Ks Qc 9d 7h 5s 4c"));
    expect(s("9s 9h 9d Kc Ks 2h 3d")).toBeGreaterThan(s("8s 8h 8d Ac As 2h 3d"));
  });

  it("agrees with each explanation's arithmetic", () => {
    for (const f of FACTS) {
      const total = f.count.reduce((n, [, step]) => {
        const value = Number(step.replace(/[^\d]/g, ""));
        return step.startsWith("×") ? n * value : step.startsWith("−") ? n - value : value;
      }, 0);
      expect(total).toBe(f.ways);
      expect(handOf(score(f.example, 5))).toBe(f.hand);
    }
  });
});

describe("dealing", () => {
  it("settles on the true five-card odds", () => {
    const t = new Tally(fiveCardSim(seeded(1)));
    t.deal(400_000);
    for (const f of FACTS) {
      const p = f.ways / ALL_HANDS;
      expect(Math.abs(t.counts[f.hand] / t.total - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / t.total) + 5 / t.total);
    }
  });

  it("knows all 169 starting hands", () => {
    for (let k = 0; k < 169; k++) expect(startingHand(...cardsFor(k))).toBe(k);
  });

  it.each([[0, 2], [0, 6], [0, 12], [1, 2], [13, 9], [168, 2], [12 * 13 + 7, 10]])(
    "matches the long-run win rate for hand %i with %i players", (held, players) => {
      const t = new Tally(holdemSim({ players, held }, seeded(held * 100 + players)));
      t.deal(60_000);
      expect(t.counts[held]).toBe(60_000);
      expect(Math.abs(t.sums[held] / 60_000 - longRun[held][players - 2])).toBeLessThan(0.009);
    }, 30_000);

  it("shares out exactly one win per deal, at every table size", () => {
    for (let players = 2; players <= 12; players++) {
      const sim = holdemSim({ players, held: null }, seeded(players));
      for (let i = 0; i < 3000; i++) {
        sim.deal();
        const { seats, share } = sim.sample();
        const winners = seats.filter(x => x.won).length;
        expect(winners).toBeGreaterThan(0);
        expect(share).toBe(seats[0].won ? 1 / winners : 0);
      }
    }
  });
});
