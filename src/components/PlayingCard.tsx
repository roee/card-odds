import { Card, isRedSuit } from '@/lib/poker';

interface PlayingCardProps {
  card?: Card;
}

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

  return (
    <div className="w-14 h-20 sm:w-[4.2rem] sm:h-[5.8rem] rounded-lg border border-card bg-card-face flex flex-col justify-between p-1 sm:p-1.5 shadow-md relative overflow-hidden">
      {/* Top-left rank + suit */}
      <div className={`flex flex-col items-start leading-none ${colorClass}`}>
        <span className="text-[11px] sm:text-xs font-bold">{card.rank}</span>
        <span className="text-[10px] sm:text-[11px] -mt-0.5">{card.suit}</span>
      </div>

      {/* Center suit large */}
      <div className={`absolute inset-0 flex items-center justify-center ${colorClass}`}>
        <span className="text-2xl sm:text-3xl opacity-90">{card.suit}</span>
      </div>

      {/* Bottom-right rank + suit (inverted) */}
      <div className={`flex flex-col items-end leading-none rotate-180 ${colorClass}`}>
        <span className="text-[11px] sm:text-xs font-bold">{card.rank}</span>
        <span className="text-[10px] sm:text-[11px] -mt-0.5">{card.suit}</span>
      </div>
    </div>
  );
};

export default PlayingCard;
