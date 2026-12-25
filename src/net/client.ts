export type CardKind =
  | "explodingKitten"
  | "defuse"
  | "attack"
  | "skip"
  | "favor"
  | "shuffle"
  | "seeTheFuture"
  | "nope"
  | "tacocat"
  | "cattermelon"
  | "potatoCat"
  | "beardCat"
  | "rainbowRalphingCat";

export type CardView = { id: number; kind: CardKind; title: string };

export type PublicPlayer = {
  id: string;
  name: string;
  alive: boolean;
  connected: boolean;
  handCount: number;
  exploded: boolean;
};

export type Prompt =
  | { type: "nope"; play: string; by: string }
  | { type: "favor"; from: string }
  | { type: "defuse" }
  | { type: "insert"; slots: number }
  | { type: "seeFuture" }
  | { type: "wait"; message: string };

export type LobbyView = {
  status: "lobby";
  code: string;
  hostId: string;
  you: string;
  fasterGame: boolean;
  players: { id: string; name: string; connected: boolean }[];
};

export type GameView = {
  status: "playing" | "gameOver";
  code: string;
  hostId: string;
  fasterGame: boolean;
  you: string;
  phase: string;
  currentPlayerId: string;
  turnsRemaining: number;
  drawCount: number;
  discardTitle: string | null;
  players: PublicPlayer[];
  hand: CardView[];
  prompt: Prompt | null;
  peek: CardKind[] | null;
  notice: string | null;
  lastDrawn: CardKind | null;
  log: string[];
  winnerName: string | null;
  yourTurn: boolean;
};

export type View = LobbyView | GameView;

const SESSION = "ek-session";

export type Session = { code: string; token: string; playerId: string };

export function loadSession(): Session | null {
  const raw = sessionStorage.getItem(SESSION);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function saveSession(session: Session) {
  sessionStorage.setItem(SESSION, JSON.stringify(session));
}

export function clearSession() {
  sessionStorage.removeItem(SESSION);
}

export function wsUrl() {
  const protocol = location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${location.host}/ws`;
}

export const TITLES: Record<CardKind, string> = {
  explodingKitten: "Exploding Kitten",
  defuse: "Defuse",
  attack: "Attack",
  skip: "Skip",
  favor: "Favor",
  shuffle: "Shuffle",
  seeTheFuture: "See the Future",
  nope: "Nope",
  tacocat: "Tacocat",
  cattermelon: "Cattermelon",
  potatoCat: "Potato Cat",
  beardCat: "Beard Cat",
  rainbowRalphingCat: "Rainbow-Ralphing Cat",
};
