import { createSim } from "../games/sims";
import { Tally } from "./tally";
import type { ToWorker } from "./types";

// Dealing happens here, off the main thread, so the page stays smooth at any speed.

const SCREEN_MS = 50; // send the page a fresh picture 20 times a second
const BATCH_MS = 25; // never deal longer than this without checking for messages

let tally: Tally | null = null;
let focus = 0;
let running = false;
let perSecond = 10;
let stopAt: number | null = null;
let owed = 0;
let last = 0;
let shown = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

const show = () => {
  if (!tally) return;
  shown = performance.now();
  postMessage(tally.snapshot(focus, running));
};

function tick() {
  if (!running || !tally) return;
  const start = performance.now();
  const cap = stopAt === null ? Infinity : stopAt - tally.total;
  const flatOut = perSecond === Infinity;
  if (!flatOut) owed = Math.min(owed + (perSecond * (start - last)) / 1000, perSecond); // no rush to catch up after a sleep
  last = start;

  const due = Math.min(flatOut ? Infinity : Math.floor(owed), cap);
  let done = 0;
  while (done < due && performance.now() - start < BATCH_MS) {
    const n = Math.min(500, due - done);
    tally.deal(n);
    done += n;
  }
  if (!flatOut) owed -= done;

  if (stopAt !== null && tally.total >= stopAt) running = false;
  if (!running || (done > 0 && start - shown >= SCREEN_MS)) show();
  if (running) timer = setTimeout(tick, flatOut ? 0 : Math.min(SCREEN_MS, 1000 / perSecond));
}

onmessage = ({ data }: MessageEvent<ToWorker>) => {
  switch (data.type) {
    case "setup":
      running = false;
      clearTimeout(timer);
      tally = new Tally(createSim(data.game, data.options));
      return show();
    case "deal":
      tally?.deal(1);
      return show();
    case "run":
    case "speed":
      perSecond = data.perSecond;
      stopAt = data.stopAt;
      if (data.type === "speed" || running || !tally) return;
      running = true;
      owed = 1;
      last = performance.now();
      return tick();
    case "stop":
      running = false;
      clearTimeout(timer);
      return show();
    case "focus":
      focus = data.key;
      return show();
  }
};
