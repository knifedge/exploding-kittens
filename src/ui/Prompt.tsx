import { useEffect, useState } from "react";
import type { CardKind, GameView, PublicPlayer } from "../net/client";
import { TITLES } from "../net/client";
import { ABILITIES } from "./cardInfo";
import { CARD_HEADER } from "./cardMeta";
import { CardFace } from "./CardFace";

type Props = {
  view: GameView;
  naming: boolean;
  onNamed: (kind: CardKind) => void;
  onNope: () => void;
  onPass: () => void;
  onFavor: (cardId: number) => void;
  onDefuse: () => void;
  onInsert: (index: number) => void;
  onAckPeek: () => void;
  onCancelPick: () => void;
};

function inspectKindLabel(kind: CardKind) {
  const header = CARD_HEADER[kind].kind;
  return header === "COMBO" ? "Cat card" : `${header[0]}${header.slice(1).toLowerCase()} card`;
}

const NAMEABLE: CardKind[] = [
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

export function Prompt(props: Props) {
  const { view } = props;
  const [favorPick, setFavorPick] = useState<number | null>(null);
  const [slot, setSlot] = useState(0);
  // Both picks outlive the prompt they were made for, so drop them when a new prompt opens.
  const promptType = view.prompt?.type;
  useEffect(() => {
    setFavorPick(null);
    setSlot(0);
  }, [promptType]);

  if (props.naming) {
    return (
      <div className="overlay">
        <div className="panel">
          <h2>NAME A CARD</h2>
          <p className="sub">If they have it, you take it.</p>
          <div className="name-grid">
            {NAMEABLE.map((kind) => (
              <button key={kind} className="name-card" onClick={() => props.onNamed(kind)}>
                <CardFace kind={kind} />
                <span>{TITLES[kind]}</span>
              </button>
            ))}
          </div>
          <div className="panel-actions">
            <button className="btn" onClick={props.onCancelPick}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  const prompt = view.prompt;
  if (!prompt) return null;

  if (prompt.type === "wait") {
    return (
      <div className="overlay">
        <div className="panel center">
          <h2>HOLD ON</h2>
          <p className="sub">{prompt.message}</p>
        </div>
      </div>
    );
  }

  if (prompt.type === "nope") {
    return (
      <div className="overlay">
        <div className="panel center">
          <h2>
            {prompt.by.toUpperCase()} PLAYED {prompt.play.toUpperCase()}.
          </h2>
          <p className="sub">You can Nope this action.</p>
          <div className="prompt-card" style={{ width: 150 }}>
            <CardFace kind={view.discardTop ?? "nope"} />
          </div>
          <div className="panel-actions">
            <button className="btn danger" onClick={props.onNope}>
              Play Nope
            </button>
            <button className="btn ghost" onClick={props.onPass}>
              Pass
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (prompt.type === "favor") {
    return (
      <div className="overlay">
        <div className="panel center">
          <h2>{prompt.from.toUpperCase()} WANTS A FAVOR.</h2>
          <p className="sub">Choose one card to give.</p>
          <div className="favor-row">
            {view.hand.map((card) => (
              <button
                key={card.id}
                className={`favor-pick ${favorPick === card.id ? "selected" : ""}`}
                onClick={() => setFavorPick(card.id)}
              >
                <CardFace kind={card.kind} title={card.title} />
              </button>
            ))}
          </div>
          <div className="panel-actions">
            <button className="btn primary" disabled={favorPick == null} onClick={() => favorPick != null && props.onFavor(favorPick)}>
              Give Card
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (prompt.type === "defuse") {
    return (
      <div className="overlay">
        <div className="panel center">
          <span className="badge">FUSE BURNING</span>
          <h2>YOU DREW AN EXPLODING KITTEN!</h2>
          <p className="sub">Play a Defuse card immediately or you are out of the match.</p>
          <div className="prompt-card" style={{ width: 180 }}>
            <CardFace kind="explodingKitten" blurb="short" />
          </div>
          <div className="panel-actions">
            <button className="btn safe" onClick={props.onDefuse}>
              Play Defuse Now
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (prompt.type === "insert") {
    const max = Math.max(prompt.slots - 1, 0);
    return (
      <div className="overlay">
        <div className="panel insert-panel center">
          <span className="badge">SECRET · ONLY YOU CAN SEE THIS</span>
          <h2>HIDE THE EXPLODING KITTEN</h2>
          <p className="sub">Choose where to slip it back into the draw pile.</p>
          <div className="prompt-card" style={{ width: 140 }}>
            <CardFace kind="explodingKitten" blurb="short" />
          </div>
          <div className="slot-row">
            <button className={slot === 0 ? "active" : ""} onClick={() => setSlot(0)}>
              Top
            </button>
            <button className={slot === Math.min(1, max) ? "active" : ""} onClick={() => setSlot(Math.min(1, max))}>
              2nd
            </button>
            <button className={slot === Math.min(3, max) ? "active" : ""} onClick={() => setSlot(Math.min(3, max))}>
              4th
            </button>
            <button className={slot === max ? "active" : ""} onClick={() => setSlot(max)}>
              Bottom
            </button>
          </div>
          <input
            className="depth"
            type="range"
            min={0}
            max={max}
            value={Math.min(slot, max)}
            onChange={(event) => setSlot(Number(event.target.value))}
          />
          <p className="muted">
            Position {slot + 1} of {prompt.slots}
          </p>
          <div className="panel-actions">
            <button className="btn primary" onClick={() => props.onInsert(slot)}>
              Confirm Secret Placement
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (prompt.type === "seeFuture") {
    const cards = view.peek ?? [];
    return (
      <div className="overlay">
        <div className="panel center">
          <h2 style={{ color: "var(--warning)" }}>SEE THE FUTURE</h2>
          <p className="sub">Only you can see these cards.</p>
          <div className="future-row">
            {cards.map((kind, index) => (
              <div className="future-card" key={`${kind}-${index}`}>
                <small>{index === 0 ? "1 NEXT DRAW" : index === 1 ? "2 SECOND" : "3 THIRD"}</small>
                <CardFace kind={kind} />
              </div>
            ))}
          </div>
          <div className="panel-actions">
            <button className="btn primary" onClick={props.onAckPeek}>
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export function inspectCard(kind: CardKind, title: string, playable: boolean, onClose: () => void, onPlay?: () => void) {
  return (
    <div className="overlay" onClick={onClose}>
      <button className="icon-btn close-x" type="button" aria-label="Close" onClick={onClose}>
        ×
      </button>
      <div className="inspect" onClick={(event) => event.stopPropagation()}>
        <CardFace kind={kind} title={title} blurb="full" badge />
        <div>
          <p className="kicker">{inspectKindLabel(kind)}</p>
          <h2>{title.toUpperCase()}</h2>
          <p className="muted">{ABILITIES[kind]}</p>
          <p className="muted">{playable ? "Playable now — it is your turn." : "Study the card, then get back to the table."}</p>
          {playable && onPlay ? (
            <button className="btn primary" onClick={onPlay}>
              Play {title}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export type { PublicPlayer };
