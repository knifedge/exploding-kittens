import type { CSSProperties } from "react";
import type { GameView, PublicPlayer } from "../net/client";
import { avatarFor, type AvatarId } from "./avatars";
import { CardFace } from "./CardFace";
import { EventText } from "./EventText";
import { Icon } from "./Icon";
import type { Frame } from "./usePortrait";

type Props = {
  view: GameView;
  avatar: AvatarId;
  frame: Frame;
  canAct: boolean;
  selectedCount: number;
  selectedTitle: string | null;
  pickingTarget: boolean;
  error: string | null;
  onDraw: () => void;
  onPlay: () => void;
  onInspect: () => void;
  onClear: () => void;
  onCancelTarget: () => void;
  onGuide: () => void;
  onHistory: () => void;
  onSettings: () => void;
  onTarget: (id: string) => void;
};

/**
 * Seat centres taken from the Stitch frames. `x` is a percentage of the width and `y` is in
 * design pixels. A "row" puts the name beside the avatar, "stack" puts name and count under it
 * on one line, and "side" is the narrow column used at the left and right of the felt.
 */
type Seat = { x: number; y: number; shape: "row" | "stack" | "side"; tilt?: number };

const SEATS: Record<Frame, Record<number, Seat[]>> = {
  landscape: {
    1: [{ x: 50, y: 117, shape: "row" }],
    2: [
      { x: 25, y: 132, shape: "row", tilt: 14 },
      { x: 75, y: 132, shape: "row", tilt: -14 },
    ],
    3: [
      { x: 10.4, y: 320, shape: "side" },
      { x: 50, y: 117, shape: "row" },
      { x: 89.6, y: 320, shape: "side" },
    ],
    4: [
      { x: 10.4, y: 320, shape: "side" },
      { x: 30.5, y: 112, shape: "row" },
      { x: 69.5, y: 112, shape: "row" },
      { x: 89.6, y: 320, shape: "side" },
    ],
  },
  short: {
    1: [{ x: 50, y: 62, shape: "row" }],
    2: [
      { x: 29, y: 58, shape: "row" },
      { x: 71, y: 58, shape: "row" },
    ],
    3: [
      { x: 8.5, y: 165, shape: "side" },
      { x: 50, y: 62, shape: "row" },
      { x: 91.5, y: 165, shape: "side" },
    ],
    4: [
      { x: 8.5, y: 165, shape: "side" },
      { x: 29, y: 58, shape: "row" },
      { x: 71, y: 58, shape: "row" },
      { x: 91.5, y: 165, shape: "side" },
    ],
  },
  portrait: {
    1: [{ x: 50, y: 112, shape: "stack" }],
    2: [
      { x: 25, y: 112, shape: "stack" },
      { x: 75, y: 112, shape: "stack" },
    ],
    3: [
      { x: 14.4, y: 192, shape: "side" },
      { x: 50, y: 88, shape: "row" },
      { x: 85.6, y: 192, shape: "side" },
    ],
    4: [
      { x: 13, y: 196, shape: "side" },
      { x: 28.2, y: 88, shape: "row" },
      { x: 71.8, y: 88, shape: "row" },
      { x: 87, y: 196, shape: "side" },
    ],
  },
};

function fanSize(count: number, opponents: number, shape: Seat["shape"], frame: Frame) {
  if (shape === "side") return frame === "landscape" ? Math.min(count, 3) : 0;
  return Math.min(count, frame === "short" ? 3 : opponents === 1 ? 6 : 4);
}

function BackFan({ count }: { count: number }) {
  return (
    <span className="back-fan" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span className="back-fan-card" key={index} style={{ "--rot": `${(index - (count - 1) / 2) * 4}deg` } as CSSProperties}>
          <CardFace back label={index === count - 1 ? "BK" : ""} />
        </span>
      ))}
    </span>
  );
}

/** Opponents in turn order, starting with whoever plays after you. */
function opponentsAfter(players: PublicPlayer[], you: string) {
  const index = players.findIndex((player) => player.id === you);
  return [...players.slice(index + 1), ...players.slice(0, Math.max(index, 0))];
}

