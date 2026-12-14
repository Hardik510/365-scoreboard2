import { useState, useEffect } from "react";
import {
  PALETTE, TARGET, defaultTeams, seats, dealerFor, firstDealerSoThatNextIs,
  normalizeGame, totalsOf, winnerOf, inkOn, teamPlayers,
} from "./teams.js";
import { shareResult } from "./share.js";
import WinnerOverlay from "./WinnerOverlay.jsx";

const STORAGE_KEY = "scoreboard365:v1";
const MONO = "'Courier New', monospace";
const GOLD = "#d4af37";

const freshGame = (num, from) => normalizeGame({
  id: Date.now(), label: `Game ${num}`, rounds: [],
  teams: from ? from.teams : defaultTeams(),
  target: from ? from.target : TARGET,
  // The deal carries on around the table from where the last game stopped.
  firstDealer: from ? dealerFor(from, from.rounds.length + 1) : 0,
});

function loadSaved() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && Array.isArray(data.games) && data.games.length > 0) {
      const games = data.games.map(normalizeGame);
      const active = Math.min(Math.max(0, data.activeGame | 0), games.length - 1);
      return { games, activeGame: active };
    }
  } catch (e) { /* ignore corrupt or unavailable storage */ }
  return { games: [freshGame(1)], activeGame: 0 };
}

const btn = (onClick, label, bg, color, extra = {}) => (
  <button onClick={onClick} style={{
    background: bg, color, border: "none", borderRadius: "7px",
    padding: "0.5rem 0.9rem", fontSize: "0.65rem", fontWeight: "900",
    letterSpacing: "0.15em", cursor: "pointer", fontFamily: MONO,
    ...extra
  }}>{label}</button>
);

const label = (text, color = "#555", extra = {}) => (
  <div style={{ fontSize: "0.55rem", letterSpacing: "0.2em", color, marginBottom: "0.3rem", ...extra }}>{text}</div>
);

const card = { background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: "12px", width: "100%", maxWidth: "480px" };

