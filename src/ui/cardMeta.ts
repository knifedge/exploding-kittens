import type { CardKind } from "../net/client";
import attack from "../assets/boomkitty/art/attack.png";
import beardCat from "../assets/boomkitty/art/beardCat-art.jpg";
import cattermelon from "../assets/boomkitty/art/cattermelon-art.jpg";
import defuse from "../assets/boomkitty/art/defuse.png";
import explodingKitten from "../assets/boomkitty/art/explodingKitten.png";
import favor from "../assets/boomkitty/art/favor.png";
import nope from "../assets/boomkitty/art/nope.png";
import potatoCat from "../assets/boomkitty/art/potatoCat-art.jpg";
import rainbowRalphingCat from "../assets/boomkitty/art/rainbowRalphingCat-art.jpg";
import seeTheFuture from "../assets/boomkitty/art/seeTheFuture.png";
import shuffle from "../assets/boomkitty/art/shuffle.png";
import skip from "../assets/boomkitty/art/skip.png";
import tacocat from "../assets/boomkitty/art/tacocat.png";

export const CARD_ART: Record<CardKind, string> = {
  explodingKitten,
  defuse,
  attack,
  skip,
  favor,
  shuffle,
  seeTheFuture,
  nope,
  tacocat,
  cattermelon,
  potatoCat,
  beardCat,
  rainbowRalphingCat,
};

export const CARD_HEADER: Record<CardKind, { bar: string; ink: string; badge: string; kind: string; short: string }> = {
  explodingKitten: { bar: "#E46A3D", ink: "#292721", badge: "BOOM", kind: "HAZARD", short: "EXPLODING KITTEN" },
  defuse: { bar: "#85A77A", ink: "#292721", badge: "SAFE", kind: "DEFENSIVE", short: "DEFUSE" },
  attack: { bar: "#C96D48", ink: "#292721", badge: "2x", kind: "ACTION", short: "ATTACK" },
  skip: { bar: "#7199AF", ink: "#292721", badge: "END", kind: "ACTION", short: "SKIP" },
  favor: { bar: "#CF91A2", ink: "#292721", badge: "+1", kind: "ACTION", short: "FAVOR" },
  shuffle: { bar: "#A58ABF", ink: "#292721", badge: "MIX", kind: "ACTION", short: "SHUFFLE" },
  seeTheFuture: { bar: "#D9AD5B", ink: "#292721", badge: "3x", kind: "ACTION", short: "SEE FUTURE" },
  nope: { bar: "#C74740", ink: "#FFFFFF", badge: "STOP", kind: "REACTION", short: "NOPE" },
  tacocat: { bar: "#D9AD5B", ink: "#292721", badge: "CAT", kind: "COMBO", short: "TACOCAT" },
  cattermelon: { bar: "#D9AD5B", ink: "#292721", badge: "CAT", kind: "COMBO", short: "CATTERMELON" },
  potatoCat: { bar: "#D9AD5B", ink: "#292721", badge: "CAT", kind: "COMBO", short: "POTATO CAT" },
  beardCat: { bar: "#D9AD5B", ink: "#292721", badge: "CAT", kind: "COMBO", short: "BEARD CAT" },
  rainbowRalphingCat: { bar: "#D9AD5B", ink: "#292721", badge: "CAT", kind: "COMBO", short: "RAINBOW CAT" },
};

export const CARD_BLURB: Record<CardKind, string> = {
  explodingKitten: "Show this card immediately. Unless you have a Defuse, you explode.",
  defuse: "Save yourself from an Exploding Kitten and secretly place it back in the deck.",
  attack: "End your turn without drawing a card. Force the next player to take 2 turns.",
  skip: "Immediately end your turn without drawing a card from the Draw Pile.",
  favor: "Force any other player to give you 1 card of their choice from their hand.",
  shuffle: "Shuffle the Draw Pile thoroughly without viewing the cards.",
  seeTheFuture: "Privately view the top 3 cards from the Draw Pile and put them back in order.",
  nope: "Stop any action except an Exploding Kitten or a Defuse card. Play anytime.",
  tacocat: "Play 2 matching Cat cards to steal a random card, or 3 to name any card.",
  cattermelon: "Play 2 matching Cat cards to steal a random card, or 3 to name any card.",
  potatoCat: "Play 2 matching Cat cards to steal a random card, or 3 to name any card.",
  beardCat: "Play 2 matching Cat cards to steal a random card, or 3 to name any card.",
  rainbowRalphingCat: "Play 2 matching Cat cards to steal a random card, or 3 to name any card.",
};

/** One-line versions for selected cards, where the full rules would not be readable. */
export const CARD_SHORT: Record<CardKind, string> = {
  explodingKitten: "You must Defuse or explode.",
  defuse: "Save yourself from exploding.",
  attack: "End turn & force next player 2 turns.",
  skip: "End your turn without drawing.",
  favor: "Force a player to give 1 card.",
  shuffle: "Shuffle the draw pile.",
  seeTheFuture: "Peek at the top 3 cards.",
  nope: "Stop any action card.",
  tacocat: "Play a matching pair to steal a card.",
  cattermelon: "Play a matching pair to steal a card.",
  potatoCat: "Play a matching pair to steal a card.",
  beardCat: "Play a matching pair to steal a card.",
  rainbowRalphingCat: "Play a matching pair to steal a card.",
};
