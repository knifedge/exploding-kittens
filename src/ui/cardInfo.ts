import type { CardKind, CardView } from "../net/client";
import { TITLES } from "../net/client";

export const CARD_ORDER: CardKind[] = [
  "explodingKitten",
  "defuse",
  "attack",
  "skip",
  "favor",
  "shuffle",
  "seeTheFuture",
  "nope",
  "tacocat",
  "cattermelon",
  "potatoCat",
  "beardCat",
  "rainbowRalphingCat",
];

export const ABILITIES: Record<CardKind, string> = {
  explodingKitten:
    "If you draw this and have no Defuse, you explode and are out. If you have a Defuse, you survive and put the kitten back anywhere in the draw pile.",
  defuse:
    "Play this when you draw an Exploding Kitten to stay in the game. Then put the kitten back into the draw pile. You cannot play Defuse as a normal turn action.",
  attack:
    "End your turn without drawing. The next player must take 2 turns. If you were already Attacked, they take your leftover turns plus 2.",
  skip: "End one of your turns without drawing a card.",
  favor:
    "Choose another player. They look at their own hand and must give you one card of their choice.",
  shuffle: "Shuffle the draw pile.",
  seeTheFuture: "Look at the top 3 cards of the draw pile. Only you see them.",
  nope:
    "Play this when another card is played to cancel it. A Nope can also cancel another Nope. You cannot play Nope as a normal turn action.",
  tacocat:
    "A single cat card does nothing. Two matching cards steal a random card. Three matching cards let you name a card and take it if that player has it.",
  cattermelon:
    "A single cat card does nothing. Two matching cards steal a random card. Three matching cards let you name a card and take it if that player has it.",
  potatoCat:
    "A single cat card does nothing. Two matching cards steal a random card. Three matching cards let you name a card and take it if that player has it.",
  beardCat:
    "A single cat card does nothing. Two matching cards steal a random card. Three matching cards let you name a card and take it if that player has it.",
  rainbowRalphingCat:
    "A single cat card does nothing. Two matching cards steal a random card. Three matching cards let you name a card and take it if that player has it.",
};

export const COMBO_ABILITIES = {
  pair: "Two matching cards: choose another player and steal a random card from their hand.",
  triple:
    "Three matching cards: choose another player, name a card, and take it if they have it.",
  mismatch: "Those cards do not match. Play one card, a matching pair, or three of a kind.",
};

export function selectionAbility(cards: CardView[]): { title: string; text: string } | null {
  if (cards.length === 0) return null;
  if (cards.length === 1) {
    return { title: cards[0].title, text: ABILITIES[cards[0].kind] };
  }
  const kinds = new Set(cards.map((card) => card.kind));
  if (kinds.size !== 1) {
    return { title: "Mixed cards", text: COMBO_ABILITIES.mismatch };
  }
  if (cards.length === 2) {
    return { title: `Two ${TITLES[cards[0].kind]}s`, text: COMBO_ABILITIES.pair };
  }
  if (cards.length === 3) {
    return { title: `Three ${TITLES[cards[0].kind]}s`, text: COMBO_ABILITIES.triple };
  }
  return { title: "Too many cards", text: "Play one card, a matching pair, or three of a kind." };
}
