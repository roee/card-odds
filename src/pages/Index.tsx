import { useState, useRef, useCallback, useEffect } from 'react';
import PlayingCard from '@/components/PlayingCard';
import HandInfoModal from '@/components/HandInfoModal';
import { Card, HandType, HAND_LABELS, HAND_INFO, drawFiveCards, evaluateHand } from '@/lib/poker';
import { Info, Play, Square, RotateCcw, Download, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/button';

const RARE_HANDS = new Set<HandType>([
  HandType.FourOfAKind, HandType.StraightFlush, HandType.RoyalFlush,
]);
const MAX_RARE_LOG = 150;

interface RareEntry {
  drawNumber: number;
  type: HandType;
  cards: Card[];
}

const HAND_ORDER = [
  HandType.RoyalFlush, HandType.StraightFlush, HandType.FourOfAKind,
  HandType.FullHouse, HandType.Flush, HandType.Straight,
  HandType.ThreeOfAKind, HandType.TwoPair, HandType.OnePair, HandType.HighCard,
];

const Index = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [counts, setCounts] = useState<Record<HandType, number>>(() => {
    const c: any = {};
    for (const h of HAND_ORDER) c[h] = 0;
    return c;
  });
  const [totalDraws, setTotalDraws] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(100); // draws per second
  const [limitMode, setLimitMode] = useState<'infinite' | 'limited'>('infinite');
  const [limitCount, setLimitCount] = useState(1000);
  const [infoHand, setInfoHand] = useState<HandType | null>(null);
  const [lastHandType, setLastHandType] = useState<HandType | null>(null);
  const [rareHands, setRareHands] = useState<RareEntry[]>([]);
  const [rareFilter, setRareFilter] = useState<Record<HandType, boolean>>({
    [HandType.FourOfAKind]: false,
    [HandType.StraightFlush]: true,
    [HandType.RoyalFlush]: true,
  } as Record<HandType, boolean>);


  const runningRef = useRef(false);
  const countsRef = useRef(counts);
  const totalRef = useRef(totalDraws);
  const speedRef = useRef(speed);
  const limitModeRef = useRef(limitMode);
  const limitCountRef = useRef(limitCount);
  const limitRemainingRef = useRef(0);

  countsRef.current = counts;
  speedRef.current = speed;
  limitModeRef.current = limitMode;
  limitCountRef.current = limitCount;

  const singleDraw = useCallback(() => {
    const hand = drawFiveCards();
    const type = evaluateHand(hand);
    setCards(hand);
    setLastHandType(type);
    setCounts(prev => ({ ...prev, [type]: prev[type] + 1 }));
    setTotalDraws(prev => {
      const next = prev + 1;
      if (RARE_HANDS.has(type)) {
        setRareHands(r => [...r, { drawNumber: next, type, cards: hand }].slice(-MAX_RARE_LOG));
      }
      return next;
    });
  }, []);


  const startContinuous = useCallback(() => {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);

    if (limitModeRef.current === 'limited') {
      limitRemainingRef.current = limitCountRef.current;
    }

    // Accumulate draws and flush to state at ~60fps via rAF
    const localCounts: Record<HandType, number> = { ...countsRef.current };
    let localTotal = totalRef.current;
    let lastTime = performance.now();
    let lastCards: Card[] = [];
    let lastType: HandType = HandType.HighCard;

    const frame = (now: number) => {
      if (!runningRef.current) {
        // Final flush
        setCounts({ ...localCounts });
        setTotalDraws(localTotal);
        setCards(lastCards.length ? lastCards : []);
        setLastHandType(lastType);
        return;
      }

      const elapsed = (now - lastTime) / 1000;
      lastTime = now;

      let drawsThisFrame = Math.round(speedRef.current * elapsed);
      if (drawsThisFrame < 1) drawsThisFrame = 1;

      if (limitModeRef.current === 'limited') {
        drawsThisFrame = Math.min(drawsThisFrame, limitRemainingRef.current);
      }

      // Do at most one visual draw (the last one), batch the rest.
      // We use drawFiveCards+evaluateHand so we can capture cards for rare hands.
      const newRare: RareEntry[] = [];
      const batchCount = drawsThisFrame - 1;
      let runningTotal = localTotal;
      for (let i = 0; i < batchCount; i++) {
        const hand = drawFiveCards();
        const type = evaluateHand(hand);
        localCounts[type] = (localCounts[type] || 0) + 1;
        runningTotal++;
        if (RARE_HANDS.has(type)) {
          newRare.push({ drawNumber: runningTotal, type, cards: hand });
        }
      }

      // Last draw: get actual cards for display
      if (drawsThisFrame > 0) {
        const hand = drawFiveCards();
        const type = evaluateHand(hand);
        localCounts[type] = (localCounts[type] || 0) + 1;
        lastCards = hand;
        lastType = type;
        localTotal += drawsThisFrame;
        if (RARE_HANDS.has(type)) {
          newRare.push({ drawNumber: localTotal, type, cards: hand });
        }

        if (limitModeRef.current === 'limited') {
          limitRemainingRef.current -= drawsThisFrame;
        }
      }

      if (newRare.length > 0) {
        setRareHands(r => [...r, ...newRare].slice(-MAX_RARE_LOG));
      }



      // Flush state
      setCounts({ ...localCounts });
      setTotalDraws(localTotal);
      setCards(lastCards);
      setLastHandType(lastType);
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
    setCards([]);
    setLastHandType(null);
    const c: any = {};
    for (const h of HAND_ORDER) c[h] = 0;
    setCounts(c);
    setTotalDraws(0);
    setRareHands([]);
    totalRef.current = 0;
    if (wasRunning) {
      // Resume on next tick after state flush
      requestAnimationFrame(() => startContinuous());
    }
  }, [stopContinuous, startContinuous]);


  const exportCSV = useCallback(() => {
    const rows = [['Hand', 'Count', 'Percentage']];
    for (const h of HAND_ORDER) {
      const pct = totalDraws > 0 ? ((counts[h] / totalDraws) * 100).toFixed(8) : '0.00000000';
      rows.push([HAND_LABELS[h], String(counts[h]), `${pct}%`]);
    }
    rows.push(['Total', String(totalDraws), '100%']);
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poker-odds-${totalDraws}-draws.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [counts, totalDraws]);

  // Sync totalRef
  useEffect(() => { totalRef.current = totalDraws; }, [totalDraws]);

  const infoData = infoHand !== null ? HAND_INFO.find(h => h.type === infoHand) : null;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center px-3 py-4 sm:py-6">
      {/* Title */}
      <h1 className="font-display text-xl sm:text-2xl font-bold text-primary mb-3 tracking-tight">
        PokerOdds
        <span className="text-muted-foreground text-xs sm:text-sm font-normal ml-2">combinatorics explorer</span>
      </h1>

      {/* Cards */}
      <div className="flex gap-2 mb-3">
        {[0, 1, 2, 3, 4].map(i => (
          <PlayingCard key={i} card={cards[i]} />
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-3 w-full max-w-xl">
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

      {/* Speed slider */}
      <div className="flex items-center gap-2 mb-3 text-xs text-muted-foreground w-full max-w-xs">
        <span>10/s</span>
        <input
          type="range"
          min={10}
          max={10000}
          step={10}
          value={speed}
          onChange={e => setSpeed(Number(e.target.value))}
          className="flex-1 accent-primary"
        />
        <span>10k/s</span>

        <span className="text-primary font-semibold w-12 text-right">{speed}/s</span>
      </div>

      {/* Total counter */}
      <div className="text-xs text-muted-foreground mb-2">
        Total draws: <span className="text-primary font-semibold">{totalDraws.toLocaleString()}</span>
      </div>

      {/* Hand list */}
      <div className="w-full max-w-xl">
        {HAND_ORDER.map(handType => {
          const count = counts[handType];
          const pct = totalDraws > 0 ? (count / totalDraws) * 100 : 0;
          const isActive = lastHandType === handType && totalDraws > 0;
          return (
            <div
              key={handType}
              className={`flex items-center gap-1.5 px-2 py-[3px] rounded text-xs transition-colors ${
                isActive ? 'bg-primary/10 border border-primary/25' : 'border border-transparent'
              }`}
            >
              <span className="font-display font-medium flex-1 truncate">
                {HAND_LABELS[handType]}
              </span>
              <span className="text-primary font-semibold w-14 text-right tabular-nums">
                {count.toLocaleString()}
              </span>
              <span className="text-muted-foreground text-right tabular-nums">
                {pct.toFixed(8)}
              </span>
              <span className="text-muted-foreground">%</span>
              <button
                onClick={() => setInfoHand(handType)}
                className="text-muted-foreground hover:text-primary transition-colors p-0.5"
                aria-label={`Info about ${HAND_LABELS[handType]}`}
              >
                <Info size={12} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Rare hands log */}
      {(() => {
        const filtered = rareHands.filter(e => rareFilter[e.type]);
        const styleFor = (type: HandType) => {
          if (type === HandType.RoyalFlush) return 'border-emerald-300 bg-emerald-300/70';
          if (type === HandType.StraightFlush) return 'border-emerald-400 bg-emerald-400/60';
          return 'border-primary/30 bg-primary/5';
        };
        const textFor = (type: HandType) => {
          if (type === HandType.RoyalFlush || type === HandType.StraightFlush) return 'text-neutral-800';
          return 'text-primary';
        };
        const subTextFor = (type: HandType) => {
          if (type === HandType.RoyalFlush || type === HandType.StraightFlush) return 'text-neutral-700';
          return 'text-muted-foreground';
        };
        return (
          <div className="w-full max-w-xl mt-5">
            <div className="flex items-center justify-between mb-2 px-1 gap-2 flex-wrap">
              <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-primary">
                Rare Hands Log
              </h2>
              <span className="text-[10px] text-muted-foreground">
                last {filtered.length} / {rareHands.length}
              </span>
            </div>
            <div className="flex items-center gap-3 mb-2 px-1 flex-wrap">
              {[HandType.FourOfAKind, HandType.StraightFlush, HandType.RoyalFlush].map(t => {
                const on = rareFilter[t];
                return (
                  <label key={t} className="flex items-center gap-1.5 cursor-pointer select-none">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      onClick={() => setRareFilter(f => ({ ...f, [t]: !f[t] }))}
                      className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors ${
                        on ? 'bg-primary' : 'bg-muted'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-3 w-3 rounded-full bg-background shadow transition-transform ${
                          on ? 'translate-x-3.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                    <span className="text-[10px] text-muted-foreground">{HAND_LABELS[t]}</span>
                  </label>
                );
              })}
            </div>
            {filtered.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {filtered.map((entry, idx) => (
                  <div
                    key={`${entry.drawNumber}-${idx}`}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded border ${styleFor(entry.type)}`}
                  >
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className={`font-display text-xs font-semibold truncate ${textFor(entry.type)}`}>
                        {HAND_LABELS[entry.type]}
                      </span>
                      <span className={`text-[10px] tabular-nums ${subTextFor(entry.type)}`}>
                        Draw #{entry.drawNumber.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {entry.cards.map((c, i) => (
                        <PlayingCard key={i} card={c} size="sm" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}


      {/* Info modal */}
      {infoData && (
        <HandInfoModal info={infoData} onClose={() => setInfoHand(null)} />
      )}
    </div>
  );
};

export default Index;
