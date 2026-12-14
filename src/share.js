import { teamPlayers } from "./teams.js";

const APP_URL = "https://hardik510.github.io/365-scoreboard2/";
const MONO = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

function resultText(game, totals, winner) {
  const [t1, t2] = game.teams;
  const n = game.rounds.length;
  const head = winner !== null
    ? `🏆 ${game.teams[winner].name} win${game.teams[winner].name.endsWith("s") ? "" : "s"}! ${totals[winner]} – ${totals[1 - winner]}`
    : `${t1.name} ${totals[0]} – ${totals[1]} ${t2.name} (target ${game.target})`;
  return [
    head,
    `${t1.name}: ${teamPlayers(t1)}`,
    `${t2.name}: ${teamPlayers(t2)}`,
    `${n} round${n === 1 ? "" : "s"} · ${game.label}`,
    `365 scoreboard · ${APP_URL}`,
  ].join("\n");
}

function spaced(ctx, px) {
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`;
}

// Draws a 1080×1350 scorecard and returns it as a PNG data URL.
function drawCard(game, history, totals, winner) {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  const [t1, t2] = game.teams;
  const gold = "#d4af37";

  ctx.fillStyle = "#0d0d0d"; ctx.fillRect(0, 0, W, H);
  if (winner !== null) {
    const glow = ctx.createRadialGradient(W / 2, 360, 20, W / 2, 360, 620);
    glow.addColorStop(0, game.teams[winner].color + "40");
    glow.addColorStop(1, "#0d0d0d00");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }
  ctx.strokeStyle = winner !== null ? gold + "90" : "#2a2a2a"; ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#9a9aa2"; ctx.font = `700 28px ${MONO}`; spaced(ctx, 10);
  ctx.fillText("365 SCOREBOARD", W / 2, 120);
  spaced(ctx, 3); ctx.font = `400 26px ${MONO}`; ctx.fillStyle = "#8e8e96";
  const date = new Date().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  ctx.fillText(`${game.label.toUpperCase()} · ${date}`, W / 2, 165);

  if (winner !== null) {
    ctx.fillStyle = gold; ctx.font = `700 34px ${MONO}`; spaced(ctx, 14);
    ctx.fillText("WINNER", W / 2, 260);
    spaced(ctx, 0);
    ctx.fillStyle = game.teams[winner].color; ctx.font = `900 96px ${MONO}`;
    ctx.fillText(game.teams[winner].name.toUpperCase().slice(0, 14), W / 2, 360, W - 140);
    ctx.fillStyle = "#c2c2c8"; ctx.font = `400 32px ${MONO}`;
    ctx.fillText(teamPlayers(game.teams[winner]), W / 2, 412, W - 140);
  } else {
    ctx.fillStyle = "#c2c2c8"; ctx.font = `700 34px ${MONO}`; spaced(ctx, 12);
    ctx.fillText("CURRENT SCORE", W / 2, 300);
    spaced(ctx, 0); ctx.font = `400 28px ${MONO}`; ctx.fillStyle = "#8e8e96";
    ctx.fillText(`FIRST TO ${game.target}`, W / 2, 350);
  }

  // Two team columns
  [t1, t2].forEach((t, i) => {
    const x = i === 0 ? W * 0.28 : W * 0.72;
    ctx.fillStyle = "#151515"; ctx.strokeStyle = (winner === i ? t.color : "#2a2a2a");
    ctx.lineWidth = winner === i ? 4 : 2;
    ctx.beginPath(); ctx.roundRect(x - 220, 470, 440, 260, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = t.color; ctx.font = `700 34px ${MONO}`; spaced(ctx, 4);
    ctx.fillText(t.name.toUpperCase().slice(0, 14), x, 530, 400);
    spaced(ctx, 0); ctx.font = `900 120px ${MONO}`;
    ctx.fillText(String(totals[i]), x, 660, 400);
    ctx.fillStyle = "#9a9aa2"; ctx.font = `400 24px ${MONO}`;
    ctx.fillText(teamPlayers(t), x, 705, 400);
  });

  // Round-by-round list (latest rounds if there are many)
  const maxRows = 11;
  const rows = history.length > maxRows ? history.slice(-maxRows) : history;
  const top = 800, rowH = 40;
  ctx.font = `700 22px ${MONO}`; ctx.fillStyle = "#8e8e96"; spaced(ctx, 4);
  ctx.fillText("RND", 250, top); ctx.fillText(t1.name.toUpperCase().slice(0, 8), 470, top); ctx.fillText(t2.name.toUpperCase().slice(0, 8), 690, top);
  spaced(ctx, 0);
  if (history.length > maxRows) {
    ctx.fillStyle = "#8e8e96"; ctx.font = `400 22px ${MONO}`;
    ctx.fillText(`… ${history.length - maxRows} earlier rounds`, W / 2, top + 34);
  }
  const start = top + (history.length > maxRows ? 74 : 44);
  rows.forEach((r, k) => {
    const y = start + k * rowH;
    ctx.font = `400 26px ${MONO}`; ctx.fillStyle = "#8e8e96"; ctx.fillText(String(r.round), 250, y);
    ctx.font = `700 28px ${MONO}`;
    ctx.fillStyle = t1.color; ctx.fillText(`${r.red}`, 470, y);
    ctx.fillStyle = t2.color; ctx.fillText(`${r.black}`, 690, y);
    ctx.font = `400 20px ${MONO}`; ctx.fillStyle = "#8e8e96";
    ctx.fillText(`${r.totals[0]} · ${r.totals[1]}`, 880, y);
  });
  if (!history.length) {
    ctx.fillStyle = "#8e8e96"; ctx.font = `400 26px ${MONO}`; ctx.fillText("No rounds yet", W / 2, top + 60);
  }

  ctx.fillStyle = "#6e6e76"; ctx.font = `400 22px ${MONO}`; spaced(ctx, 4);
  ctx.fillText("hardik510.github.io/365-scoreboard2", W / 2, H - 70);
  return c.toDataURL("image/png");
}

function dataUrlToBlob(url) {
  const bin = atob(url.split(",")[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}

// Everything before navigator.share runs synchronously so phones still treat
// the call as part of the tap. Returns "shared", "copied", "downloaded" or "cancelled".
export async function shareResult(game, history, totals, winner) {
  const text = resultText(game, totals, winner);
  const url = drawCard(game, history, totals, winner);
  const name = `365-scoreboard-${game.label.replace(/\s+/g, "-").toLowerCase()}.png`;
  const file = new File([dataUrlToBlob(url)], name, { type: "image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return "shared";
    }
    if (navigator.share) {
      await navigator.share({ text });
      return "shared";
    }
  } catch (e) {
    if (e && e.name === "AbortError") return "cancelled";
  }
  // Desktop fallback: save the image and copy the text.
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  try { await navigator.clipboard.writeText(text); return "copied"; } catch (e) { return "downloaded"; }
}