export default function Scoreboard() {
  const [saved] = useState(loadSaved);
  const [games, setGames] = useState(saved.games);
  const [activeGame, setActiveGame] = useState(saved.activeGame);
  const [inputs, setInputs] = useState(["", ""]);
  const [editingRound, setEditingRound] = useState(null); // { index, red, black }
  const [flash, setFlash] = useState(null);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [showWinner, setShowWinner] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ games, activeGame })); } catch (e) { /* ignore */ }
  }, [games, activeGame]);

  const game = games[activeGame];
  const { teams } = game;
  const { history, totals } = totalsOf(game.rounds);
  const winner = winnerOf(totals, game.target);
  const leader = totals[0] > totals[1] ? 0 : totals[1] > totals[0] ? 1 : null;
  const table = seats(teams);
  const nextDealer = dealerFor(game, game.rounds.length + 1);

  const patchGame = (patch) =>
    setGames(prev => prev.map((g, i) => i === activeGame ? { ...g, ...patch } : g));
  const patchTeam = (t, patch) =>
    patchGame({ teams: teams.map((tm, i) => i === t ? { ...tm, ...patch } : tm) });

  const notify = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2200); };

  // Show the celebration when a change creates a winner that wasn't there before.
  const setRounds = (newRounds) => {
    const before = winnerOf(totals, game.target);
    const after = winnerOf(totalsOf(newRounds).totals, game.target);
    patchGame({ rounds: newRounds });
    if (after !== null && after !== before) setShowWinner(true);
  };

  const addRound = () => {
    const r = parseInt(inputs[0]);
    const b = parseInt(inputs[1]);
    if (isNaN(r) || isNaN(b)) return;
    const newRounds = [...game.rounds, { round: game.rounds.length + 1, red: r, black: b }];
    setRounds(newRounds);
    setInputs(["", ""]);
    setFlash(newRounds.length);
    setTimeout(() => setFlash(null), 800);
  };

  const undoLast = () => {
    if (!game.rounds.length) return;
    setRounds(game.rounds.slice(0, -1));
    setEditingRound(null);
  };

  const saveEdit = () => {
    if (!editingRound) return;
    const r = parseInt(editingRound.red);
    const b = parseInt(editingRound.black);
    if (isNaN(r) || isNaN(b)) return;
    setRounds(game.rounds.map((row, i) => i === editingRound.index ? { ...row, red: r, black: b } : row));
    setEditingRound(null);
  };

  const deleteRound = (index) => {
    setRounds(game.rounds.filter((_, i) => i !== index).map((r, i) => ({ ...r, round: i + 1 })));
    if (editingRound?.index === index) setEditingRound(null);
  };

  const resetUi = () => {
    setEditingRound(null); setInputs(["", ""]);
    setConfirmNewGame(false); setConfirmDelete(false); setShowWinner(false);
  };

  const startNewGame = () => {
    const nextNum = games.reduce((m, g) => Math.max(m, parseInt(g.label.replace(/\D/g, "")) || 0), 0) + 1;
    setGames(prev => [...prev, freshGame(nextNum, game)]);
    setActiveGame(games.length);
    resetUi();
  };

  const deleteGame = () => {
    const remaining = games.filter((_, i) => i !== activeGame);
    if (remaining.length === 0) {
      setGames([freshGame(1, game)]);
      setActiveGame(0);
    } else {
      setGames(remaining);
      setActiveGame(Math.max(0, activeGame - 1));
    }
    resetUi(); setShowSetup(false);
  };

  const share = async () => {
    const res = await shareResult(game, history, totals, winner);
    if (res === "copied") notify("Image saved · text copied");
    else if (res === "downloaded") notify("Image saved");
  };

  const inputStyle = (color) => ({
    width: "100%", background: "#0d0d0d", border: `1px solid ${color}40`,
    borderRadius: "7px", padding: "0.5rem", color,
    fontSize: "1rem", fontFamily: MONO, fontWeight: "700",
    outline: "none", textAlign: "center",
  });

  const textInput = {
    width: "100%", background: "#0d0d0d", border: "1px solid #2a2a2a", borderRadius: "7px",
    padding: "0.5rem 0.6rem", color: "#e8e8e8", fontSize: "16px", fontFamily: MONO, outline: "none",
  };

  // Seat chip for the table diagram
  const seatChip = (s) => {
    const p = table[s];
    const t = teams[p.team];
    const isDealer = s === nextDealer;
    return (
      <button key={s} onClick={() => patchGame({ firstDealer: firstDealerSoThatNextIs(s, game.rounds.length) })}
        aria-label={`Make ${p.name} the dealer`}
        style={{
          background: isDealer ? `${t.color}22` : "#0d0d0d", border: `1px solid ${isDealer ? t.color : "#2a2a2a"}`,
          borderRadius: "8px", padding: "0.4rem 0.5rem", color: t.color, fontFamily: MONO, fontSize: "0.7rem",
          fontWeight: 700, cursor: "pointer", minWidth: "6.5rem", maxWidth: "8.5rem", position: "relative",
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>
        {isDealer && <span style={{
          display: "inline-block", background: GOLD, color: "#0d0d0d", borderRadius: "4px",
          fontSize: "0.55rem", padding: "1px 4px", marginRight: "0.35rem", fontWeight: 900,
        }}>D</span>}
        {p.name}
      </button>
    );
  };

  return (
    <div style={{
      minHeight: "100vh", background: "#0d0d0d", fontFamily: MONO,
      color: "#e8e8e8", padding: "calc(2rem + env(safe-area-inset-top)) 1rem calc(2rem + env(safe-area-inset-bottom))",
      display: "flex", flexDirection: "column", alignItems: "center",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
        <div style={{ fontSize: "0.65rem", letterSpacing: "0.4em", color: "#555", marginBottom: "0.3rem" }}>CARD GAME · FIRST TO {game.target}</div>
        <h1 style={{
          fontSize: "clamp(2rem, 6vw, 3rem)", fontWeight: "900", letterSpacing: "-0.02em", margin: 0,
          backgroundImage: `linear-gradient(135deg, ${teams[0].color} 0%, #fff 50%, ${teams[1].color} 100%)`,
          WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>SCOREBOARD</h1>
      </div>

      {/* Game Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center", marginBottom: "1.5rem", width: "100%", maxWidth: "480px" }}>
        {games.map((g, i) => (
          <button key={g.id} onClick={() => { setActiveGame(i); resetUi(); }} style={{
            background: i === activeGame ? "#e8e8e8" : "#1a1a1a",
            color: i === activeGame ? "#0d0d0d" : "#555",
            border: `1px solid ${i === activeGame ? "#e8e8e8" : "#2a2a2a"}`,
            borderRadius: "7px", padding: "0.4rem 0.85rem",
            fontSize: "0.65rem", fontWeight: "900", letterSpacing: "0.15em",
            cursor: "pointer", fontFamily: MONO,
          }}>{g.label}{winnerOf(totalsOf(g.rounds).totals, g.target) !== null ? " ✓" : ""}</button>
        ))}
        {confirmNewGame ? (
          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.6rem", color: "#666" }}>Start fresh?</span>
            {btn(startNewGame, "YES", "#e8e8e8", "#0d0d0d")}
            {btn(() => setConfirmNewGame(false), "NO", "#2a2a2a", "#888")}
          </div>
        ) : (
          btn(() => setConfirmNewGame(true), "+ NEW GAME", "#1a1a1a", "#555", { border: "1px dashed #333" })
        )}
      </div>

      {/* Live Score Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", width: "100%", maxWidth: "480px", marginBottom: "0.75rem" }}>
        {teams.map((t, i) => {
          const isLeading = leader === i;
          const won = winner === i;
          return (
            <div key={i} style={{
              background: isLeading ? `${t.color}18` : "#1a1a1a",
              border: `2px solid ${won ? GOLD : isLeading ? t.color : "#2a2a2a"}`,
              borderRadius: "12px", padding: "1.25rem 0.75rem 1rem", textAlign: "center",
              position: "relative", transition: "all 0.4s ease", minWidth: 0,
            }}>
              {(isLeading || won) && (
                <div style={{
                  position: "absolute", top: "-10px", left: "50%", transform: "translateX(-50%)",
                  background: won ? GOLD : t.color, color: won ? "#0d0d0d" : inkOn(t.color), fontSize: "0.5rem", fontWeight: "900",
                  letterSpacing: "0.2em", padding: "2px 8px", borderRadius: "4px", whiteSpace: "nowrap",
                }}>{won ? "WINNER" : "LEADING"}</div>
              )}
              <div style={{ fontSize: "0.65rem", letterSpacing: "0.25em", color: t.color, opacity: 0.85, marginBottom: "0.4rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name.toUpperCase()}</div>
              <div style={{ fontSize: "3rem", fontWeight: "900", color: t.color, lineHeight: 1, textShadow: isLeading ? `0 0 30px ${t.color}60` : "none" }}>{totals[i]}</div>
              <div style={{ fontSize: "0.6rem", color: "#555", marginTop: "0.55rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{teamPlayers(t)}</div>
              {winner === null && (
                <div style={{ fontSize: "0.5rem", color: "#3a3a3a", letterSpacing: "0.15em", marginTop: "0.3rem" }}>
                  {Math.max(0, game.target - totals[i])} TO GO
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Setup toggle */}
      <div style={{ width: "100%", maxWidth: "480px", display: "flex", justifyContent: "center", marginBottom: "1rem" }}>
        {btn(() => setShowSetup(s => !s), showSetup ? "DONE" : "TEAMS & SEATING", "transparent", "#777", { border: "1px solid #2a2a2a" })}
      </div>

      {/* Setup panel */}
      {showSetup && (
        <div style={{ ...card, padding: "1.1rem", marginBottom: "1.5rem" }}>
          {teams.map((t, ti) => (
            <div key={ti} style={{ marginBottom: "1.1rem", paddingBottom: "1.1rem", borderBottom: "1px solid #222" }}>
              {label(`TEAM ${ti + 1}`, t.color)}
              <input value={t.name} maxLength={16} onChange={e => patchTeam(ti, { name: e.target.value })}
                onBlur={e => !e.target.value.trim() && patchTeam(ti, { name: defaultTeams()[ti].name })}
                aria-label={`Team ${ti + 1} name`} style={{ ...textInput, color: t.color, fontWeight: 700, marginBottom: "0.6rem" }} />
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.7rem" }}>
                {PALETTE.map(c => {
                  const taken = teams[1 - ti].color === c.hex;
                  const selected = t.color === c.hex;
                  return (
                    <button key={c.hex} disabled={taken} onClick={() => patchTeam(ti, { color: c.hex })}
                      aria-label={`${c.name}${taken ? " (used by other team)" : ""}`}
                      style={{
                        width: "30px", height: "30px", borderRadius: "50%", background: c.hex, cursor: taken ? "not-allowed" : "pointer",
                        border: selected ? "2px solid #fff" : "2px solid transparent", outline: selected ? `2px solid ${c.hex}` : "none",
                        opacity: taken ? 0.15 : 1, padding: 0,
                      }} />
                  );
                })}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                {[0, 1].map(p => (
                  <div key={p}>
                    {label(`PLAYER ${ti + 1 + p * 2}`)}
                    <input value={t.players[p]} maxLength={14}
                      onChange={e => patchTeam(ti, { players: t.players.map((x, k) => k === p ? e.target.value : x) })}
                      onBlur={e => !e.target.value.trim() && patchTeam(ti, { players: t.players.map((x, k) => k === p ? defaultTeams()[ti].players[p] : x) })}
                      aria-label={`Team ${ti + 1} player ${p + 1}`} style={textInput} />
                  </div>
                ))}
              </div>
            </div>
          ))}

          {label("SEATING · TAP WHO DEALS NEXT")}
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gridTemplateRows: "auto auto auto", alignItems: "center", justifyItems: "center", gap: "0.45rem", margin: "0.5rem 0 0.4rem" }}>
            <div style={{ gridColumn: 2, gridRow: 1 }}>{seatChip(2)}</div>
            <div style={{ gridColumn: 1, gridRow: 2 }}>{seatChip(1)}</div>
            <div style={{
              gridColumn: 2, gridRow: 2, width: "64px", height: "64px", borderRadius: "10px",
              background: "radial-gradient(circle, #1f3a2a, #12241a)", border: "1px solid #2a4a36",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", color: "#2e5c40",
            }}>↺</div>
            <div style={{ gridColumn: 3, gridRow: 2 }}>{seatChip(3)}</div>
            <div style={{ gridColumn: 2, gridRow: 3 }}>{seatChip(0)}</div>
          </div>
          <div style={{ fontSize: "0.55rem", color: "#444", textAlign: "center", letterSpacing: "0.1em" }}>
            Partners sit opposite · deal passes clockwise
          </div>
        </div>
      )}

      {/* Add Round / Game over */}
      {winner === null ? (
        <div style={{ ...card, padding: "1.1rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.85rem", gap: "0.5rem" }}>
            <div style={{ fontSize: "0.6rem", letterSpacing: "0.3em", color: "#555", whiteSpace: "nowrap" }}>ROUND {game.rounds.length + 1}</div>
            <div style={{ fontSize: "0.6rem", letterSpacing: "0.1em", color: "#777", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              <span style={{ background: GOLD, color: "#0d0d0d", borderRadius: "3px", padding: "0 4px", fontWeight: 900, marginRight: "0.4rem" }}>D</span>
              <span style={{ color: teams[table[nextDealer].team].color }}>{table[nextDealer].name}</span> deals
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem", marginBottom: "0.65rem" }}>
            {teams.map((t, i) => (
              <div key={i}>
                {label(t.name.toUpperCase(), t.color + "aa", { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}
                <input type="number" value={inputs[i]} aria-label={`${t.name} points`}
                  onChange={e => setInputs(v => v.map((x, k) => k === i ? e.target.value : x))}
                  onKeyDown={e => e.key === "Enter" && addRound()} placeholder="0" style={inputStyle(t.color)} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {btn(addRound, "+ ADD ROUND", "#e8e8e8", "#0d0d0d", { flex: 1, padding: "0.65rem" })}
            {game.rounds.length > 0 && btn(undoLast, "UNDO", "#1f1f1f", "#888", { border: "1px solid #2a2a2a" })}
          </div>
        </div>
      ) : (
        <div style={{ ...card, padding: "1.1rem", marginBottom: "1.5rem", border: `1px solid ${GOLD}55`, textAlign: "center" }}>
          <div style={{ fontSize: "0.6rem", letterSpacing: "0.4em", color: GOLD, marginBottom: "0.4rem" }}>GAME OVER</div>
          <div style={{ fontSize: "1.1rem", fontWeight: 900, color: teams[winner].color, marginBottom: "0.9rem" }}>
            {teams[winner].name} win {totals[winner]} – {totals[1 - winner]}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
            {btn(() => setShowWinner(true), "VIEW", "#1f1f1f", "#bbb", { border: "1px solid #2a2a2a" })}
            {btn(share, "SHARE", GOLD, "#0d0d0d")}
            {btn(startNewGame, "NEW GAME", "#e8e8e8", "#0d0d0d")}
          </div>
        </div>
      )}

      {/* Data Table */}
      <div style={{ ...card, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "44px 1fr 1fr 1fr 1fr 56px", background: "#111", borderBottom: "1px solid #2a2a2a" }}>
          {["RND", teams[0].name.slice(0, 5).toUpperCase(), teams[1].name.slice(0, 5).toUpperCase(), "TOT", "TOT", ""].map((h, i) => (
            <div key={i} style={{
              padding: "0.55rem 0.3rem", fontSize: "0.5rem", letterSpacing: "0.12em", textAlign: "center",
              color: i === 1 || i === 3 ? teams[0].color + "99" : i === 2 || i === 4 ? teams[1].color + "99" : "#444",
              overflow: "hidden", whiteSpace: "nowrap",
            }}>{h}</div>
          ))}
        </div>

        {history.length === 0 && (
          <div style={{ padding: "1.5rem", textAlign: "center", fontSize: "0.65rem", color: "#333", letterSpacing: "0.2em" }}>NO ROUNDS YET</div>
        )}

        {history.map((row, i) => (
          <div key={row.round}>
            {editingRound?.index === i ? (
              <div style={{ padding: "0.6rem", background: "#111", borderBottom: i < history.length - 1 ? "1px solid #1e1e1e" : "none" }}>
                <div style={{ fontSize: "0.55rem", color: "#555", letterSpacing: "0.2em", marginBottom: "0.5rem" }}>EDIT ROUND {row.round}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  {["red", "black"].map((k, ti) => (
                    <div key={k}>
                      <div style={{ fontSize: "0.5rem", color: teams[ti].color + "99", marginBottom: "0.25rem" }}>{teams[ti].name.toUpperCase()}</div>
                      <input type="number" value={editingRound[k]}
                        onChange={e => setEditingRound(prev => ({ ...prev, [k]: e.target.value }))}
                        style={inputStyle(teams[ti].color)} />
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: "0.4rem" }}>
                  {btn(saveEdit, "SAVE", "#e8e8e8", "#0d0d0d", { flex: 1 })}
                  {btn(() => setEditingRound(null), "CANCEL", "#2a2a2a", "#888", { flex: 1 })}
                  {btn(() => deleteRound(i), "DELETE", "#1a0000", "#ff2d2d", { border: "1px solid #ff2d2d30" })}
                </div>
              </div>
            ) : (
              <div style={{
                display: "grid", gridTemplateColumns: "44px 1fr 1fr 1fr 1fr 56px",
                borderBottom: i < history.length - 1 ? "1px solid #1e1e1e" : "none",
                background: flash === row.round ? "#ffffff08" : "transparent",
                transition: "background 0.5s ease", alignItems: "center",
              }}>
                <div style={{ padding: "0.6rem 0.3rem", textAlign: "center", fontSize: "0.65rem", color: "#444" }}>{row.round}</div>
                <div style={{ padding: "0.6rem 0.3rem", textAlign: "center", fontSize: "0.8rem", fontWeight: "700", color: teams[0].color }}>{row.red}</div>
                <div style={{ padding: "0.6rem 0.3rem", textAlign: "center", fontSize: "0.8rem", fontWeight: "700", color: teams[1].color }}>{row.black}</div>
                <div style={{ padding: "0.6rem 0.3rem", textAlign: "center", fontSize: "0.75rem", color: teams[0].color + "99" }}>{row.totals[0]}</div>
                <div style={{ padding: "0.6rem 0.3rem", textAlign: "center", fontSize: "0.75rem", color: teams[1].color + "99" }}>{row.totals[1]}</div>
                <div style={{ padding: "0.4rem", textAlign: "center" }}>
                  <button onClick={() => setEditingRound({ index: i, red: row.red, black: row.black })} style={{
                    background: "none", border: "1px solid #2a2a2a", borderRadius: "5px",
                    color: "#555", fontSize: "0.55rem", padding: "3px 7px", cursor: "pointer",
                    fontFamily: MONO, letterSpacing: "0.1em",
                  }}>EDIT</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: "1.25rem", fontSize: "0.55rem", color: "#2a2a2a", letterSpacing: "0.2em" }}>
        {game.rounds.length} ROUND{game.rounds.length !== 1 ? "S" : ""} · {game.label.toUpperCase()}
      </div>

      {/* Share + Delete Game */}
      <div style={{ marginTop: "1rem", display: "flex", gap: "0.4rem", alignItems: "center", justifyContent: "center", flexWrap: "wrap" }}>
        {confirmDelete ? (
          <>
            <span style={{ fontSize: "0.6rem", color: "#888" }}>
              Delete {game.label}{game.rounds.length ? ` and its ${game.rounds.length} round${game.rounds.length !== 1 ? "s" : ""}` : ""}?
            </span>
            {btn(deleteGame, "DELETE", "#ff2d2d", "#fff")}
            {btn(() => setConfirmDelete(false), "CANCEL", "#2a2a2a", "#888")}
          </>
        ) : (
          <>
            {btn(share, "SHARE", "transparent", GOLD + "cc", { border: `1px solid ${GOLD}40` })}
            {btn(() => setConfirmDelete(true), "DELETE GAME", "transparent", "#ff2d2d99", { border: "1px solid #ff2d2d30" })}
          </>
        )}
      </div>

      {toast && (
        <div style={{
          position: "fixed", bottom: "calc(1.5rem + env(safe-area-inset-bottom))", left: "50%", transform: "translateX(-50%)",
          background: "#e8e8e8", color: "#0d0d0d", padding: "0.55rem 1rem", borderRadius: "8px",
          fontSize: "0.65rem", fontWeight: 900, letterSpacing: "0.1em", zIndex: 60,
        }}>{toast}</div>
      )}

      {showWinner && winner !== null && (
        <WinnerOverlay game={game} totals={totals} winner={winner}
          onShare={share} onNewGame={startNewGame} onClose={() => setShowWinner(false)} />
      )}
    </div>
  );
}
