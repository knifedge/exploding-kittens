import whiskers from "../assets/avatars/avatar_whiskers.jpg";
import mochi from "../assets/avatars/avatar_mochi.jpg";
import bandit from "../assets/avatars/avatar_bandit.jpg";

const AVATARS = [whiskers, mochi, bandit];

export function avatarFor(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (hash + char.charCodeAt(0)) % AVATARS.length;
  return AVATARS[hash];
}
