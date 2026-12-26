import { useEffect, useState, type MouseEvent } from "react";
import { GAMES } from "./games";
import { SuitMark } from "./ui/PlayingCard";

const gameAt = (path: string) => GAMES.find(g => path.replace(/\/+$/, "") === `/${g.id}`) ?? GAMES[0];

export function App() {
  const [game, setGame] = useState(() => gameAt(location.pathname));

  useEffect(() => {
    const back = () => setGame(gameAt(location.pathname));
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);
  useEffect(() => { document.title = `${game.title} | Card Odds`; }, [game]);

  const open = (e: MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; // let the browser open a new tab
    e.preventDefault();
    history.pushState(null, "", `/${id}`);
    setGame(gameAt(`/${id}`));
  };

  return (
    <>
      <header className="top">
        <a className="brand" href="/" onClick={e => open(e, GAMES[0].id)}>Card Odds</a>
        <nav aria-label="Games">
          {GAMES.map(g => (
            <a key={g.id} href={`/${g.id}`} aria-current={g === game ? "page" : undefined} onClick={e => open(e, g.id)}>
              <SuitMark suit={g.suit} /> {g.name}
            </a>
          ))}
        </nav>
        <ThemeButton />
      </header>
      <main key={game.id}><game.Screen /></main>
      <footer>
        <p>Every hand is dealt at random in your browser. Nothing is sent anywhere.</p>
        <p><a href="https://www.adlerlab.com">Adler Lab</a> <a href="https://github.com/roee/card-odds">Code on GitHub</a></p>
      </footer>
    </>
  );
}

function ThemeButton() {
  const isDark = () => (document.documentElement.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
  const [dark, setDark] = useState(isDark);
  const flip = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch { /* private browsing */ }
    setDark(!dark);
  };
  return (
    <button className="theme" onClick={flip} aria-label={dark ? "Use light mode" : "Use dark mode"}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {dark
          ? <path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-6v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1m0-15.6-2.1 2.1M6.3 17.7l-2.1 2.1" />
          : <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />}
      </svg>
    </button>
  );
}
