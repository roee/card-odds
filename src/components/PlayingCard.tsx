import { Card, isRedSuit } from '@/lib/poker';

interface PlayingCardProps {
  card?: Card;
}

const FACE_SYMBOLS: Record<string, string> = {
  'J': '🃏',
  'Q': '👑',
  'K': '♚',
};

const PlayingCard = ({ card }: PlayingCardProps) => {
  if (!card) {
    return (
      <div className="w-14 h-20 sm:w-[4.2rem] sm:h-[5.8rem] rounded-lg border-2 border-dashed border-card bg-card-empty flex items-center justify-center shadow-inner">
        <span className="text-muted-foreground text-base">?</span>
      </div>
    );
  }

  const red = isRedSuit(card.suit);
  const colorClass = red ? 'text-suit-red' : 'text-suit-black';
  const isFace = card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';

  return (
    <div className="w-14 h-20 sm:w-[4.2rem] sm:h-[5.8rem] rounded-lg border border-card bg-card-face flex flex-col justify-between p-1 sm:p-1.5 shadow-md relative overflow-hidden">
      {/* Top-left corner */}
      <div className={`flex flex-col items-start leading-none ${colorClass} z-10`}>
        <span className="text-[11px] sm:text-xs font-bold">{card.rank}</span>
        <span className="text-[10px] sm:text-[11px] -mt-0.5">{card.suit}</span>
      </div>

      {/* Center */}
      <div className={`absolute inset-0 flex items-center justify-center ${colorClass}`}>
        {isFace ? (
          <div className="flex flex-col items-center">
            <span className="text-xl sm:text-2xl">{FACE_SYMBOLS[card.rank]}</span>
            <span className="text-[9px] sm:text-[10px] opacity-60 font-display font-semibold mt-0.5">
              {card.rank === 'J' ? 'JACK' : card.rank === 'Q' ? 'QUEEN' : 'KING'}
            </span>
          </div>
        ) : (
          <span className="text-2xl sm:text-3xl opacity-90">{card.suit}</span>
        )}
      </div>

      {/* Bottom-right corner (rotated) */}
      <div className={`flex flex-col items-end leading-none rotate-180 ${colorClass} z-10`}>
        <span className="text-[11px] sm:text-xs font-bold">{card.rank}</span>
        <span className="text-[10px] sm:text-[11px] -mt-0.5">{card.suit}</span>
      </div>
    </div>
  );
};

export default PlayingCard;