export function PlayHud({
  view,
  avatar,
  frame,
  canAct,
  selectedCount,
  selectedTitle,
  pickingTarget,
  error,
  onDraw,
  onPlay,
  onInspect,
  onClear,
  onCancelTarget,
  onGuide,
  onHistory,
  onSettings,
  onTarget,
}: Props) {
  const portrait = frame === "portrait";
  const you = view.players.find((player) => player.id === view.you);
  const current = view.players.find((player) => player.id === view.currentPlayerId);
  const opponents = opponentsAfter(view.players, view.you);
  const seats = SEATS[frame][opponents.length] ?? SEATS[frame][4];
  const event = view.notice ?? view.log.at(-1) ?? "";
  const turnLabel = view.yourTurn ? "YOUR TURN" : `${(current?.name ?? "SOMEONE").toUpperCase()}'S TURN`;
  const playLabel = `Play ${selectedCount > 1 ? `${selectedCount} Cards` : (selectedTitle ?? "Card")}`;
  const selecting = selectedCount > 0;

  const seatCount = (player: PublicPlayer, shape: Seat["shape"]) => {
    if (!player.alive) return "OUT";
    if (portrait && player.id === view.currentPlayerId) return `${player.handCount} · TURN`;
    if (frame === "landscape" || shape === "stack") return `${player.handCount} ${player.handCount === 1 ? "CARD" : "CARDS"}`;
    return `${player.handCount}`;
  };

  return (
    <section className="play-screen">
      <header className="play-top">
        <div className="brand-lockup">
          <span className="wordmark">
            BOOM<span>KITTY</span>
          </span>
          <span className="room-chip">
            <i />
            {view.code}
          </span>
        </div>
        <div className="hud-tools">
          <button className="icon-btn" type="button" aria-label="Activity history" onClick={onHistory}>
            <Icon name="history" />
          </button>
          <button className="icon-btn" type="button" aria-label="Card guide" onClick={onGuide}>
            <Icon name="menu_book" />
          </button>
          <button className="icon-btn" type="button" aria-label="Settings" onClick={onSettings}>
            <Icon name="settings" />
          </button>
        </div>
      </header>

      <p className="event-line">
        <EventText text={event} names={view.players.map((player) => player.name)} />
      </p>

      <div className="seat-layer">
        {opponents.map((player, index) => {
          const seat = seats[index] ?? seats[0];
          const active = player.id === view.currentPlayerId;
          const fan = player.alive ? fanSize(player.handCount, opponents.length, seat.shape, frame) : 0;
          return (
            <div
              key={player.id}
              className={`player-seat ${seat.shape} ${seat.x > 50 ? "right" : ""} ${active ? "current" : ""} ${player.alive ? "" : "dead"}`}
              style={{ "--x": `${seat.x}%`, "--y": seat.y, "--tilt": `${seat.tilt ?? 0}deg` } as CSSProperties}
            >
              <span className="seat-id">
                <img className="avatar" src={avatarFor(player.id, view.you, avatar, view.players.map((seat) => seat.id))} alt="" />
                <span className="seat-text">
                  <strong>{player.name}</strong>
                  <small>{seatCount(player, seat.shape)}</small>
                </span>
              </span>
              {fan > 0 ? <BackFan count={fan} /> : null}
            </div>
          );
        })}
      </div>

      {pickingTarget ? (
        <div className="overlay" onClick={onCancelTarget}>
          <div className="panel target-panel" role="dialog" aria-labelledby="target-title" onClick={(event) => event.stopPropagation()}>
            <span className="badge">{selectedCount > 1 ? `${selectedCount}× ${selectedTitle ?? "Cat"}` : "Favor"}</span>
            <h2 id="target-title">{selectedCount > 1 ? "Who do you steal from?" : "Who owes you a favor?"}</h2>
            <p className="sub">
              {selectedCount === 3
                ? "Pick a player, then name the card you want. If they have it, it's yours."
                : selectedCount === 2
                  ? "Pick a player. You take one of their cards at random."
                  : "Pick a player. They choose a card to give you."}
            </p>
            <div className="target-list">
              {opponents.map((player) => (
                <button
                  key={player.id}
                  type="button"
                  className="target-row"
                  disabled={!player.alive || player.handCount === 0}
                  onClick={() => onTarget(player.id)}
                >
                  <img className="avatar" src={avatarFor(player.id, view.you, avatar, view.players.map((seat) => seat.id))} alt="" />
                  <strong>{player.name}</strong>
                  <small>{!player.alive ? "OUT" : player.handCount === 0 ? "NO CARDS" : `${player.handCount} ${player.handCount === 1 ? "CARD" : "CARDS"}`}</small>
                  <Icon name="chevron_right" />
                </button>
              ))}
            </div>
            <div className="panel-actions">
              <button className="btn ghost" type="button" onClick={onCancelTarget}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {selecting ? null : (
        <div className={`turn-banner ${view.yourTurn ? "yours" : ""}`}>
          <h2>{turnLabel}</h2>
          {view.turnsRemaining > 1 ? (
            <p className="turns-left">
              {view.turnsRemaining} <span>TURNS </span>LEFT
            </p>
          ) : view.yourTurn ? (
            <p className="turn-hint">Play any card or draw to end turn</p>
          ) : null}
        </div>
      )}

      {selecting && !pickingTarget ? (
        <div className="play-actions">
          <button className="btn primary play-btn" type="button" disabled={!canAct} onClick={onPlay}>
            {playLabel}
          </button>
          <button className="icon-btn boxed" type="button" aria-label="Inspect card" onClick={onInspect}>
            <Icon name="zoom_in" />
          </button>
          <button className="icon-btn boxed" type="button" aria-label="Clear selection" onClick={onClear}>
            <Icon name="close" />
          </button>
        </div>
      ) : null}

      {portrait && selecting ? null : (
        <div className={`you-chip ${view.yourTurn ? "current" : ""}`}>
          <img className="avatar" src={avatarFor(view.you, view.you, avatar)} alt="" />
          <div>
            <strong>
              <span className="you-name">{you?.name ?? "You"}</span>
              <span className="you-tag">YOU</span>
            </strong>
            <small>{portrait && view.yourTurn ? "YOUR TURN" : `${view.hand.length} ${view.hand.length === 1 ? "CARD" : "CARDS"}`}</small>
          </div>
        </div>
      )}

      {selecting ? null : (
        <button className="btn primary draw-btn" type="button" disabled={!canAct} onClick={onDraw}>
          {portrait && !canAct ? (
            "Waiting..."
          ) : (
            <>
              <Icon name="style" /> {frame === "short" ? "Draw" : "Draw Card"}
            </>
          )}
        </button>
      )}

      {error ? <p className="error-toast">{error}</p> : null}
    </section>
  );
}
