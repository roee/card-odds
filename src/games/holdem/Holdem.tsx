import { useMemo, useState } from "react";
import { plural, RANKS } from "../../engine/cards";
import { HAND_NAMES, WITH_HAND } from "../../engine/poker";
import { Controls } from "../../ui/Controls";
import { download, percent, whole } from "../../ui/format";
import { Cards } from "../../ui/PlayingCard";
import { SettleChart } from "../../ui/SettleChart";
import { useDealer } from "../../ui/useDealer";
import longRun from "./long-run.json";
import { cardsFor, MAX_PLAYERS, type HoldemSample } from "./sim";

const WORDS = ["Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Jack", "Queen", "King", "Ace"];
const hands = Array.from({ length: 169 }, (_, key) => {
  const row = (key / 13) | 0, col = key % 13;
  const hi = 12 - Math.min(row, col), lo = 12 - Math.max(row, col);
  const kind = row === col ? "pair" : col > row ? "suited" : "unsuited";
  return {
    key, short: (RANKS[hi] + RANKS[lo]).replaceAll("10", "T"),
    name: kind === "pair" ? `Pair of ${plural(hi)}` : `${WORDS[hi]}-${WORDS[lo].toLowerCase()} ${kind}`,
    held: kind === "pair" ? `a pair of ${plural(hi)}` : `${WORDS[hi]}-${WORDS[lo]} ${kind}`.toLowerCase(),
  };
});

/** With fewer deals than this, a cell stays pale because its number is mostly luck. */
const ENOUGH = 30;

