import { useState, useEffect } from "react";

const STORAGE_KEY = "scoreboard365:v1";

function loadSaved() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && Array.isArray(data.games) && data.games.length > 0) {
      const active = Math.min(Math.max(0, data.activeGame | 0), data.games.length - 1);
      return { games: data.games, activeGame: active };
    }
  } catch (e) { /* ignore corrupt or unavailable storage */ }
  return { games: [{ id: 1, label: "Game 1", rounds: [] }], activeGame: 0 };
}

function computeTotals(rounds) {
  let redTotal = 0, blackTotal = 0;
  return rounds.map(r => {
    redTotal += r.red;
    blackTotal += r.black;
    return { ...r, redTotal, blackTotal };
  });
}

const btn = (onClick, label, bg, color, extra = {}) => (
  <button onClick={onClick} style={{
    background: bg, color, border: "none", borderRadius: "7px",
    padding: "0.5rem 0.9rem", fontSize: "0.65rem", fontWeight: "900",
    letterSpacing: "0.15em", cursor: "pointer", fontFamily: "'Courier New', monospace",
    ...extra
  }}>{label}</button>
);

export default function Scoreboard() {
  const [saved] = useState(loadSaved);
  const [games, setGames] = useState(saved.games);
  const [activeGame, setActiveGame] = useState(saved.activeGame);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ games, activeGame })); } catch (e) { /* ignore */ }
  }, [games, activeGame]);
  const [redInput, setRedInput] = useState("");
  const [blackInput, setBlackInput] = useState("");
  const [editingRound, setEditingRound] = useState(null); // { index, red, black }
  const [flash, setFlash] = useState(null);
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const game = games[activeGame];
  const history = computeTotals(game.rounds);
  const last = history[history.length - 1] || { redTotal: 0, blackTotal: 0 };
  const redTotal = last.redTotal;
  const blackTotal = last.blackTotal;
  const leader = redTotal > blackTotal ? "red" : blackTotal > redTotal ? "black" : "tie";

  const updateGame = (newRounds) => {
    setGames(prev => prev.map((g, i) => i === activeGame ? { ...g, rounds: newRounds } : g));
  };

  const addRound = () => {
    const r = parseInt(redInput);
    const b = parseInt(blackInput);
    if (isNaN(r) || isNaN(b)) return;
    const newRounds = [...game.rounds, { round: game.rounds.length + 1, red: r, black: b }];
    updateGame(newRounds);
    setRedInput(""); setBlackInput("");
    setFlash(newRounds.length);
    setTimeout(() => setFlash(null), 800);
  };

  const saveEdit = () => {
    if (!editingRound) return;
    const r = parseInt(editingRound.red);
    const b = parseInt(editingRound.black);
    if (isNaN(r) || isNaN(b)) return;
    const newRounds = game.rounds.map((row, i) =>
      i === editingRound.index ? { ...row, red: r, black: b } : row
    );
    updateGame(newRounds);
    setEditingRound(null);
  };

  const deleteRound = (index) => {
    const newRounds = game.rounds
      .filter((_, i) => i !== index)
      .map((r, i) => ({ ...r, round: i + 1 }));
    updateGame(newRounds);
    if (editingRound?.index === index) setEditingRound(null);
  };

  const startNewGame = () => {
    const nextNum = games.reduce((m, g) => Math.max(m, parseInt(g.label.replace(/\D/g, "")) || 0), 0) + 1;
    const newGame = { id: Date.now(), label: `Game ${nextNum}`, rounds: [] };
    setGames(prev => [...prev, newGame]);
    setActiveGame(games.length);
    setConfirmNewGame(false);
    setEditingRound(null);
    setRedInput(""); setBlackInput("");
  };

  const deleteGame = () => {
    const remaining = games.filter((_, i) => i !== activeGame);
    if (remaining.length === 0) {
      setGames([{ id: Date.now(), label: "Game 1", rounds: [] }]);
      setActiveGame(0);
    } else {
      setGames(remaining);
      setActiveGame(Math.max(0, activeGame - 1));
    }
    setConfirmDelete(false);
    setEditingRound(null);
    setRedInput(""); setBlackInput("");
  };

  const inputStyle = (color) => ({
    width: "100%", background: "#0d0d0d", border: `1px solid ${color}40`,
    borderRadius: "7px", padding: "0.5rem 0.5rem", color,
    fontSize: "1rem", fontFamily: "'Courier New', monospace", fontWeight: "700",
    outline: "none", boxSizing: "border-box", textAlign: "center",
  });

  return (
    <div style={{
      minHeight: "100vh", background: "#0d0d0d", fontFamily: "'Courier New', monospace",
      color: "#e8e8e8", padding: "calc(2rem + env(safe-area-inset-top)) 1rem calc(2rem + env(safe-area-inset-bottom))", display: "flex",
      flexDirection: "column", alignItems: "center",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
        <div style={{ fontSize: "0.65rem", letterSpacing: "0.4em", color: "#555", marginBottom: "0.3rem" }}>CARD GAME</div>
        <h1 style={{
          fontSize: "clamp(2rem, 6vw, 3rem)", fontWeight: "900", letterSpacing: "-0.02em", margin: 0,
          background: "linear-gradient(135deg, #ff2d2d 0%, #fff 50%, #e8e8e8 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>SCOREBOARD</h1>
      </div>

      {/* Game Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "center", marginBottom: "1.5rem", width: "100%", maxWidth: "480px" }}>
        {games.map((g, i) => (
          <button key={g.id} onClick={() => { setActiveGame(i); setEditingRound(null); setConfirmDelete(false); }} style={{
            background: i === activeGame ? "#e8e8e8" : "#1a1a1a",
            color: i === activeGame ? "#0d0d0d" : "#555",
            border: `1px solid ${i === activeGame ? "#e8e8e8" : "#2a2a2a"}`,
            borderRadius: "7px", padding: "0.4rem 0.85rem",
            fontSize: "0.65rem", fontWeight: "900", letterSpacing: "0.15em",
            cursor: "pointer", fontFamily: "'Courier New', monospace",
          }}>{g.label}</button>
        ))}
        {confirmNewGame ? (
          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
            <span style={{ fontSize: "0.6rem", color: "#666" }}>Start fresh?</span>
            {btn(startNewGame, "YES", "#ff2d2d", "#fff")}
            {btn(() => setConfirmNewGame(false), "NO", "#2a2a2a", "#888")}
          </div>
        ) : (
          btn(() => setConfirmNewGame(true), "+ NEW GAME", "#1a1a1a", "#555", { border: "1px dashed #333" })
        )}
      </div>

      {/* Live Score Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", width: "100%", maxWidth: "480px", marginBottom: "1.75rem" }}>
        {[
          { label: "RED", total: redTotal, color: "#ff2d2d", isLeading: leader === "red" },
          { label: "BLACK", total: blackTotal, color: "#c0c0c0", isLeading: leader === "black" },
        ].map(({ label, total, color, isLeading }) => (
          <div key={label} style={{
            background: isLeading ? `${color}18` : "#1a1a1a",
            border: `2px solid ${isLeading ? color : "#2a2a2a"}`,
            borderRadius: "12px", padding: "1.25rem 1rem", textAlign: "center",
            position: "relative", transition: "all 0.4s ease",
          }}>
            {isLeading && leader !== "tie" && (
              <div style={{
                position: "absolute", top: "-10px", left: "50%", transform: "translateX(-50%)",
                background: color, color: "#000", fontSize: "0.5rem", fontWeight: "900",
                letterSpacing: "0.2em", padding: "2px 8px", borderRadius: "4px",
              }}>LEADING</div>
            )}
            <div style={{ fontSize: "0.6rem", letterSpacing: "0.3em", color: "#666", marginBottom: "0.4rem" }}>{label}</div>
            <div style={{ fontSize: "3rem", fontWeight: "900", color, lineHeight: 1, textShadow: isLeading ? `0 0 30px ${color}60` : "none" }}>{total}</div>
          </div>
        ))}
      </div>

      {/* Add Round */}
      <div style={{ background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: "12px", padding: "1.1rem", width: "100%", maxWidth: "480px", marginBottom: "1.5rem" }}>
        <div style={{ fontSize: "0.6rem", letterSpacing: "0.3em", color: "#555", marginBottom: "0.85rem" }}>
          ADD ROUND {game.rounds.length + 1}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem", marginBottom: "0.65rem" }}>
          {[{ label: "RED", val: redInput, set: setRedInput, color: "#ff2d2d" },
            { label: "BLACK", val: blackInput, set: setBlackInput, color: "#c0c0c0" }].map(({ label, val, set, color }) => (
            <div key={label}>
              <div style={{ fontSize: "0.55rem", letterSpacing: "0.2em", color: "#555", marginBottom: "0.3rem" }}>{label}</div>
              <input type="number" value={val} onChange={e => set(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addRound()} placeholder="0" style={inputStyle(color)} />
            </div>
          ))}
        </div>
        {btn(addRound, "+ ADD ROUND", "#e8e8e8", "#0d0d0d", { width: "100%", padding: "0.65rem" })}
      </div>

      {/* Data Table */}
      <div style={{ width: "100%", maxWidth: "480px", background: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: "12px", overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "44px 1fr 1fr 1fr 1fr 56px", background: "#111", borderBottom: "1px solid #2a2a2a" }}>
          {["RND", "RED", "BLK", "R TOT", "B TOT", ""].map((h, i) => (
            <div key={i} style={{ padding: "0.55rem 0.4rem", fontSize: "0.5rem", letterSpacing: "0.15em", color: "#444", textAlign: "center" }}>{h}</div>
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
                  <div>
                    <div style={{ fontSize: "0.5rem", color: "#ff2d2d99", marginBottom: "0.25rem" }}>RED</div>
                    <input type="number" value={editingRound.red}
                      onChange={e => setEditingRound(prev => ({ ...prev, red: e.target.value }))}
                      style={inputStyle("#ff2d2d")} />
                  </div>
                  <div>
                    <div style={{ fontSize: "0.5rem", color: "#c0c0c099", marginBottom: "0.25rem" }}>BLACK</div>
                    <input type="number" value={editingRound.black}
                      onChange={e => setEditingRound(prev => ({ ...prev, black: e.target.value }))}
                      style={inputStyle("#c0c0c0")} />
                  </div>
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
                <div style={{ padding: "0.6rem 0.4rem", textAlign: "center", fontSize: "0.65rem", color: "#444" }}>{row.round}</div>
                <div style={{ padding: "0.6rem 0.4rem", textAlign: "center", fontSize: "0.8rem", fontWeight: "700", color: "#ff2d2d" }}>{row.red}</div>
                <div style={{ padding: "0.6rem 0.4rem", textAlign: "center", fontSize: "0.8rem", fontWeight: "700", color: "#c0c0c0" }}>{row.black}</div>
                <div style={{ padding: "0.6rem 0.4rem", textAlign: "center", fontSize: "0.75rem", color: "#ff2d2d99" }}>{row.redTotal}</div>
                <div style={{ padding: "0.6rem 0.4rem", textAlign: "center", fontSize: "0.75rem", color: "#c0c0c099" }}>{row.blackTotal}</div>
                <div style={{ padding: "0.4rem", textAlign: "center" }}>
                  <button onClick={() => setEditingRound({ index: i, red: row.red, black: row.black })} style={{
                    background: "none", border: "1px solid #2a2a2a", borderRadius: "5px",
                    color: "#555", fontSize: "0.55rem", padding: "3px 7px", cursor: "pointer",
                    fontFamily: "'Courier New', monospace", letterSpacing: "0.1em",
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

      {/* Delete Game */}
      <div style={{ marginTop: "1rem", display: "flex", gap: "0.4rem", alignItems: "center", justifyContent: "center" }}>
        {confirmDelete ? (
          <>
            <span style={{ fontSize: "0.6rem", color: "#888" }}>
              Delete {game.label}{game.rounds.length ? ` and its ${game.rounds.length} round${game.rounds.length !== 1 ? "s" : ""}` : ""}?
            </span>
            {btn(deleteGame, "DELETE", "#ff2d2d", "#fff")}
            {btn(() => setConfirmDelete(false), "CANCEL", "#2a2a2a", "#888")}
          </>
        ) : (
          btn(() => setConfirmDelete(true), "DELETE GAME", "transparent", "#ff2d2d99", { border: "1px solid #ff2d2d30" })
        )}
      </div>
    </div>
  );
}
