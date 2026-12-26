import { useCallback, useEffect, useRef, useState } from "react";
import type { Snapshot, ToWorker } from "../engine/types";

export const SPEEDS = [1, 3, 10, 100, 1_000, 10_000, 100_000, Infinity];

/** Runs a game in a background worker and hands back what to show. Changing `options` starts a new count. */
export function useDealer<Sample>(game: string, options: unknown, focus: number) {
  const [snap, setSnap] = useState<Snapshot<Sample> | null>(null);
  const [speed, setSpeed] = useState(2);
  const [stopAt, setStopAt] = useState<number | null>(null);
  const worker = useRef<Worker>();
  const wasRunning = useRef(false);
  const dealtAt = useRef(0);
  const pace = useRef({ perSecond: SPEEDS[speed], stopAt });
  pace.current = { perSecond: SPEEDS[speed], stopAt };

  const send = useCallback((m: ToWorker) => worker.current?.postMessage(m), []);

  useEffect(() => {
    const w = new Worker(new URL("../engine/worker.ts", import.meta.url), { type: "module" });
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    w.onmessage = ({ data }: MessageEvent<Snapshot<Sample>>) => {
      wasRunning.current = data.running;
      // For anyone who asked for less motion, the numbers keep up but the cards change about once a second.
      const hold = calm.matches && data.running && performance.now() - dealtAt.current < 1000;
      if (!hold) dealtAt.current = performance.now();
      setSnap(old => (hold && old ? { ...data, sample: old.sample } : data));
    };
    worker.current = w;
    return () => w.terminate();
  }, []);

  const settings = JSON.stringify(options);
  const start = useCallback((keepGoing: boolean) => {
    send({ type: "setup", game, options: JSON.parse(settings) });
    send(keepGoing ? { type: "run", ...pace.current } : { type: "deal" });
  }, [send, game, settings]);

  useEffect(() => start(wasRunning.current), [start]);
  useEffect(() => send({ type: "focus", key: focus }), [send, focus, settings]);
  useEffect(() => send({ type: "speed", ...pace.current }), [send, speed, stopAt]);

  const running = snap?.running ?? false;
  return {
    snap, running, speed, setSpeed, stopAt, setStopAt,
    /** Cards change too fast to read a caption under them. */
    blurred: running && SPEEDS[speed] > 3,
    finished: stopAt !== null && (snap?.total ?? 0) >= stopAt,
    deal: () => send({ type: "deal" }),
    toggle: () => send(running ? { type: "stop" } : { type: "run", ...pace.current }),
    reset: () => start(running),
  };
}

export type Dealer = ReturnType<typeof useDealer>;
