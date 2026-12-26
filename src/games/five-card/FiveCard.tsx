import { useState } from "react";
import { Hand, HAND_NAMES } from "../../engine/poker";
import { Controls } from "../../ui/Controls";
import { download, oneIn, percent, whole } from "../../ui/format";
import { Cards } from "../../ui/PlayingCard";
import { SettleChart } from "../../ui/SettleChart";
import { useDealer } from "../../ui/useDealer";
import { CHANCE, FACTS, type HandFact } from "./facts";
import type { FiveCardSample } from "./sim";

const DECADES = 7;
/** Where a chance sits on the scale from 1 in 1 to 1 in 10 million. Each step right is ten times likelier. */
const place = (p: number) => `${Math.min(100, Math.max(0, 100 + (Math.log10(p) * 100) / DECADES))}%`;

export function FiveCard() {
  const [open, setOpen] = useState<Hand>(Hand.OnePair);
  const dealer = useDealer<FiveCardSample>("five-card", null, open);
  const { snap, blurred } = dealer;
  const total = snap?.total ?? 0;
  const sample = snap?.sample;

  const save = () => download(`five-card-hands-${total}.csv`, [
    ["Hand", "Times dealt", "Share of hands", "True odds"],
    ...FACTS.map(f => [HAND_NAMES[f.hand], snap!.counts[f.hand], snap!.counts[f.hand] / total, CHANCE[f.hand]]),
  ]);

  return (
    <>
      <section className="table" aria-label="Table">
        <h1 className="sr">Five-card poker hands</h1>
        <Cards className="hero" cards={sample?.cards} count={5} />
        <div className="call">
          {blurred || !sample
            ? <><strong>{whole(total)}</strong><span>hands dealt</span></>
            : <><strong>{HAND_NAMES[sample.hand]}</strong><span>{oneIn(CHANCE[sample.hand])} hands. {total === 1 ? "That’s your first" : `You’ve dealt ${whole(total)}`}.</span></>}
        </div>
        <Controls dealer={dealer} />
      </section>

      <section className="sheet">
        <div className="intro">
          <h2>What turned up, against the true odds</h2>
          <p>Each dot is what you’ve dealt. Each bar is the exact chance, worked out by counting all 2,598,960 possible hands. Keep dealing and the dots settle onto the bars.</p>
        </div>

        <div className="odds">
          <div className="odds-head" aria-hidden="true">
            <span>Hand</span>
            <span className="scale">
              {[6, 5, 4, 3, 2, 1, 0].map(d => <i key={d} style={{ left: place(10 ** -d) }}>{d === 6 ? "1 in a million" : d === 0 ? "Every hand" : d % 2 ? "" : `1 in ${whole(10 ** d)}`}</i>)}
            </span>
            <span>You</span><span>True</span>
          </div>
          {FACTS.map(f => {
            const count = snap?.counts[f.hand] ?? 0;
            const isOpen = open === f.hand;
            return (
              <div key={f.hand} className={`odds-item${isOpen ? " open" : ""}${!blurred && sample?.hand === f.hand ? " just" : ""}`}>
                <button className="odds-row" aria-expanded={isOpen} onClick={() => setOpen(f.hand)}>
                  <span className="name"><span>{HAND_NAMES[f.hand]}</span><small>{whole(count)} dealt</small></span>
                  <span className="track">
                    {count > 0 && <i className="seen" style={{ left: place(count / total) }} />}
                    <i className="exact" style={{ left: place(CHANCE[f.hand]) }} />
                  </span>
                  <span className="you">{count > 0 ? percent(count / total) : "None yet"}</span>
                  <span className="true">{percent(CHANCE[f.hand])}</span>
                </button>
                {isOpen && <Detail fact={f} history={snap?.history ?? []} />}
              </div>
            );
          })}
        </div>
        <button className="plain" onClick={save} disabled={!total}>Download the counts as a spreadsheet</button>
      </section>

      <section className="sheet caught">
        <h2>Your rarest hands</h2>
        {snap?.caught.length ? (
          <ol>
            {snap.caught.map(c => (
              <li key={c.deal}>
                <Cards className="small" cards={c.cards} />
                <span>{HAND_NAMES[c.key]}<small>Hand {whole(c.deal)}</small></span>
              </li>
            ))}
          </ol>
        ) : <p>Straight flushes and royal flushes are kept here. Expect one in about {whole(1 / (CHANCE[8] + CHANCE[9]))} hands, so turn up the speed.</p>}
      </section>
    </>
  );
}

function Detail({ fact, history }: { fact: HandFact; history: { n: number; p: number }[] }) {
  return (
    <div className="detail">
      <div className="about">
        <Cards className="small" cards={fact.example} />
        <p>{fact.what} {fact.word}</p>
      </div>
      <h3>How the line settles</h3>
      <SettleChart history={history} truth={CHANCE[fact.hand]} truthName="True odds" unit="hands" />
      <h3>Where {oneIn(CHANCE[fact.hand])} comes from</h3>
      <table className="sum">
        <tbody>
          {fact.count.map(([why, step]) => <tr key={why}><th scope="row">{why}</th><td>{step}</td></tr>)}
          <tr className="total"><th scope="row">Ways to make this hand</th><td>{whole(fact.ways)}</td></tr>
          <tr><th scope="row">Out of every possible five-card hand</th><td>2,598,960</td></tr>
        </tbody>
      </table>
    </div>
  );
}
