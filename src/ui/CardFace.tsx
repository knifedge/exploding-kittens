import type { CardKind } from "../net/client";
import { TITLES } from "../net/client";
import { CARD_ART } from "./cardArt";

type Props = {
  kind: CardKind;
  title?: string;
  className?: string;
};

export function CardFace({ kind, title, className }: Props) {
  const label = title ?? TITLES[kind];
  const src = CARD_ART[kind];
  if (!src) {
    return <span className={`card-fallback kind-${kind} ${className ?? ""}`.trim()}>{label}</span>;
  }
  return <img className={className} src={src} alt={label} draggable={false} />;
}
