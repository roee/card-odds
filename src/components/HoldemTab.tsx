import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import PlayingCard from '@/components/PlayingCard';
import { Card } from '@/lib/poker';
import { Play, Square, RotateCcw, Shuffle, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  simulateOne,
  simulateOneWithCards,
  holeKeyToLabel,
  holeKeyRankKey,
} from '@/lib/holdemFast';

interface GroupStat {
  count: number;
  wins: number; // sum of win shares
}

const TABLE_W = 680;
const TABLE_H = 340;

// How often to push aggregated stats to React (ms). Kept fast for a lively
// counter / stats table without flooding React.
const STATS_FLUSH_MS = 60;
// How often to swap the sampled draw shown on the table (ms). Runs on its
// own interval, fully independent of the simulation loop, so the cadence
// stays steady regardless of how busy the sim frames are.
const CARD_SAMPLE_MS = 120;

/** Seat positions around an oval; player 0 at bottom center. */
function seatPos(i: number, n: number): { x: number; y: number } {
  const cx = TABLE_W / 2;
  const cy = TABLE_H / 2;
  const rx = TABLE_W / 2 - 30;
  const ry = TABLE_H / 2 - 10;
  const angle = Math.PI / 2 + (i * 2 * Math.PI) / n;
  return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
}

interface DisplayDraw {
  community: Card[];
  players: Card[][];
}

