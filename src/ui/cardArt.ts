import type { CardKind } from "../net/client";
import explodingKitten from "../assets/cards/image_107b250e.jpg";
import defuse from "../assets/cards/image_30541a6.jpg";
import attack from "../assets/cards/image_9c10dc14.jpg";
import skip from "../assets/cards/image_64e15209.jpg";
import favor from "../assets/cards/image_5ee5b2f8.jpg";
import shuffle from "../assets/cards/image_6fb89b8c.jpg";
import seeTheFuture from "../assets/cards/image_5b65b86d.jpg";
import nope from "../assets/cards/image_5a993edd.jpg";
import tacocat from "../assets/cards/image_7a12829d.jpg";
import cattermelon from "../assets/cards/image_1d403dca.jpg";
import potatoCat from "../assets/cards/image_a3c0763b.jpg";
import beardCat from "../assets/cards/image_f0ccc0fa.jpg";
import rainbowRalphingCat from "../assets/cards/image_392d2839.jpg";
import cardBack from "../assets/cards/image_82be5a58.jpg";

export const CARD_BACK = cardBack;

export const CARD_ART: Partial<Record<CardKind, string>> = {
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
