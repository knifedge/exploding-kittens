import bandana from "../assets/boomkitty/avatars/bandana.png";
import black from "../assets/boomkitty/avatars/black.png";
import ginger from "../assets/boomkitty/avatars/ginger.png";
import grumpy from "../assets/boomkitty/avatars/grumpy.png";
import white from "../assets/boomkitty/avatars/white.png";

export const AVATARS = [
  { id: "bandana", src: bandana, label: "Bandana" },
  { id: "black", src: black, label: "Midnight" },
  { id: "grumpy", src: grumpy, label: "Grumpy" },
  { id: "ginger", src: ginger, label: "Ginger" },
  { id: "white", src: white, label: "Cloud" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

const STORE = "bk-avatar";
const MAP = "bk-avatar-map";

export function loadAvatarId(): AvatarId {
  try {
    const value = localStorage.getItem(STORE);
    if (AVATARS.some((avatar) => avatar.id === value)) return value as AvatarId;
  } catch {
    // Ignore storage access errors.
  }
  return "bandana";
}

export function saveAvatarId(id: AvatarId) {
  try {
    localStorage.setItem(STORE, id);
  } catch {
    // Ignore storage access errors.
  }
}

export function rememberAvatar(playerId: string, id: AvatarId) {
  try {
    const raw = localStorage.getItem(MAP);
    const map = raw ? (JSON.parse(raw) as Record<string, AvatarId>) : {};
    map[playerId] = id;
    localStorage.setItem(MAP, JSON.stringify(map));
  } catch {
    // Ignore storage access errors.
  }
}

/** With `seats` (every player id, in seat order) no two players share a cat: yours is kept, the rest are dealt out in order. */
export function avatarFor(seed: string, you?: string, yours?: AvatarId, seats?: string[]) {
  if (you && seed === you && yours) {
    return AVATARS.find((avatar) => avatar.id === yours)?.src ?? AVATARS[0].src;
  }
  if (seats && yours) {
    const free = AVATARS.filter((avatar) => avatar.id !== yours);
    const seat = seats.filter((id) => id !== you).indexOf(seed);
    if (seat >= 0) return free[seat % free.length].src;
  }
  try {
    const raw = localStorage.getItem(MAP);
    if (raw) {
      const map = JSON.parse(raw) as Record<string, AvatarId>;
      const stored = map[seed];
      const match = AVATARS.find((avatar) => avatar.id === stored);
      if (match) return match.src;
    }
  } catch {
    // Fall through to a stable hash.
  }
  let hash = 0;
  for (const char of seed) hash = (hash + char.charCodeAt(0)) % AVATARS.length;
  return AVATARS[hash].src;
}
