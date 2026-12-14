import { useMemo, useEffect } from "react";
import { teamPlayers } from "./teams.js";
import { T, num } from "./theme.jsx";

const GOLD = "#d4af37";
const SUITS = ["♠", "♥", "♦", "♣"];
const MONO = T.font;

const css = `
@keyframes wo-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes wo-rise { from { opacity: 0; transform: translateY(18px) } to { opacity: 1; transform: none } }
@keyframes wo-line { from { transform: scaleX(0) } to { transform: scaleX(1) } }
@keyframes wo-glow { 0%,100% { opacity: .55; transform: scale(1) } 50% { opacity: .9; transform: scale(1.08) } }
@keyframes wo-shine { from { background-position: 200% 0 } to { background-position: -200% 0 } }
@keyframes wo-fall {
  0% { transform: translate3d(0,-12vh,0) rotate(0deg); opacity: 0 }
  10% { opacity: var(--o) }
  90% { opacity: var(--o) }
  100% { transform: translate3d(var(--dx),112vh,0) rotate(var(--r)); opacity: 0 }
}
.wo-rise { opacity: 0; animation: wo-rise .9s cubic-bezier(.2,.7,.2,1) forwards }
@media (prefers-reduced-motion: reduce) {
  .wo-suit { display: none }
  .wo-rise, .wo-line { animation: wo-fade .3s forwards !important }
  .wo-name { animation: none !important }
}
`;

export default function WinnerOverlay({ game, totals, winner, onShare, onNewGame, onClose }) {
  const team = game.teams[winner];
  const loser = game.teams[1 - winner];

  const suits = useMemo(() => Array.from({ length: 26 }, (_, i) => ({
    s: SUITS[i % 4],
    left: Math.random() * 100,
    size: 14 + Math.random() * 22,
    dur: 7 + Math.random() * 7,
    delay: Math.random() * 6,
    dx: (Math.random() - 0.5) * 120,
    r: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360),
    o: 0.25 + Math.random() * 0.45,
    color: i % 3 === 0 ? team.color : GOLD,
  })), [team.color]);

  useEffect(() => { try { navigator.vibrate?.([40, 60, 120]); } catch (e) { /* not supported */ } }, []);

  const rise = (d) => ({ animationDelay: `${d}s` });

  return (
    <div role="dialog" aria-label={`${team.name} win`} style={{
      position: "fixed", inset: 0, zIndex: 50, overflow: "hidden",
      background: "rgba(6,6,6,0.9)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: MONO, animation: "wo-fade .5s ease forwards",
      padding: "env(safe-area-inset-top) 1.25rem env(safe-area-inset-bottom)",
    }}>
      <style>{css}</style>

      <div style={{
        position: "absolute", width: "130vmax", height: "130vmax", borderRadius: "50%",
        background: `radial-gradient(circle, ${team.color}33 0%, ${team.color}10 30%, transparent 60%)`,
        animation: "wo-glow 5s ease-in-out infinite", pointerEvents: "none",
      }} />

      {suits.map((p, i) => (
        <span key={i} className="wo-suit" aria-hidden="true" style={{
          position: "absolute", top: 0, left: `${p.left}%`, fontSize: `${p.size}px`, color: p.color,
          "--dx": `${p.dx}px`, "--r": `${p.r}deg`, "--o": p.o, opacity: 0,
          animation: `wo-fall ${p.dur}s linear ${p.delay}s infinite`, pointerEvents: "none",
        }}>{p.s}</span>
      ))}

      <div style={{ position: "relative", textAlign: "center", width: "100%", maxWidth: "420px" }}>
        <div className="wo-rise" style={{ ...rise(0.2), color: GOLD, fontSize: "0.95rem", fontWeight: 800, letterSpacing: "0.45em", paddingLeft: "0.45em" }}>
          WINNER
        </div>
        <div className="wo-line" style={{
          height: "1px", margin: "0.9rem auto 1.1rem", width: "70%",
          background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`,
          transform: "scaleX(0)", animation: "wo-line 1.1s cubic-bezier(.2,.7,.2,1) .35s forwards",
        }} />

        <div className="wo-rise wo-name" style={{
          ...rise(0.5),
          fontSize: "clamp(2.6rem, 13vw, 4.2rem)", fontWeight: 800, lineHeight: 1.05, letterSpacing: "-0.02em",
          wordBreak: "break-word",
          backgroundImage: `linear-gradient(110deg, ${team.color} 0%, ${team.color} 35%, #fff6d8 50%, ${team.color} 65%, ${team.color} 100%)`,
          backgroundSize: "200% 100%", WebkitBackgroundClip: "text", backgroundClip: "text",
          WebkitTextFillColor: "transparent", color: team.color,
          animation: "wo-rise .9s cubic-bezier(.2,.7,.2,1) .5s forwards, wo-shine 4.5s linear 1.4s infinite",
          filter: `drop-shadow(0 0 24px ${team.color}55)`,
        }}>{team.name.toUpperCase()}</div>

        <div className="wo-rise" style={{ ...rise(0.8), marginTop: "0.6rem", color: T.text2, fontSize: "1.05rem" }}>
          {teamPlayers(team)}
        </div>

        <div className="wo-rise" style={{ ...rise(1.05), marginTop: "1.8rem", display: "flex", alignItems: "baseline", justifyContent: "center", gap: "1rem" }}>
          <span style={{ fontSize: "2.8rem", fontWeight: 800, color: team.color, ...num }}>{totals[winner]}</span>
          <span style={{ color: T.text3, fontSize: "1.2rem" }}>—</span>
          <span style={{ fontSize: "1.8rem", fontWeight: 700, color: loser.color, opacity: 0.85, ...num }}>{totals[1 - winner]}</span>
        </div>
        <div className="wo-rise" style={{ ...rise(1.15), color: T.text3, fontSize: "0.9rem", marginTop: "0.4rem" }}>
          {game.rounds.length} rounds · first to {game.target}
        </div>

        <div className="wo-line" style={{
          height: "1px", margin: "1.6rem auto", width: "40%",
          background: `linear-gradient(90deg, transparent, ${GOLD}80, transparent)`,
          transform: "scaleX(0)", animation: "wo-line 1.1s cubic-bezier(.2,.7,.2,1) 1.25s forwards",
        }} />

        <div className="wo-rise" style={{ ...rise(1.4), display: "grid", gap: "0.55rem" }}>
          <button onClick={onShare} style={btnStyle(GOLD, "#0d0d0d")}>Share result</button>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.55rem" }}>
            <button onClick={onNewGame} style={btnStyle("#e8e8e8", "#0d0d0d")}>New game</button>
            <button onClick={onClose} style={btnStyle("transparent", T.text2, `1px solid ${T.border}`)}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const btnStyle = (bg, color, border = "none") => ({
  background: bg, color, border, borderRadius: "10px", padding: "0.9rem", minHeight: "50px",
  fontSize: "1rem", fontWeight: 700, letterSpacing: "0.02em", cursor: "pointer", fontFamily: MONO,
});