const HoldemTab = () => {
  const [numPlayers, setNumPlayers] = useState(5);
  const [draw, setDraw] = useState<DisplayDraw | null>(null);
  const [totalDraws, setTotalDraws] = useState(0);
  // Stats are keyed by integer holeKey; we keep them in a ref for the hot
  // loop and bump `statsVersion` to trigger React re-renders on flush.
  const statsRef = useRef<Map<number, GroupStat>>(new Map());
  const [statsVersion, setStatsVersion] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(50);
  const [limitMode, setLimitMode] = useState<'infinite' | 'limited'>('infinite');
  const [limitCount, setLimitCount] = useState(1000);
  const [lastWin, setLastWin] = useState<number | null>(null);

  const runningRef = useRef(false);
  const totalRef = useRef(totalDraws);
  const speedRef = useRef(speed);
  const numPlayersRef = useRef(numPlayers);
  const limitModeRef = useRef(limitMode);
  const limitCountRef = useRef(limitCount);
  const limitRemainingRef = useRef(0);

  speedRef.current = speed;
  numPlayersRef.current = numPlayers;
  limitModeRef.current = limitMode;
  limitCountRef.current = limitCount;

  const singleDraw = useCallback(() => {
    const d = simulateOneWithCards(numPlayersRef.current);
    setDraw({ community: d.community, players: d.players });
    setLastWin(d.winShare);
    const s = statsRef.current;
    const cur = s.get(d.p1HoleKey);
    if (cur) { cur.count += 1; cur.wins += d.winShare; }
    else s.set(d.p1HoleKey, { count: 1, wins: d.winShare });
    setTotalDraws(t => {
      const next = t + 1;
      totalRef.current = next;
      return next;
    });
    setStatsVersion(v => v + 1);
  }, []);

  const startContinuous = useCallback(() => {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);

    if (limitModeRef.current === 'limited') {
      limitRemainingRef.current = limitCountRef.current;
    }

    let lastTime = performance.now();
    let lastStatsFlush = lastTime;
    let lastCardSample = lastTime;
    let localTotal = totalRef.current;
    // Hot loop never touches React state; we mutate the stats Map directly.
    const stats = statsRef.current;

    // Carry fractional draws across frames so slow rates still tick correctly.
    let drawAccumulator = 0;
    // Budget per frame (ms) — yields back to the browser before this expires.
    const FRAME_BUDGET_MS = 12;

    const flushUI = (sampleNow: boolean) => {
      if (sampleNow) {
        // Generate one displayable draw — this is purely for the table visual,
        // not counted toward stats (the hot loop already counted real draws).
        const d = simulateOneWithCards(numPlayersRef.current);
        setDraw({ community: d.community, players: d.players });
        setLastWin(d.winShare);
      }
      setTotalDraws(localTotal);
      totalRef.current = localTotal;
      setStatsVersion(v => v + 1);
    };

    const frame = (now: number) => {
      if (!runningRef.current) {
        flushUI(true);
        return;
      }

      const elapsed = (now - lastTime) / 1000;
      lastTime = now;

      drawAccumulator += speedRef.current * elapsed;
      let drawsThisFrame = Math.floor(drawAccumulator);
      if (drawsThisFrame < 1) drawsThisFrame = 1;
      if (limitModeRef.current === 'limited') {
        drawsThisFrame = Math.min(drawsThisFrame, limitRemainingRef.current);
      }

      const n = numPlayersRef.current;
      const startTs = performance.now();
      let done = 0;
      for (let i = 0; i < drawsThisFrame; i++) {
        const r = simulateOne(n);
        const cur = stats.get(r.p1HoleKey);
        if (cur) { cur.count += 1; cur.wins += r.winShare; }
        else stats.set(r.p1HoleKey, { count: 1, wins: r.winShare });
        done++;
        // Yield periodically so we never block past the frame budget.
        if ((i & 255) === 255 && performance.now() - startTs > FRAME_BUDGET_MS) {
          break;
        }
      }
      drawAccumulator -= done;
      localTotal += done;
      if (limitModeRef.current === 'limited') {
        limitRemainingRef.current -= done;
      }

      // Decoupled flushes: stats tick fast for a lively counter; the sampled
      // table draw refreshes slower to avoid visual flicker.
      const sampleCards = now - lastCardSample >= CARD_SAMPLE_MS;
      if (sampleCards) lastCardSample = now;
      if (now - lastStatsFlush >= STATS_FLUSH_MS) {
        lastStatsFlush = now;
        flushUI(sampleCards);
      }

      if (limitModeRef.current === 'limited' && limitRemainingRef.current <= 0) {
        runningRef.current = false;
        setRunning(false);
        flushUI(true);
        return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, []);

  const stopContinuous = useCallback(() => {
    runningRef.current = false;
    setRunning(false);
  }, []);

  const reset = useCallback(() => {
    const wasRunning = runningRef.current;
    stopContinuous();
    setDraw(null);
    statsRef.current = new Map();
    setStatsVersion(v => v + 1);
    setTotalDraws(0);
    setLastWin(null);
    totalRef.current = 0;
    if (wasRunning) requestAnimationFrame(() => startContinuous());
  }, [stopContinuous, startContinuous]);

  useEffect(() => { totalRef.current = totalDraws; }, [totalDraws]);

  // Reset when player count changes
  useEffect(() => {
    const wasRunning = runningRef.current;
    stopContinuous();
    setDraw(null);
    statsRef.current = new Map();
    setStatsVersion(v => v + 1);
    setTotalDraws(0);
    setLastWin(null);
    totalRef.current = 0;
    if (wasRunning) requestAnimationFrame(() => startContinuous());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numPlayers]);

  const sortedRows = useMemo(() => {
    const rows: Array<{ group: string; count: number; wins: number; pct: number; rankKey: number }> = [];
    statsRef.current.forEach((s, key) => {
      rows.push({
        group: holeKeyToLabel(key),
        count: s.count,
        wins: s.wins,
        pct: s.count > 0 ? (s.wins / s.count) * 100 : 0,
        rankKey: holeKeyRankKey(key),
      });
    });
    rows.sort((a, b) => b.pct - a.pct || b.rankKey - a.rankKey);
    return rows;
    // statsVersion is the trigger — Map mutations don't change identity.
  }, [statsVersion]);

  const exportCSV = useCallback(() => {
    const rows = [['Hole Group', 'Count', 'Wins', 'Win %']];
    for (const r of sortedRows) {
      rows.push([r.group, String(r.count), r.wins.toFixed(8), r.pct.toFixed(8) + '%']);
    }
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `holdem-${numPlayers}p-${totalDraws}-draws.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [sortedRows, numPlayers, totalDraws]);

  return (
    <div className="flex flex-col items-center">
      {/* Oval table */}
      <div
        className="relative mb-16"
        style={{ width: TABLE_W, height: TABLE_H, maxWidth: '100%' }}
      >
        {/* Felt */}
        <div
          className="absolute inset-0 rounded-[50%] border-4 border-amber-900/40 shadow-inner"
          style={{
            background: 'radial-gradient(ellipse at center, hsl(140 40% 32%), hsl(140 50% 22%))',
          }}
        />
        {/* Community cards */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex gap-1">
          {[0, 1, 2, 3, 4].map(i => (
            <PlayingCard key={i} card={draw?.community[i]} size="sm" />
          ))}
        </div>
        {/* Seats */}
        {Array.from({ length: numPlayers }).map((_, i) => {
          const { x, y } = seatPos(i, numPlayers);
          const isP1 = i === 0;
          const cards = draw?.players[i];
          return (
            <div
              key={i}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5"
              style={{ left: x, top: y }}
            >
              <div className="flex gap-0.5">
                <PlayingCard card={cards?.[0]} size="sm" />
                <PlayingCard card={cards?.[1]} size="sm" />
              </div>
              <span
                className={`text-[10px] font-display font-semibold px-1.5 py-0.5 rounded ${
                  isP1
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background/80 text-foreground/80'
                }`}
              >
                P{i + 1}{isP1 ? ' (you)' : ''}
              </span>
            </div>
          );
        })}
      </div>

      {/* Last result */}
      {lastWin !== null && draw && (
        <div className="text-xs mb-2">
          Last sampled draw:{' '}
          <span
            className={
              lastWin === 1
                ? 'text-emerald-600 font-semibold'
                : lastWin > 0
                ? 'text-amber-600 font-semibold'
                : 'text-muted-foreground'
            }
          >
            {lastWin === 1
              ? 'P1 wins outright'
              : lastWin > 0
              ? `P1 ties (1/${Math.round(1 / lastWin)})`
              : 'P1 loses'}
          </span>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-3 w-full max-w-xl">
        <div className="flex items-center gap-1 text-xs">
          <span className="text-muted-foreground">Players:</span>
          <select
            value={numPlayers}
            onChange={e => setNumPlayers(parseInt(e.target.value))}
            disabled={running}
            className="h-9 bg-secondary text-secondary-foreground rounded-md px-2 text-xs border border-border"
          >
            {[2, 3, 4, 5, 6, 7, 8].map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>

        <Button onClick={singleDraw} disabled={running} size="sm" className="gap-1.5">
          <Shuffle size={14} /> Draw
        </Button>

        {!running ? (
          <Button onClick={startContinuous} size="sm" variant="secondary" className="gap-1.5">
            <Play size={14} /> Run
          </Button>
        ) : (
          <Button onClick={stopContinuous} size="sm" variant="destructive" className="gap-1.5">
            <Square size={14} /> Stop
          </Button>
        )}

        <div className="flex items-center gap-1.5 text-xs">
          <select
            value={limitMode}
            onChange={e => setLimitMode(e.target.value as any)}
            disabled={running}
            className="bg-secondary text-secondary-foreground rounded px-2 py-1.5 text-xs border border-border"
          >
            <option value="infinite">∞ Infinite</option>
            <option value="limited">Limit</option>
          </select>
          {limitMode === 'limited' && (
            <input
              type="number"
              value={limitCount}
              onChange={e => setLimitCount(Math.max(1, parseInt(e.target.value) || 1))}
              disabled={running}
              className="w-20 bg-secondary text-secondary-foreground rounded px-2 py-1.5 text-xs border border-border"
              min={1}
            />
          )}
        </div>

        <Button onClick={reset} size="sm" variant="ghost" className="gap-1.5">
          <RotateCcw size={14} />
        </Button>
        <Button onClick={exportCSV} size="sm" variant="ghost" className="gap-1.5" disabled={totalDraws === 0}>
          <Download size={14} />
        </Button>
      </div>

      <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground w-full max-w-xs">
        <span>1/s</span>
        <input
          type="range"
          min={1}
          max={50000}
          step={1}
          value={speed}
          onChange={e => setSpeed(Number(e.target.value))}
          className="flex-1 accent-primary"
        />
        <span>50k/s</span>
        <span className="text-primary font-semibold w-16 text-right">
          {speed >= 1000 ? `${(speed / 1000).toFixed(speed >= 10000 ? 0 : 1)}k/s` : `${speed}/s`}
        </span>
      </div>

      <div className="text-xs text-muted-foreground mb-2">
        Total draws: <span className="text-primary font-semibold">{totalDraws.toLocaleString()}</span>
        <span className="ml-3">Unique groups: <span className="text-primary font-semibold">{sortedRows.length}</span></span>
      </div>

      {/* Stats table */}
      <div className="w-full max-w-xl">
        <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-display font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
          <span className="flex-1">Starting hand</span>
          <span className="w-16 text-right">Count</span>
          <span className="w-16 text-right">Wins</span>
          <span className="w-32 text-right">Win %</span>
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {sortedRows.map(r => (
            <div
              key={r.group}
              className="flex items-center gap-1.5 px-2 py-[3px] text-xs border-b border-border/30"
            >
              <span className="font-display flex-1 truncate">{r.group}</span>
              <span className="w-16 text-right tabular-nums text-primary font-semibold">
                {r.count.toLocaleString()}
              </span>
              <span className="w-16 text-right tabular-nums text-muted-foreground">
                {r.wins.toFixed(2)}
              </span>
              <span className="w-32 text-right tabular-nums text-foreground font-semibold">
                {r.pct.toFixed(8)}%
              </span>
            </div>
          ))}
          {sortedRows.length === 0 && (
            <div className="text-center text-xs text-muted-foreground py-6">
              No draws yet — click Draw or Run to start.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HoldemTab;
