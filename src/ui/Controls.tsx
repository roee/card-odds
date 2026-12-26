import type { ReactNode } from "react";
import { whole } from "./format";
import { SPEEDS, type Dealer } from "./useDealer";

const paceName = (perSecond: number) => (perSecond === Infinity ? "Flat out" : `${whole(perSecond)} a second`);

export function Controls({ dealer, children }: { dealer: Pick<Dealer, "running" | "finished" | "deal" | "toggle" | "reset" | "speed" | "setSpeed" | "stopAt" | "setStopAt">; children?: ReactNode }) {
  const { running, finished } = dealer;
  return (
    <div className="controls">
      <div className="buttons">
        <button className="main" onClick={dealer.toggle} disabled={finished && !running}>{running ? "Stop" : "Keep dealing"}</button>
        <button onClick={dealer.deal} disabled={running}>Deal one</button>
        <button onClick={dealer.reset}>Start over</button>
      </div>
      <div className="settings">
        {children}
        <label className="speed">
          <span>Speed <output>{paceName(SPEEDS[dealer.speed])}</output></span>
          <input type="range" min={0} max={SPEEDS.length - 1} value={dealer.speed} aria-valuetext={paceName(SPEEDS[dealer.speed])}
            onChange={e => dealer.setSpeed(Number(e.target.value))} />
        </label>
        <label className="stop-at">
          <span>Stop after</span>
          <input inputMode="numeric" placeholder="never" value={dealer.stopAt === null ? "" : whole(dealer.stopAt)}
            onChange={e => {
              const n = Number(e.target.value.replace(/\D/g, "").slice(0, 12));
              dealer.setStopAt(n > 0 ? n : null);
            }} />
        </label>
      </div>
    </div>
  );
}
