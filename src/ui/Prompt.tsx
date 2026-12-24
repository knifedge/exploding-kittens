import type { CardKind, CardView, GameView, PublicPlayer } from "../net/client";
import { TITLES } from "../net/client";

type Props = {
  view: GameView;
  targets: PublicPlayer[];
  naming: boolean;
  pickingTarget: boolean;
  onTarget: (id: string) => void;
  onNamed: (kind: CardKind) => void;
  onNope: () => void;
  onPass: () => void;
  onFavor: (cardId: number) => void;
  onDefuse: () => void;
  onInsert: (index: number) => void;
  onAckPeek: () => void;
  onCancelPick: () => void;
};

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
  if (props.pickingTarget) {
    return (
      <div className="sheet">
        <h3>Choose a player</h3>
        {props.targets.map((player) => (
          <button key={player.id} onClick={() => props.onTarget(player.id)}>
            {player.name}
          </button>
        ))}
        <button onClick={props.onCancelPick}>Cancel</button>
      </div>
    );
  }
  if (props.naming) {
    return (
      <div className="sheet">
        <h3>Name a card</h3>
        <div className="name-grid">
          {NAMEABLE.map((kind) => (
            <button key={kind} onClick={() => props.onNamed(kind)}>
              {TITLES[kind]}
            </button>
          ))}
        </div>
        <button onClick={props.onCancelPick}>Cancel</button>
      </div>
    );
  }
  const prompt = view.prompt;
  if (!prompt) return null;
  if (prompt.type === "wait") {
    return (
      <div className="sheet">
        <p>{prompt.message}</p>
      </div>
    );
  }
  if (prompt.type === "nope") {
    return (
      <div className="sheet">
        <h3>
          {prompt.by} played {prompt.play}
        </h3>
        <button className="primary" onClick={props.onNope}>
          Nope
        </button>
        <button onClick={props.onPass}>Pass</button>
      </div>
    );
  }
  if (prompt.type === "favor") {
    return (
      <div className="sheet">
        <h3>{prompt.from} wants a card</h3>
        {view.hand.map((card: CardView) => (
          <button key={card.id} onClick={() => props.onFavor(card.id)}>
            Give {card.title}
          </button>
        ))}
      </div>
    );
  }
  if (prompt.type === "defuse") {
    return (
      <div className="sheet">
        <h3>You drew an Exploding Kitten</h3>
        <button className="primary" onClick={props.onDefuse}>
          Defuse
        </button>
      </div>
    );
  }
  if (prompt.type === "insert") {
    return (
      <div className="sheet">
        <h3>Put the kitten back</h3>
        <p>Only you see this position.</p>
        <div className="name-grid">
          {Array.from({ length: prompt.slots }, (_, index) => (
            <button key={index} onClick={() => props.onInsert(index)}>
              {index === 0 ? "Top" : index === prompt.slots - 1 ? "Bottom" : `Position ${index + 1}`}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (prompt.type === "seeFuture") {
    return (
      <div className="sheet">
        <h3>Top of the draw pile</h3>
        <ol>
          {(view.peek ?? []).map((kind, index) => (
            <li key={`${kind}-${index}`}>{TITLES[kind]}</li>
          ))}
        </ol>
        <button className="primary" onClick={props.onAckPeek}>
          Continue
        </button>
      </div>
    );
  }
  return null;
}
