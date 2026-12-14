// Shared helpers for teams, seating, dealer rotation and winner logic.
// Internally the two teams' round scores keep the original keys `red` (team 1)
// and `black` (team 2) so games saved by earlier versions still load.

export const TARGET = 365;

export const PALETTE = [
  { name: "Crimson", hex: "#ff2d2d" },
  { name: "Silver", hex: "#c0c0c0" },
  { name: "Gold", hex: "#d4af37" },
  { name: "Emerald", hex: "#2ecc71" },
  { name: "Royal", hex: "#4c7dff" },
  { name: "Violet", hex: "#a66cff" },
  { name: "Amber", hex: "#ff8a3d" },
  { name: "Teal", hex: "#22c3c3" },
];

export const defaultTeams = () => [
  { name: "Red", color: "#ff2d2d", players: ["Player 1", "Player 3"] },
  { name: "Black", color: "#c0c0c0", players: ["Player 2", "Player 4"] },
];

// Seats clockwise: team 1 sits at seats 0 and 2, team 2 at seats 1 and 3,
// so partners sit opposite each other.
export const seats = (teams) => [
  { name: teams[0].players[0], team: 0 },
  { name: teams[1].players[0], team: 1 },
  { name: teams[0].players[1], team: 0 },
  { name: teams[1].players[1], team: 1 },
];

const mod4 = (n) => ((n % 4) + 4) % 4;

// Seat that deals round `roundNumber` (1-based).
export const dealerFor = (game, roundNumber) => mod4((game.firstDealer || 0) + roundNumber - 1);

// Make `seat` the dealer of the next round, keeping past rounds consistent.
export const firstDealerSoThatNextIs = (seat, roundsPlayed) => mod4(seat - roundsPlayed);

export function normalizeGame(g) {
  const teams = Array.isArray(g.teams) && g.teams.length === 2 ? g.teams : defaultTeams();
  return {
    ...g,
    rounds: Array.isArray(g.rounds) ? g.rounds : [],
    teams: teams.map((t, i) => ({
      name: t.name || defaultTeams()[i].name,
      color: t.color || defaultTeams()[i].color,
      players: [0, 1].map(p => (t.players && t.players[p]) || defaultTeams()[i].players[p]),
    })),
    firstDealer: Number.isInteger(g.firstDealer) ? mod4(g.firstDealer) : 0,
    target: Number(g.target) > 0 ? Number(g.target) : TARGET,
  };
}

export function totalsOf(rounds) {
  let a = 0, b = 0;
  const history = rounds.map(r => {
    a += r.red; b += r.black;
    return { ...r, totals: [a, b] };
  });
  return { history, totals: [a, b] };
}

// Winner index (0 or 1) once either team reaches the target and totals differ.
export function winnerOf(totals, target) {
  const [a, b] = totals;
  if (Math.max(a, b) < target || a === b) return null;
  return a > b ? 0 : 1;
}

// Readable text colour on top of a team colour.
export function inkOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? "#0d0d0d" : "#ffffff";
}

export const teamPlayers = (t) => `${t.players[0]} & ${t.players[1]}`;
