import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from "react";
import type { CardKind } from "../net/client";
import { CardFace } from "./CardFace";
import type { Viewport } from "./usePortrait";

export type TableMode = "menu" | "create" | "join" | "lobby" | "play";

export type StageHandCard = {
  id: number;
  kind: CardKind;
};

type Props = {
  mode: TableMode;
  viewport: Viewport;
  hand: StageHandCard[];
  selected: number[];
  drawCount: number;
  discardTop: CardKind | null;
  discardTitle: string | null;
  interactive: boolean;
  canDraw: boolean;
  reducedMotion: boolean;
  onSelectCard?: (id: number) => void;
  onInspectCard?: (id: number) => void;
  onDraw?: () => void;
};

const MAX_TILT = 10;
const TILT_PER_CARD = 5;

/** Mean index of the selected cards, or null when nothing is selected. */
export function selectionCenter(hand: { id: number }[], selected: number[]) {
  const picks = hand.flatMap((card, index) => (selected.includes(card.id) ? [index] : []));
  return picks.length ? picks.reduce((sum, index) => sum + index, 0) / picks.length : null;
}

/** Card width and the width the fan may use, in px. Mirrors --card and --hand-w in table.css. */
function handMetrics({ frame, width, height }: Viewport) {
  if (frame === "portrait") {
    const u = Math.min(width / 390, height / 800);
    return { card: 96 * u, handW: width - 20 * u, halfW: width / 2 };
  }
  if (frame === "short") {
    const u = Math.min(width / 760, height / 390);
    return { card: 86 * u, handW: width - 340 * u, halfW: width / 2 - 140 * u };
  }
  const u = Math.min(width / 1200, height / 810);
  return { card: 145 * u, handW: width - 460 * u, halfW: width / 2 - 200 * u };
}

/** Wheel radius as a multiple of the card width. Matches --radius in table.css. */
const WHEEL_RADIUS = 3.2;
/** Arc between neighbouring cards on the wheel, as a share of the card width. */
const WHEEL_GAP = 0.5;
const WHEEL_STEP_DEG = (WHEEL_GAP / WHEEL_RADIUS) * (180 / Math.PI);

