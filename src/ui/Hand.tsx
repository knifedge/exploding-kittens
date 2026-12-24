import type { CardView } from "../net/client";

type Props = {
  cards: CardView[];
  selected: number[];
  enabled: boolean;
  onToggle: (id: number) => void;
};

export function Hand({ cards, selected, enabled, onToggle }: Props) {
  return (
    <div className="hand" aria-label="Your hand">
      {cards.map((card) => (
        <button
          key={card.id}
          className={`card kind-${card.kind} ${selected.includes(card.id) ? "selected" : ""}`}
          disabled={!enabled}
          onClick={() => onToggle(card.id)}
        >
          <span>{card.title}</span>
        </button>
      ))}
    </div>
  );
}
