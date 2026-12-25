import type { CardKind } from "../net/client";
import { TITLES } from "../net/client";
import { ABILITIES } from "./cardInfo";
import { CARD_ART, CARD_HEADER } from "./cardMeta";
import { Icon } from "./Icon";

const GUIDE_ORDER: CardKind[] = [
  "explodingKitten",
  "defuse",
  "attack",
  "skip",
  "favor",
  "shuffle",
  "seeTheFuture",
  "nope",
  "tacocat",
];

export function CardGuide({ onClose }: { onClose: () => void; tableEnabled?: boolean }) {
  const cards = GUIDE_ORDER;
  return (
    <div className="overlay">
      <div className="panel wide">
        <div className="panel-head">
          <div>
            <h2>CARD GUIDE</h2>
            <p className="muted">Original Edition rules — draw without exploding, or be the last player standing.</p>
          </div>
          <button className="btn" type="button" onClick={onClose}>
            <Icon name="close" /> Close
          </button>
        </div>
        <div className="guide-grid" style={{ marginTop: 18 }}>
          {cards.map((kind) => (
            <div className="guide-item" key={kind}>
              <img className="guide-thumb" src={CARD_ART[kind]} alt="" />
              <div>
                <span
                  className="tag"
                  style={{ background: CARD_HEADER[kind].bar, color: CARD_HEADER[kind].ink }}
                >
                  {kind === "tacocat" ? "CAT CARDS (2X / 3X)" : TITLES[kind].toUpperCase()}
                </span>
                <p>{kind === "tacocat" ? "Play 2 matching to steal a random card, or 3 matching to name & take a card." : ABILITIES[kind]}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