/** True once the flat fan would hide too much of each card to read its title. */
export function usesWheel(count: number, viewport: Viewport) {
  if (count < 2) return false;
  const { card, handW } = handMetrics(viewport);
  return (handW - card) / (count - 1) < card * 0.45;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function TableStage({
  mode,
  viewport,
  hand,
  selected,
  drawCount,
  discardTop,
  discardTitle,
  interactive,
  canDraw,
  reducedMotion,
  onSelectCard,
  onInspectCard,
  onDraw,
}: Props) {
  const { frame } = viewport;
  const portrait = frame === "portrait";
  const mid = (hand.length - 1) / 2;
  const tilt = mid > 0 ? Math.min(TILT_PER_CARD, MAX_TILT / mid) : 0;
  const center = selectionCenter(hand, selected);
  const wheel = usesWheel(hand.length, viewport);
  const picks = hand.filter((card) => selected.includes(card.id));
  const backLabel = portrait ? (canDraw ? "DRAW" : "KITTY") : frame === "short" ? "BK" : "BOOMKITTY";

  const { card: cardPx, halfW } = handMetrics(viewport);
  const radiusPx = cardPx * WHEEL_RADIUS;
  const maxDeg = Math.min(40, Math.asin(clamp(halfW / radiusPx, 0, 1)) * (180 / Math.PI));
  const pxPerCard = cardPx * WHEEL_GAP;
  const last = Math.max(hand.length - 1, 0);

  const [focus, setFocus] = useState(mid);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const wheelIdle = useRef<number | undefined>(undefined);

  useEffect(() => {
    setFocus((value) => clamp(value, 0, last));
  }, [last]);

  useEffect(() => {
    if (wheel) setFocus(last / 2);
  }, [wheel]);

  // Spin the most recently picked card to the middle so it lifts straight up.
  const lastPick = selected.at(-1);
  useEffect(() => {
    if (!wheel || lastPick == null) return;
    const index = hand.findIndex((card) => card.id === lastPick);
    if (index >= 0) setFocus(index);
    // Only re-centre when the pick changes, not on every hand update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wheel, lastPick]);

  useEffect(() => () => window.clearTimeout(wheelIdle.current), []);

  const onPointerDown = (event: ReactPointerEvent) => {
    if (!wheel || !interactive || event.button !== 0) return;
    drag.current = { x: event.clientX, start: focus, moved: false };
    const move = (next: PointerEvent) => {
      const state = drag.current;
      if (!state) return;
      const dx = next.clientX - state.x;
      if (!state.moved && Math.abs(dx) < 6) return;
      if (!state.moved) {
        state.moved = true;
        setDragging(true);
      }
      setFocus(clamp(state.start - dx / pxPerCard, -0.45, last + 0.45));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (drag.current?.moved) {
        swallowClick.current = true;
        window.setTimeout(() => (swallowClick.current = false), 0);
      }
      drag.current = null;
      setDragging(false);
      setFocus((value) => clamp(Math.round(value), 0, last));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const onWheel = (event: ReactWheelEvent) => {
    if (!wheel) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    setFocus((value) => clamp(value + delta / (pxPerCard * 2), -0.45, last + 0.45));
    window.clearTimeout(wheelIdle.current);
    wheelIdle.current = window.setTimeout(() => setFocus((value) => clamp(Math.round(value), 0, last)), 140);
  };

  const wheelStyle = (index: number): CSSProperties => {
    const angle = (index - focus) * WHEEL_STEP_DEG;
    const beyond = Math.abs(angle) - maxDeg;
    return {
      "--angle": `${angle}deg`,
      opacity: clamp(1 - beyond / WHEEL_STEP_DEG, 0, 1),
      pointerEvents: beyond > WHEEL_STEP_DEG * 0.5 ? "none" : undefined,
      zIndex: selected.includes(hand[index].id) ? 60 : index + 1,
    } as CSSProperties;
  };

  const cardStyle = (id: number, index: number): CSSProperties => {
    if (wheel) return wheelStyle(index);
    const offset = index - mid;
    const rotation = offset * tilt;
    const pick = picks.findIndex((card) => card.id === id);
    return {
      "--offset": offset,
      "--rot": `${rotation}deg`,
      "--sag": (rotation / MAX_TILT) ** 2,
      "--push": center == null ? 0 : Math.sign(index - center),
      "--pick": pick - (picks.length - 1) / 2,
      zIndex: pick >= 0 ? 40 + pick : index + 1,
    } as CSSProperties;
  };

  return (
    <div className={`table-stage mode-${mode} ${reducedMotion ? "reduced" : ""}`}>
      {mode === "menu" ? (
        <div className="menu-cards" aria-hidden="true">
          <div className="float-card back-left">
            <CardFace back />
          </div>
          <div className="float-card back-right">
            <CardFace back />
          </div>
          <div className="float-card defuse">
            <CardFace kind="defuse" />
          </div>
          <div className="float-card attack">
            <CardFace kind="attack" />
          </div>
          <div className="float-card nope">
            <CardFace kind="nope" />
          </div>
          <div className="float-card hero">
            <CardFace kind="explodingKitten" blurb="short" />
          </div>
        </div>
      ) : null}

      {mode === "create" ? (
        <div className="side-cards" aria-hidden="true">
          <div className="float-card create-a">
            <CardFace kind="defuse" />
          </div>
          <div className="float-card create-b">
            <CardFace back label="" />
          </div>
        </div>
      ) : null}

      {mode === "join" && !portrait ? (
        <div className="side-cards" aria-hidden="true">
          <div className="join-peek">
            <span className="join-avatar" />
            <CardFace back />
          </div>
        </div>
      ) : null}

      {mode === "lobby" || mode === "play" ? <div className="felt-table" /> : null}
      {mode === "play" ? <div className="felt-vignette" /> : null}

      {mode === "play" ? (
        <>
          <div className={`table-piles ${center == null ? "" : "quiet"}`}>
            <div className="pile">
              <button
                className={`draw-pile ${canDraw && center == null ? "ready" : ""}`}
                type="button"
                disabled={!interactive || !canDraw}
                onClick={() => canDraw && onDraw?.()}
                aria-label={`Draw a card, ${drawCount} left`}
              >
                <CardFace back label={backLabel} />
              </button>
              <div className="pile-label">
                <small className={canDraw ? "hot" : ""}>{canDraw && !portrait ? "TAP TO DRAW" : "DRAW PILE"}</small>
                <strong>
                  {drawCount}
                  <span> CARDS</span>
                </strong>
              </div>
            </div>
            <div className="pile">
              <div className="discard-pile">
                {discardTop ? <CardFace kind={discardTop} /> : <div className="discard-empty" />}
              </div>
              <div className="pile-label">
                <small>DISCARD</small>
                <strong className="discard-name">{discardTitle ? discardTitle.toUpperCase() : "EMPTY"}</strong>
              </div>
            </div>
          </div>

          {wheel && center == null ? (
            <p className="hand-swipe">
              Drag to spin · {Math.round(clamp(focus, 0, last)) + 1} / {hand.length}
            </p>
          ) : null}

          <div
            className={`hand ${wheel ? "wheel" : ""} ${dragging ? "dragging" : ""}`}
            aria-label="Your hand"
            onPointerDown={onPointerDown}
            onWheel={onWheel}
          >
            <div className="hand-track">
              {hand.map((card, index) => {
                const isSelected = selected.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    className={`hand-card ${isSelected ? "selected" : ""}`}
                    style={cardStyle(card.id, index)}
                    disabled={!interactive}
                    aria-pressed={isSelected}
                    onClick={() => {
                      if (swallowClick.current) return;
                      onSelectCard?.(card.id);
                    }}
                    onDoubleClick={() => onInspectCard?.(card.id)}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      onInspectCard?.(card.id);
                    }}
                  >
                    <CardFace kind={card.kind} blurb={isSelected ? "short" : undefined} badge={isSelected} />
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
