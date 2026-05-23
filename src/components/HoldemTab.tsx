import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import PlayingCard from '@/components/PlayingCard';
import { Card } from '@/lib/poker';
import { Play, Square, RotateCcw, Shuffle, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  dealHoldem, evaluateDraw, holeGroupRankKey, HoldemDraw,
} from '@/lib/holdem';

interface GroupStat {
  count: number;
  wins: number; // sum of win shares
}

const TABLE_W = 680;
const TABLE_H = 340;

/** Seat positions around an oval; player 0 at bottom center. */
function seatPos(i: number, n: number): { x: number; y: number } {
  const cx = TABLE_W / 2;
  const cy = TABLE_H / 2;
  const rx = TABLE_W / 2 - 30;
  const ry = TABLE_H / 2 - 10;
  // start at 90deg (bottom), go counter-clockwise
  const angle = Math.PI / 2 + (i * 2 * Math.PI) / n;
  return { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
}

const HoldemTab = () => {
  const [numPlayers, setNumPlayers] = useState(5);
  const [draw, setDraw] = useState<HoldemDraw | null>(null);
  const [totalDraws, setTotalDraws] = useState(0);
  const [stats, setStats] = useState<Record<string, GroupStat>>({});
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(50);
  const [limitMode, setLimitMode] = useState<'infinite' | 'limited'>('infinite');
  const [limitCount, setLimitCount] = useState(1000);
  const [lastWin, setLastWin] = useState<number | null>(null);

  const runningRef = useRef(false);
  const statsRef = useRef(stats);
  const totalRef = useRef(totalDraws);
  const speedRef = useRef(speed);
  const numPlayersRef = useRef(numPlayers);
  const limitModeRef = useRef(limitMode);
  const limitCountRef = useRef(limitCount);
  const limitRemainingRef = useRef(0);

  statsRef.current = stats;
  speedRef.current = speed;
  numPlayersRef.current = numPlayers;
  limitModeRef.current = limitMode;
  limitCountRef.current = limitCount;

  const singleDraw = useCallback(() => {
    const d = dealHoldem(numPlayersRef.current);
    const { group, winShare } = evaluateDraw(d);
    setDraw(d);
    setLastWin(winShare);
    setStats(prev => {
      const next = { ...prev };
      const cur = next[group] || { count: 0, wins: 0 };
      next[group] = { count: cur.count + 1, wins: cur.wins + winShare };
      return next;
    });
    setTotalDraws(t => t + 1);
  }, []);

  const startContinuous = useCallback(() => {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);

    if (limitModeRef.current === 'limited') {
      limitRemainingRef.current = limitCountRef.current;
    }

    const local: Record<string, GroupStat> = { ...statsRef.current };
    // shallow copy entries
    for (const k of Object.keys(local)) local[k] = { ...local[k] };
    let localTotal = totalRef.current;
    let lastTime = performance.now();
    let lastDraw: HoldemDraw | null = null;
    let lastWS = 0;

    // Carry fractional draws across frames so slow rates still tick correctly
    let drawAccumulator = 0;
    // Budget per frame (ms) so we never block the main thread too long
    const FRAME_BUDGET_MS = 10;

    const frame = (now: number) => {
      if (!runningRef.current) {
        setStats({ ...local });
        setTotalDraws(localTotal);
        if (lastDraw) setDraw(lastDraw);
        setLastWin(lastWS);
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
        const d = dealHoldem(n);
        const { group, winShare } = evaluateDraw(d);
        const cur = local[group];
        if (cur) {
          cur.count += 1;
          cur.wins += winShare;
        } else {
          local[group] = { count: 1, wins: winShare };
        }
        lastDraw = d;
        lastWS = winShare;
        done++;
        // Yield if we've blown the frame budget — avoids freezing the UI
        if ((i & 31) === 31 && performance.now() - startTs > FRAME_BUDGET_MS) {
          break;
        }
      }
      drawAccumulator -= done;
      localTotal += done;
      if (limitModeRef.current === 'limited') {
        limitRemainingRef.current -= done;
      }

      // shallow re-copy of changed entries for React
      setStats({ ...local });
      setTotalDraws(localTotal);
      if (lastDraw) setDraw(lastDraw);
      setLastWin(lastWS);
      totalRef.current = localTotal;

      if (limitModeRef.current === 'limited' && limitRemainingRef.current <= 0) {
        runningRef.current = false;
        setRunning(false);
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
    setStats({});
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
    setStats({});
    setTotalDraws(0);
    setLastWin(null);
    totalRef.current = 0;
    if (wasRunning) requestAnimationFrame(() => startContinuous());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numPlayers]);

  const sortedRows = useMemo(() => {
    return Object.entries(stats)
      .map(([group, s]) => ({
        group,
        count: s.count,
        wins: s.wins,
        pct: s.count > 0 ? (s.wins / s.count) * 100 : 0,
        rankKey: holeGroupRankKey(group),
      }))
      .sort((a, b) => b.pct - a.pct || b.rankKey - a.rankKey);
  }, [stats]);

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
          Last draw:{' '}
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
          max={10000}
          step={1}
          value={speed}
          onChange={e => setSpeed(Number(e.target.value))}
          className="flex-1 accent-primary"
        />
        <span>10k/s</span>
        <span className="text-primary font-semibold w-14 text-right">{speed}/s</span>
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
