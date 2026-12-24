import { useEffect, useMemo, useRef, useState } from "react";
import {
  clearSession,
  loadSession,
  saveSession,
  wsUrl,
  type CardKind,
  type GameView,
  type View,
} from "./net/client";
import { GameOver } from "./ui/GameOver";
import { Hand } from "./ui/Hand";
import { Home } from "./ui/Home";
import { Lobby } from "./ui/Lobby";
import { Prompt } from "./ui/Prompt";
import { Table } from "./ui/Table";
import "./styles.css";

const CATS = new Set<CardKind>([
  "tacocat",
  "cattermelon",
  "potatoCat",
  "beardCat",
  "rainbowRalphingCat",
]);

export default function App() {
  const socketRef = useRef<WebSocket | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [pickingTarget, setPickingTarget] = useState(false);
  const [naming, setNaming] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);

  useEffect(() => {
    const socket = new WebSocket(wsUrl());
    socketRef.current = socket;
    socket.onopen = () => {
      const session = loadSession();
      if (session) {
        socket.send(JSON.stringify({ type: "reconnect", code: session.code, token: session.token }));
      }
    };
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data as string) as {
        type: string;
        message?: string;
        playerId?: string;
        token?: string;
        code?: string;
        view?: View;
      };
      if (message.type === "error") {
        setError(message.message ?? "Something went wrong.");
        if ((message.message ?? "").includes("seat")) clearSession();
        return;
      }
      if (message.type === "welcome" && message.playerId && message.token && message.code) {
        saveSession({ playerId: message.playerId, token: message.token, code: message.code });
      }
      if (message.view) {
        setError(null);
        setView(message.view);
        setSelected([]);
        setPickingTarget(false);
        setNaming(false);
        setPendingTarget(null);
      }
    };
    socket.onclose = () => setError("Disconnected. Refresh to reconnect.");
    return () => socket.close();
  }, []);

  const send = (payload: object) => {
    socketRef.current?.send(JSON.stringify(payload));
  };

  const game = view && view.status !== "lobby" ? (view as GameView) : null;
  const selectedCards = useMemo(
    () => game?.hand.filter((card) => selected.includes(card.id)) ?? [],
    [game, selected],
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

  if (!view) {
    return (
      <Home
        name={name}
        code={code}
        error={error}
        onName={setName}
        onCode={setCode}
        onCreate={() => send({ type: "create", name })}
        onJoin={() => send({ type: "join", code, name })}
      />
    );
  }

  if (view.status === "lobby") {
    return (
      <Lobby
        view={view}
        error={error}
        onFaster={(faster) => send({ type: "setFaster", faster })}
        onStart={() => send({ type: "start" })}
      />
    );
  }

  if (view.status === "gameOver") {
    return <GameOver winner={view.winnerName ?? "Someone"} youWon={view.winnerName === view.players.find((p) => p.id === view.you)?.name} />;
  }

  const canAct = view.yourTurn && view.phase === "play" && !view.prompt;
  const targets = view.players.filter((player) => player.alive && player.id !== view.you);

  return (
    <main className="play">
      <Table view={view} />
      <Hand
        cards={view.hand}
        selected={selected}
        enabled={canAct}
        onToggle={(id) =>
          setSelected((current) =>
            current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
          )
        }
      />
      <div className="actions">
        <button className="primary" disabled={!canAct || selected.length === 0} onClick={onPlay}>
          Play
        </button>
        <button disabled={!canAct} onClick={() => send({ type: "draw" })}>
          Draw
        </button>
      </div>
      {error ? <p className="error">{error}</p> : null}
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
    </main>
  );
}
