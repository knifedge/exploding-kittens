import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  clearSession,
  loadSession,
  saveSession,
  wsUrl,
  type CardKind,
  type GameView,
  type View,
} from "./net/client";
import { CardGuide } from "./ui/CardGuide";
import { DrawReveal } from "./ui/DrawReveal";
import { GameOver } from "./ui/GameOver";
import { Hand } from "./ui/Hand";
import { Home } from "./ui/Home";
import { Lobby } from "./ui/Lobby";
import { Prompt } from "./ui/Prompt";
import { Table } from "./ui/Table";
import { avatarFor } from "./ui/avatars";
import "./styles.css";

const CATS = new Set<CardKind>([
  "tacocat",
  "cattermelon",
  "potatoCat",
  "beardCat",
  "rainbowRalphingCat",
]);

function isRestoreError(message: string) {
  return (
    message.includes("seat") ||
    message.includes("No game uses that code") ||
    message.includes("not in that game")
  );
}

export default function App() {
  const socketRef = useRef<WebSocket | null>(null);
  const seatedRef = useRef(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [rejoining, setRejoining] = useState(() => Boolean(loadSession()));
  const [selected, setSelected] = useState<number[]>([]);
  const [pickingTarget, setPickingTarget] = useState(false);
  const [naming, setNaming] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [dismissedDrawId, setDismissedDrawId] = useState<number | null>(null);

  useEffect(() => {
    const socket = new WebSocket(wsUrl());
    socketRef.current = socket;
    socket.onopen = () => {
      setError(null);
      const session = loadSession();
      if (session) {
        setRejoining(true);
        socket.send(JSON.stringify({ type: "reconnect", code: session.code, token: session.token }));
      } else {
        setRejoining(false);
      }
    };
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data as string) as {
        type: string;
        message?: string;
        playerId?: string;
        player_id?: string;
        token?: string;
        code?: string;
        view?: View;
      };
      const playerId = message.playerId ?? message.player_id;
      if (message.type === "error") {
        const text = message.message ?? "Something went wrong.";
        setError(text);
        if (isRestoreError(text)) {
          clearSession();
          seatedRef.current = false;
          setView(null);
          setRejoining(false);
        }
        return;
      }
      if (message.type === "welcome" && playerId && message.token && message.code) {
        seatedRef.current = true;
        setRejoining(false);
        if (message.view?.status !== "gameOver") {
          saveSession({ playerId, token: message.token, code: message.code });
        } else {
          clearSession();
        }
      }
      if (message.view && (seatedRef.current || message.type === "welcome")) {
        setError(null);
        setView(message.view);
        setRejoining(false);
        setSelected([]);
        setPickingTarget(false);
        setNaming(false);
        setPendingTarget(null);
        if (message.view.status === "gameOver") {
          clearSession();
        }
      }
    };
    socket.onclose = () => {
      if (socketRef.current === socket) {
        setError("Disconnected. Refresh to reconnect.");
        setRejoining(false);
      }
    };
    return () => {
      if (socketRef.current === socket) socketRef.current = null;
      socket.close();
    };
  }, []);

  const send = (payload: object) => {
    socketRef.current?.send(JSON.stringify(payload));
  };

  const goHome = () => {
    if (seatedRef.current) send({ type: "leave" });
    seatedRef.current = false;
    clearSession();
    setView(null);
    setShowGuide(false);
    setDismissedDrawId(null);
    setError(null);
    setRejoining(false);
  };

  const game = view && view.status !== "lobby" ? (view as GameView) : null;
  const drawnCard = useMemo(() => {
    if (!game?.lastDrawn) return null;
    if (game.lastDrawnId != null) {
      return game.hand.find((card) => card.id === game.lastDrawnId) ?? null;
    }
    return [...game.hand].reverse().find((card) => card.kind === game.lastDrawn) ?? null;
  }, [game]);

  useEffect(() => {
    if (!game?.lastDrawn) setDismissedDrawId(null);
  }, [game?.lastDrawn]);

  const revealing = Boolean(drawnCard && dismissedDrawId !== drawnCard.id && !game?.prompt);
  const visibleHand = useMemo(() => {
    if (!game) return [];
    if (revealing && drawnCard) return game.hand.filter((card) => card.id !== drawnCard.id);
    return game.hand;
  }, [game, revealing, drawnCard]);

  const selectedCards = useMemo(
    () => visibleHand.filter((card) => selected.includes(card.id)),
    [visibleHand, selected],
  );

  const playSelected = (targetId?: string, named?: CardKind) => {
    if (!game) return;
    send({
      type: "play",
      cardIds: selected,
      targetId,
      named,
    });
  };

  const onPlay = () => {
    if (!game || selectedCards.length === 0) return;
    const kinds = new Set(selectedCards.map((card) => card.kind));
    const needsTarget =
      selectedCards.length > 1 || selectedCards[0]?.kind === "favor";
    if (selectedCards.length === 1 && CATS.has(selectedCards[0].kind)) {
      setError("A single cat card cannot be played.");
      return;
    }
    if (selectedCards.length > 1 && kinds.size !== 1) {
      setError("Those cards do not match.");
      return;
    }
    if (needsTarget) {
      setPickingTarget(true);
      return;
    }
    playSelected();
  };

  const canAct = Boolean(game && game.yourTurn && game.phase === "play" && !game.prompt && !revealing);
  const targets = game?.players.filter((player) => player.alive && player.id !== game.you) ?? [];

  return (
    <AnimatePresence mode="wait">
      {showGuide ? (
        <motion.div key="guide" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <CardGuide
            onClose={() => setShowGuide(false)}
            tableEnabled={Boolean(game && game.status === "playing")}
          />
        </motion.div>
      ) : rejoining && !view ? (
        <motion.div key="rejoin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Home
            name={name}
            code={code}
            error={error}
            rejoining
            onName={setName}
            onCode={setCode}
            onCreate={() => send({ type: "create", name })}
            onJoin={() => send({ type: "join", code, name })}
            onGuide={() => setShowGuide(true)}
          />
        </motion.div>
      ) : !view ? (
        <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Home
            name={name}
            code={code}
            error={error}
            onName={setName}
            onCode={setCode}
            onCreate={() => send({ type: "create", name })}
            onJoin={() => send({ type: "join", code, name })}
            onGuide={() => setShowGuide(true)}
          />
        </motion.div>
      ) : view.status === "lobby" ? (
        <motion.div key="lobby" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Lobby
            view={view}
            error={error}
            onFaster={(faster) => send({ type: "setFaster", faster })}
            onStart={() => send({ type: "start" })}
            onLeave={goHome}
            onGuide={() => setShowGuide(true)}
          />
        </motion.div>
      ) : view.status === "gameOver" ? (
        <motion.div key="over" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <GameOver view={view} onLobby={goHome} onPlayAgain={goHome} />
        </motion.div>
      ) : (
        <motion.div
          key="play"
          className="play-shell"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <Table
            view={view}
            canAct={canAct}
            onDraw={() => send({ type: "draw" })}
            onGuide={() => setShowGuide(true)}
            onLeave={goHome}
          />
          <section className="hand-tray" aria-label="Your hand">
            <div className="hand-head">
              <div className="profile">
                <img className="avatar xs" src={avatarFor(view.you)} alt="" />
                <span>Your Hand ({visibleHand.length})</span>
              </div>
              <motion.button
                className="btn gold"
                disabled={!canAct || selected.length === 0}
                onClick={onPlay}
                whileTap={canAct && selected.length > 0 ? { scale: 0.97 } : undefined}
              >
                Play Selected
              </motion.button>
            </div>
            <Hand
              cards={visibleHand}
              selected={selected}
              onToggle={(id) =>
                setSelected((current) =>
                  current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
                )
              }
            />
            {error ? <p className="error">{error}</p> : null}
          </section>
          <Prompt
            view={view}
            targets={targets}
            pickingTarget={pickingTarget}
            naming={naming}
            onCancelPick={() => {
              setPickingTarget(false);
              setNaming(false);
              setPendingTarget(null);
            }}
            onTarget={(id) => {
              if (selectedCards.length === 3) {
                setPendingTarget(id);
                setPickingTarget(false);
                setNaming(true);
                return;
              }
              setPickingTarget(false);
              playSelected(id);
            }}
            onNamed={(kind) => {
              setNaming(false);
              playSelected(pendingTarget ?? undefined, kind);
            }}
            onNope={() => send({ type: "nope" })}
            onPass={() => send({ type: "passNope" })}
            onFavor={(cardId) => send({ type: "favorGive", cardId })}
            onDefuse={() => send({ type: "defuse" })}
            onInsert={(index) => send({ type: "insert", index })}
            onAckPeek={() => send({ type: "ackPeek" })}
          />
          <DrawReveal
            card={revealing ? drawnCard : null}
            onClose={() => {
              if (drawnCard) setDismissedDrawId(drawnCard.id);
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