export function Holdem() {
  const [players, setPlayers] = useState(6);
  const [held, setHeld] = useState<number | null>(null);
  const [picked, setPicked] = useState(0);
  const options = useMemo(() => ({ players, held }), [players, held]);
  const dealer = useDealer<HoldemSample>("holdem", options, picked);
  const { snap, blurred } = dealer;
  const total = snap?.total ?? 0;
  // A message about the last table size can still arrive just after switching.
  const sample = snap?.sample?.seats.length === players ? snap.sample : undefined;
  const fair = 1 / players;
  const count = snap?.counts[picked] ?? 0;
  const truth = longRun[picked][players - 2];

  const winRate = (key: number) => (snap!.counts[key] ? snap!.sums[key] / snap!.counts[key] : 0);
  const ranked = () => hands.filter(h => snap?.counts[h.key]).sort((a, b) => winRate(b.key) - winRate(a.key));
  const save = () => download(`holdem-${players}-players-${total}.csv`, [
    ["Starting hand", "Times dealt", "Wins (ties shared)", "Win rate", "Long-run win rate"],
    ...ranked().map(h => [h.name, snap!.counts[h.key], snap!.sums[h.key], winRate(h.key), longRun[h.key][players - 2]]),
  ]);

  return (
    <>
      <section className="table" aria-label="Table">
        <h1 className="sr">Texas hold’em starting hands</h1>
        <div className={`seats${sample && !blurred ? " judged" : ""}`}>
          {Array.from({ length: players - 1 }, (_, i) => {
            const seat = sample?.seats[i + 1];
            return (
              <div key={i} className={seat?.won ? "seat won" : "seat"}>
                <Cards className="tiny" cards={seat?.cards} count={2} />
                <small>{!blurred && seat ? HAND_NAMES[seat.hand] : "\u00a0"}</small>
              </div>
            );
          })}
        </div>
        <Cards className="board" cards={sample?.board} count={5} />
        <div className="you-hold">
          <Cards className="yours" cards={sample?.seats[0].cards} count={2} />
          <div className="call">
            {blurred || !sample
              ? <><strong>{whole(total)}</strong><span>deals played to the end</span></>
              : <>
                <strong>{sample.share === 1 ? "You win" : sample.share > 0 ? "You split it" : "You lose"}</strong>
                <span>You hold {hands[sample.key].held} and finish with {WITH_HAND[sample.seats[0].hand]}.</span>
              </>}
          </div>
        </div>
        <Controls dealer={dealer}>
          <div className="stepper" role="group" aria-label="Players">
            <span>Players</span>
            <button aria-label="One fewer player" disabled={players === 2} onClick={() => setPlayers(players - 1)}>−</button>
            <output>{players}</output>
            <button aria-label="One more player" disabled={players === MAX_PLAYERS} onClick={() => setPlayers(players + 1)}>+</button>
          </div>
        </Controls>
      </section>

      <section className="sheet">
        <div className="intro">
          <h2>Which two cards win more than their share?</h2>
          <p>With {players} players, an average hand wins {percent(fair)} of the time. Every deal is played to the end with nobody folding, and fills in the square for the two cards you held.</p>
        </div>
        <ul className="legend">
          <li><i className="k-worse" />Wins less than its share</li>
          <li><i className="k-better" />Wins more</li>
          <li>Suited hands sit above the diagonal, unsuited below, pairs on it. T is a ten.</li>
        </ul>
        <Grid counts={snap?.counts} sums={snap?.sums} players={players} picked={picked} pick={key => { setPicked(key); if (held !== null) setHeld(key); }} />

        <div className="detail">
          <div className="about">
            <Cards className="medium" cards={cardsFor(picked)} />
            <div>
              <h3>{hands[picked].name}</h3>
              <p>{count
                ? <>You’ve won <b>{percent(winRate(picked))}</b> of {whole(count)} {count === 1 ? "deal" : "deals"} with it. </>
                : "It hasn’t come up yet. "}
                Over the long run it wins {percent(truth)}, against a fair share of {percent(fair)}.</p>
              <button className="plain" onClick={() => setHeld(held === null ? picked : null)}>
                {held === null ? "Deal me only this hand" : "Go back to random hands"}
              </button>
              <small> Starts a new count.</small>
            </div>
          </div>
          <SettleChart history={snap?.history ?? []} truth={truth} truthName="Long run" unit="deals" />
          <p className="note">There’s no neat formula for this one, so the long-run figures come from 1.5 million deals of each hand at each table size. Ties count as a shared win.</p>
        </div>

        <details>
          <summary>Show every hand as a list</summary>
          <div className="scroll">
            <table className="list">
              <thead><tr><th scope="col">Starting hand</th><th scope="col">Dealt</th><th scope="col">You won</th><th scope="col">Long run</th></tr></thead>
              <tbody>{ranked().map(h => (
                <tr key={h.key}><th scope="row">{h.name}</th><td>{whole(snap!.counts[h.key])}</td><td>{percent(winRate(h.key))}</td><td>{percent(longRun[h.key][players - 2])}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </details>
        <button className="plain" onClick={save} disabled={!total}>Download the results as a spreadsheet</button>
      </section>
    </>
  );
}

function Grid({ counts, sums, players, picked, pick }: { counts?: Float64Array; sums?: Float64Array; players: number; picked: number; pick: (key: number) => void }) {
  // The strongest colour is what a pair of aces deserves at this table.
  const strongest = Math.log2(longRun[0][players - 2] * players);
  return (
    <div className="grid169" role="group" aria-label="Starting hands">
      {hands.map(h => {
        const n = counts?.[h.key] ?? 0;
        const p = n ? sums![h.key] / n : 0;
        const lean = n ? Math.max(-1, Math.min(1, Math.log2(Math.max(p, 0.001) * players) / strongest)) * Math.min(1, n / ENOUGH) : 0;
        // Past two thirds the text turns white, so the colour jumps a little to keep it readable.
        const strong = Math.abs(lean) > 0.66;
        const strength = strong ? Math.max(0.88, Math.abs(lean)) : Math.abs(lean);
        return (
          <button key={h.key} className={`cell${n ? "" : " empty"}${strong ? " strong" : ""}`} aria-pressed={picked === h.key}
            aria-label={`${h.name}: ${n ? `won ${percent(p)} of ${whole(n)}` : "not dealt yet"}`}
            style={n ? { background: `color-mix(in oklab, var(${lean < 0 ? "--worse" : "--better"}) ${Math.round(strength * 100)}%, var(--even))` } : undefined}
            onClick={() => pick(h.key)}>
            <b>{h.short}</b>
            <small>{n ? `${Math.round(p * 100)}%` : ""}</small>
          </button>
        );
      })}
    </div>
  );
}
