import { useEffect, useRef, useState } from 'react';
import { Card, SUITS, RANKS } from '@/lib/poker';

interface PlayingCardProps {
  card?: Card;
  size?: 'default' | 'sm';
}

const SUIT_CODE: Record<string, string> = {
  '♠': 'S', '♥': 'H', '♦': 'D', '♣': 'C',
};

const RANK_CODE: Record<string, string> = {
  'A': 'A', '2': '2', '3': '3', '4': '4', '5': '5',
  '6': '6', '7': '7', '8': '8', '9': '9', '10': '0',
  'J': 'J', 'Q': 'Q', 'K': 'K',
};

function cardKey(card: Card): string {
  return `${RANK_CODE[card.rank]}${SUIT_CODE[card.suit]}`;
}

function getCardImageUrl(card: Card): string {
  return `https://deckofcardsapi.com/static/img/${cardKey(card)}.png`;
}

// Preload all 52 card images into a cache map
const imageCache = new Map<string, string>();
let preloadPromise: Promise<void> | null = null;

function preloadAllCards(): Promise<void> {
  if (preloadPromise) return preloadPromise;
  preloadPromise = new Promise((resolve) => {
    let loaded = 0;
    const total = SUITS.length * RANKS.length;
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        const card: Card = { rank, suit };
        const key = cardKey(card);
        const url = getCardImageUrl(card);
        const img = new Image();
        img.onload = () => {
          imageCache.set(key, url);
          loaded++;
          if (loaded >= total) resolve();
        };
        img.onerror = () => {
          imageCache.set(key, url); // still cache the URL
          loaded++;
          if (loaded >= total) resolve();
        };
        img.src = url;
      }
    }
  });
  return preloadPromise;
}

// Start preloading immediately on module load
preloadAllCards();

const PlayingCard = ({ card, size = 'default' }: PlayingCardProps) => {
  const sizeClass =
    size === 'sm'
      ? 'w-[2.625rem] h-[3.75rem] rounded-[4px] shadow-sm'
      : 'w-14 h-20 sm:w-[4.2rem] sm:h-[5.8rem] rounded-lg shadow-md';

  if (!card) {
    return (
      <div
        className={`${sizeClass} border-2 border-dashed border-card bg-card-empty flex items-center justify-center shadow-inner`}
      >
        <span className="text-muted-foreground text-base">?</span>
      </div>
    );
  }

  const url = getCardImageUrl(card);

  return (
    <img
      src={url}
      alt={`${card.rank}${card.suit}`}
      className={`${sizeClass} object-cover`}
      draggable={false}
    />
  );
};

export default PlayingCard;
