import { useState, useEffect } from "react";
import {
  PALETTE, TARGET, defaultTeams, seats, dealerFor, firstDealerSoThatNextIs,
  normalizeGame, totalsOf, winnerOf, inkOn, teamPlayers,
} from "./teams.js";
import { shareResult } from "./share.js";
import WinnerOverlay from "./WinnerOverlay.jsx";
import { T, num, btn, label } from "./theme.jsx";

const STORAGE_KEY = "scoreboard365:v1";
const GOLD = T.gold;

const freshGame = (n, from) => normalizeGame({
  id: Date.now(), label: `Game ${n}`, rounds: [],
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

const card = {
  background: T.surface, border: `1px solid ${T.borderSoft}`, borderRadius: T.radius,
  width: "100%", maxWidth: "480px",
};
const ellipsis = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
const COLS = "40px 1fr 1fr 1fr 1fr 62px";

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
    setTimeout(() => setFlash(null), 900);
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

  const scoreInput = (color) => ({
    width: "100%", background: T.bg, border: `1.5px solid ${color}66`,
    borderRadius: "10px", padding: "0.6rem", color, minHeight: "52px",
    fontSize: "1.5rem", fontFamily: T.font, fontWeight: 700, outline: "none", textAlign: "center", ...num,
  });

  const textInput = {
    width: "100%", background: T.bg, border: `1px solid ${T.border}`, borderRadius: "10px",
    padding: "0.65rem 0.75rem", color: T.text, fontSize: "16px", fontFamily: T.font, outline: "none", minHeight: "46px",
  };

  const dealerBadge = (
    <span style={{
      display: "inline-block", background: GOLD, color: "#111", borderRadius: "5px",
      fontSize: "0.7rem", padding: "1px 6px", marginRight: "0.4rem", fontWeight: 800, lineHeight: 1.5,
    }}>D</span>
  );

  // Seat chip for the table diagram
  const seatChip = (s) => {
    const p = table[s];
    const t = teams[p.team];
    const isDealer = s === nextDealer;
    return (
      <button key={s} onClick={() => patchGame({ firstDealer: firstDealerSoThatNextIs(s, game.rounds.length) })}
        aria-label={`Make ${p.name} the dealer`}
        style={{
          background: isDealer ? `${t.color}26` : T.bg, border: `1.5px solid ${isDealer ? t.color : T.border}`,
          borderRadius: "10px", padding: "0.55rem 0.6rem", color: t.color, fontFamily: T.font, fontSize: "0.9rem",
          fontWeight: 700, cursor: "pointer", minWidth: "6.5rem", maxWidth: "8.5rem", minHeight: "44px", ...ellipsis,
        }}>
        {isDealer && dealerBadge}
        {p.name}
      </button>
    );
  };

  return (
    <div style={{
      minHeight: "100vh", background: T.bg, fontFamily: T.font, color: T.text, lineHeight: 1.4,
      padding: "calc(1.75rem + env(safe-area-inset-top)) 1rem calc(2rem + env(safe-area-inset-bottom))",
      display: "flex", flexDirection: "column", alignItems: "center",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "1.4rem" }}>
        <h1 style={{
          fontSize: "clamp(2rem, 8vw, 2.6rem)", fontWeight: 800, letterSpacing: "-0.02em", margin: 0, lineHeight: 1.1,
          backgroundImage: `linear-gradient(135deg, ${teams[0].color} 0%, #fff 50%, ${teams[1].color} 100%)`,
          WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>365 Scoreboard</h1>
        <div style={{ fontSize: "0.9rem", color: T.text3, marginTop: "0.35rem" }}>First team to {game.target} wins</div>
      </div>

      {/* Game Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center", marginBottom: "1.4rem", width: "100%", maxWidth: "480px" }}>
        {games.map((g, i) => {
          const done = winnerOf(totalsOf(g.rounds).totals, g.target) !== null;
          const active = i === activeGame;
          return (
            <button key={g.id} onClick={() => { setActiveGame(i); resetUi(); }} style={{
              background: active ? T.text : T.surface,
              color: active ? "#111" : T.text2,
              border: `1px solid ${active ? T.text : T.border}`,
              borderRadius: "999px", padding: "0.5rem 1rem", minHeight: "40px",
              fontSize: "0.9rem", fontWeight: 700, cursor: "pointer", fontFamily: T.font,
            }}>{g.label}{done ? " ✓" : ""}</button>
          );
        })}
        {confirmNewGame ? (
          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.9rem", color: T.text2 }}>Start a new game?</span>
            {btn(startNewGame, "Yes", T.text, "#111", { padding: "0.5rem 0.9rem", minHeight: "40px" })}
            {btn(() => setConfirmNewGame(false), "No", T.surface2, T.text2, { padding: "0.5rem 0.9rem", minHeight: "40px" })}
          </div>
        ) : (
          btn(() => setConfirmNewGame(true), "+ New game", "transparent", T.text2, {
            border: `1px dashed ${T.border}`, borderRadius: "999px", padding: "0.5rem 1rem", minHeight: "40px",
          })
        )}
      </div>

      {/* Live Score Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem", width: "100%", maxWidth: "480px", marginBottom: "0.85rem" }}>
        {teams.map((t, i) => {
          const isLeading = leader === i;
          const won = winner === i;
          return (
            <div key={i} style={{
              background: isLeading ? `${t.color}17` : T.surface,
              border: `2px solid ${won ? GOLD : isLeading ? t.color : T.borderSoft}`,
              borderRadius: T.radius, padding: "1.3rem 0.75rem 1rem", textAlign: "center",
              position: "relative", transition: "all 0.4s ease", minWidth: 0,
            }}>
              {(isLeading || won) && (
                <div style={{
                  position: "absolute", top: "-11px", left: "50%", transform: "translateX(-50%)",
                  background: won ? GOLD : t.color, color: won ? "#111" : inkOn(t.color), fontSize: "0.7rem", fontWeight: 800,
                  letterSpacing: "0.06em", padding: "2px 9px", borderRadius: "6px", whiteSpace: "nowrap",
                }}>{won ? "WINNER" : "LEADING"}</div>
              )}
              <div style={{ fontSize: "1rem", fontWeight: 700, color: t.color, marginBottom: "0.3rem", ...ellipsis }}>{t.name}</div>
              <div style={{ fontSize: "3.3rem", fontWeight: 800, color: t.color, lineHeight: 1, ...num, textShadow: isLeading ? `0 0 28px ${t.color}55` : "none" }}>{totals[i]}</div>
              <div style={{ fontSize: "0.85rem", color: T.text2, marginTop: "0.55rem", ...ellipsis }}>{teamPlayers(t)}</div>
              {winner === null && (
                <div style={{ fontSize: "0.8rem", color: T.text3, marginTop: "0.2rem", ...num }}>
                  {Math.max(0, game.target - totals[i])} to go
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Setup toggle */}
      <div style={{ width: "100%", maxWidth: "480px", display: "flex", justifyContent: "center", marginBottom: "1rem" }}>
        {btn(() => setShowSetup(s => !s), showSetup ? "Done" : "Teams & seating", showSetup ? T.text : "transparent", showSetup ? "#111" : T.text2, { border: `1px solid ${showSetup ? T.text : T.border}` })}
      </div>

      {/* Setup panel */}
      {showSetup && (
        <div style={{ ...card, padding: "1.15rem", marginBottom: "1.4rem" }}>
          {teams.map((t, ti) => (
            <div key={ti} style={{ marginBottom: "1.15rem", paddingBottom: "1.15rem", borderBottom: `1px solid ${T.borderSoft}` }}>
              {label(`Team ${ti + 1} name`, t.color)}
              <input value={t.name} maxLength={16} onChange={e => patchTeam(ti, { name: e.target.value })}
                onBlur={e => !e.target.value.trim() && patchTeam(ti, { name: defaultTeams()[ti].name })}
                aria-label={`Team ${ti + 1} name`} style={{ ...textInput, color: t.color, fontWeight: 700, marginBottom: "0.75rem" }} />
              {label("Colour")}
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginBottom: "0.85rem" }}>
                {PALETTE.map(c => {
                  const taken = teams[1 - ti].color === c.hex;
                  const selected = t.color === c.hex;
                  return (
                    <button key={c.hex} disabled={taken} onClick={() => patchTeam(ti, { color: c.hex })}
                      aria-label={`${c.name}${taken ? " (used by other team)" : ""}`}
                      style={{
                        width: "30px", height: "30px", borderRadius: "50%", flex: "0 0 auto", background: c.hex, cursor: taken ? "not-allowed" : "pointer",
                        border: selected ? `3px solid ${T.bg}` : "3px solid transparent", boxShadow: selected ? `0 0 0 2px ${T.text}` : "none",
                        opacity: taken ? 0.15 : 1, padding: 0,
                      }} />
                  );
                })}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem" }}>
                {[0, 1].map(p => (
                  <div key={p}>
                    {label(`Player ${ti + 1 + p * 2}`)}
                    <input value={t.players[p]} maxLength={14}
                      onChange={e => patchTeam(ti, { players: t.players.map((x, k) => k === p ? e.target.value : x) })}
                      onBlur={e => !e.target.value.trim() && patchTeam(ti, { players: t.players.map((x, k) => k === p ? defaultTeams()[ti].players[p] : x) })}
                      aria-label={`Team ${ti + 1} player ${p + 1}`} style={textInput} />
                  </div>
                ))}
              </div>
            </div>
          ))}

          {label("Seating — tap who deals next")}
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gridTemplateRows: "auto auto auto", alignItems: "center", justifyItems: "center", gap: "0.5rem", margin: "0.6rem 0 0.5rem" }}>
            <div style={{ gridColumn: 2, gridRow: 1 }}>{seatChip(2)}</div>
            <div style={{ gridColumn: 1, gridRow: 2 }}>{seatChip(1)}</div>
            <div aria-hidden="true" style={{
              gridColumn: 2, gridRow: 2, width: "68px", height: "68px", borderRadius: "12px",
              background: "radial-gradient(circle, #1f3a2a, #12241a)", border: "1px solid #2f5a40",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4rem", color: "#4f8f68",
            }}>↻</div>
            <div style={{ gridColumn: 3, gridRow: 2 }}>{seatChip(3)}</div>
            <div style={{ gridColumn: 2, gridRow: 3 }}>{seatChip(0)}</div>
          </div>
          <div style={{ fontSize: "0.85rem", color: T.text3, textAlign: "center" }}>
            Partners sit opposite · deal passes clockwise
          </div>
        </div>
      )}

      {/* Add Round / Game over */}
      {winner === null ? (
        <div style={{ ...card, padding: "1.15rem", marginBottom: "1.4rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.9rem", gap: "0.5rem" }}>
            <div style={{ fontSize: "1.05rem", fontWeight: 700, color: T.text, whiteSpace: "nowrap" }}>Round {game.rounds.length + 1}</div>
            <div style={{ fontSize: "0.9rem", color: T.text2, ...ellipsis }}>
              {dealerBadge}
              <span style={{ color: teams[table[nextDealer].team].color, fontWeight: 700 }}>{table[nextDealer].name}</span> deals
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.7rem", marginBottom: "0.75rem" }}>
            {teams.map((t, i) => (
              <div key={i}>
                {label(t.name, t.color, ellipsis)}
                <input type="number" value={inputs[i]} aria-label={`${t.name} points`}
                  onChange={e => setInputs(v => v.map((x, k) => k === i ? e.target.value : x))}
                  onKeyDown={e => e.key === "Enter" && addRound()} placeholder="0" style={scoreInput(t.color)} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {btn(addRound, "+ Add round", T.text, "#111", { flex: 1, minHeight: "50px", fontSize: "1rem" })}
            {game.rounds.length > 0 && btn(undoLast, "Undo", T.surface2, T.text2, { border: `1px solid ${T.border}`, minHeight: "50px" })}
          </div>
        </div>
      ) : (
        <div style={{ ...card, padding: "1.15rem", marginBottom: "1.4rem", border: `1px solid ${GOLD}66`, textAlign: "center" }}>
          <div style={{ fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.12em", color: GOLD, marginBottom: "0.35rem" }}>GAME OVER</div>
          <div style={{ fontSize: "1.25rem", fontWeight: 800, color: teams[winner].color, marginBottom: "1rem", ...num }}>
            {teams[winner].name} win {totals[winner]} – {totals[1 - winner]}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.5rem" }}>
            {btn(() => setShowWinner(true), "View", T.surface2, T.text, { border: `1px solid ${T.border}`, padding: "0.7rem 0.4rem" })}
            {btn(share, "Share", GOLD, "#111", { padding: "0.7rem 0.4rem" })}
            {btn(startNewGame, "New game", T.text, "#111", { padding: "0.7rem 0.4rem" })}
          </div>
        </div>
      )}

      {/* Data Table */}
      <div style={{ ...card, overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: COLS, background: T.surface2, borderBottom: `1px solid ${T.border}` }}>
          {["#", teams[0].name, teams[1].name, "Total", "Total", ""].map((h, i) => (
            <div key={i} style={{
              padding: "0.65rem 0.3rem", fontSize: "0.78rem", fontWeight: 700, textAlign: "center",
              color: i === 1 || i === 3 ? teams[0].color : i === 2 || i === 4 ? teams[1].color : T.text3,
              ...ellipsis,
            }}>{h}</div>
          ))}
        </div>

        {history.length === 0 && (
          <div style={{ padding: "1.6rem", textAlign: "center", fontSize: "0.95rem", color: T.text3 }}>No rounds yet</div>
        )}

        {history.map((row, i) => (
          <div key={row.round}>
            {editingRound?.index === i ? (
              <div style={{ padding: "0.85rem", background: T.surface2, borderBottom: i < history.length - 1 ? `1px solid ${T.borderSoft}` : "none" }}>
                <div style={{ fontSize: "0.95rem", fontWeight: 700, color: T.text, marginBottom: "0.6rem" }}>Edit round {row.round}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem", marginBottom: "0.65rem" }}>
                  {["red", "black"].map((k, ti) => (
                    <div key={k}>
                      {label(teams[ti].name, teams[ti].color, ellipsis)}
                      <input type="number" value={editingRound[k]}
                        onChange={e => setEditingRound(prev => ({ ...prev, [k]: e.target.value }))}
                        style={scoreInput(teams[ti].color)} />
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: "0.45rem" }}>
                  {btn(saveEdit, "Save", T.text, "#111", { flex: 1 })}
                  {btn(() => setEditingRound(null), "Cancel", T.surface, T.text2, { flex: 1, border: `1px solid ${T.border}` })}
                  {btn(() => deleteRound(i), "Delete", "#2a0f0f", T.danger, { border: `1px solid ${T.danger}55` })}
                </div>
              </div>
            ) : (
              <div style={{
                display: "grid", gridTemplateColumns: COLS,
                borderBottom: i < history.length - 1 ? `1px solid ${T.borderSoft}` : "none",
                background: flash === row.round ? "#ffffff12" : i % 2 ? "#ffffff05" : "transparent",
                transition: "background 0.5s ease", alignItems: "center", ...num,
              }}>
                <div style={{ padding: "0.7rem 0.3rem", textAlign: "center", fontSize: "0.9rem", color: T.text3 }}>{row.round}</div>
                <div style={{ padding: "0.7rem 0.3rem", textAlign: "center", fontSize: "1.1rem", fontWeight: 700, color: teams[0].color }}>{row.red}</div>
                <div style={{ padding: "0.7rem 0.3rem", textAlign: "center", fontSize: "1.1rem", fontWeight: 700, color: teams[1].color }}>{row.black}</div>
                <div style={{ padding: "0.7rem 0.3rem", textAlign: "center", fontSize: "0.95rem", color: T.text2 }}>{row.totals[0]}</div>
                <div style={{ padding: "0.7rem 0.3rem", textAlign: "center", fontSize: "0.95rem", color: T.text2 }}>{row.totals[1]}</div>
                <div style={{ padding: "0.35rem", textAlign: "center" }}>
                  <button onClick={() => setEditingRound({ index: i, red: row.red, black: row.black })} aria-label={`Edit round ${row.round}`} style={{
                    background: "none", border: `1px solid ${T.border}`, borderRadius: "8px",
                    color: T.text2, fontSize: "0.8rem", fontWeight: 600, padding: "0.4rem 0.55rem", minHeight: "34px", cursor: "pointer",
                    fontFamily: T.font,
                  }}>Edit</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: "1rem", fontSize: "0.85rem", color: T.text3 }}>
        {game.rounds.length} round{game.rounds.length !== 1 ? "s" : ""} · {game.label}
      </div>

      {/* Share + Delete Game */}
      <div style={{ marginTop: "0.9rem", display: "flex", gap: "0.5rem", alignItems: "center", justifyContent: "center", flexWrap: "wrap" }}>
        {confirmDelete ? (
          <>
            <span style={{ fontSize: "0.9rem", color: T.text2, width: "100%", textAlign: "center" }}>
              Delete {game.label}{game.rounds.length ? ` and its ${game.rounds.length} round${game.rounds.length !== 1 ? "s" : ""}` : ""}?
            </span>
            {btn(deleteGame, "Delete", T.danger, "#fff")}
            {btn(() => setConfirmDelete(false), "Cancel", T.surface2, T.text2, { border: `1px solid ${T.border}` })}
          </>
        ) : (
          <>
            {btn(share, "Share", "transparent", GOLD, { border: `1px solid ${GOLD}66` })}
            {btn(() => setConfirmDelete(true), "Delete game", "transparent", T.danger, { border: `1px solid ${T.danger}55` })}
          </>
        )}
      </div>

      {toast && (
        <div role="status" style={{
          position: "fixed", bottom: "calc(1.5rem + env(safe-area-inset-bottom))", left: "50%", transform: "translateX(-50%)",
          background: T.text, color: "#111", padding: "0.65rem 1.1rem", borderRadius: "10px",
          fontSize: "0.9rem", fontWeight: 700, zIndex: 60, whiteSpace: "nowrap",
        }}>{toast}</div>
      )}

      {showWinner && winner !== null && (
        <WinnerOverlay game={game} totals={totals} winner={winner}
          onShare={share} onNewGame={startNewGame} onClose={() => setShowWinner(false)} />
      )}
    </div>
  );
}
