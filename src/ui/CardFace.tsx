import type { CSSProperties } from "react";
import type { CardKind } from "../net/client";
import { TITLES } from "../net/client";
import { CARD_ART, CARD_BLURB, CARD_HEADER, CARD_SHORT } from "./cardMeta";

type Props = {
  kind?: CardKind;
  title?: string;
  className?: string;
  back?: boolean;
  /** Text printed on a card back. Pass an empty string for a blank back. */
  label?: string;
  /** Rules text. Fanned cards omit it; selected and inspected cards show it. */
  blurb?: "short" | "full";
  badge?: boolean;
};

export function CardFace({ kind, title, className, back = false, label = "BOOMKITTY", blurb, badge = false }: Props) {
  if (back || !kind) {
    return (
      <div className={`bk-card back ${className ?? ""}`.trim()} aria-label="Card back">
        {label ? <strong>{label}</strong> : null}
      </div>
    );
  }

  const header = CARD_HEADER[kind];
  return (
    <div
      className={`bk-card face ${className ?? ""}`.trim()}
      style={{ "--bar": header.bar, "--bar-ink": header.ink } as CSSProperties}
      aria-label={title ?? TITLES[kind]}
    >
      <div className="bk-card-body">
        <div className="bk-card-head">
          <span>{header.short}</span>
          {badge ? <b>{header.badge}</b> : null}
        </div>
        <div className="bk-card-art">
          <img src={CARD_ART[kind]} alt="" draggable={false} />
        </div>
        {blurb ? <p>{blurb === "full" ? CARD_BLURB[kind] : CARD_SHORT[kind]}</p> : null}
      </div>
    </div>
  );
}
