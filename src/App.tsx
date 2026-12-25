import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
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
import { CreateGame } from "./ui/CreateGame";
import { GameOver } from "./ui/GameOver";
import { Home } from "./ui/Home";
import { JoinGame } from "./ui/JoinGame";
import { Lobby } from "./ui/Lobby";
import { PlayHud } from "./ui/PlayHud";
import { inspectCard, Prompt } from "./ui/Prompt";
import { SettingsPanel } from "./ui/SettingsPanel";
import { selectionCenter, TableStage, usesWheel } from "./ui/TableStage";
import { EventText } from "./ui/EventText";
import { avatarFor, loadAvatarId, rememberAvatar, saveAvatarId, type AvatarId } from "./ui/avatars";
import { loadSettings, saveSettings, type Settings } from "./ui/settings";
import { useViewport } from "./ui/usePortrait";
import { CardFace } from "./ui/CardFace";
import "./styles.css";
import "./table.css";

const CATS = new Set<CardKind>(["tacocat", "cattermelon", "potatoCat", "beardCat", "rainbowRalphingCat"]);

function isRestoreError(message: string) {
  return message.includes("seat") || message.includes("No game uses that code") || message.includes("not in that game");
}

type Gate = "home" | "create" | "join";

export default function App() {
  const socketRef = useRef<WebSocket | null>(null);
  const seatedRef = useRef(false);
  const pendingFaster = useRef(false);
  const [gate, setGate] = useState<Gate>("home");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [avatar, setAvatar] = useState<AvatarId>(() => loadAvatarId());
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;
  const [fasterPref, setFasterPref] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [online, setOnline] = useState(false);
  const [rejoining, setRejoining] = useState(() => Boolean(loadSession()));
  const [selected, setSelected] = useState<number[]>([]);
  const [pickingTarget, setPickingTarget] = useState(false);
  const [naming, setNaming] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [inspectId, setInspectId] = useState<number | null>(null);
  const [dismissedDrawId, setDismissedDrawId] = useState<number | null>(null);
  const [eliminatedAck, setEliminatedAck] = useState(false);
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const viewport = useViewport();
  const portrait = viewport.frame === "portrait";

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    const socket = new WebSocket(wsUrl());
    socketRef.current = socket;
    socket.onopen = () => {
      setOnline(true);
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
        rememberAvatar(playerId, avatarRef.current);
        if (message.view?.status !== "gameOver") {
          saveSession({ playerId, token: message.token, code: message.code });
        } else {
          clearSession();
        }
        if (pendingFaster.current) {
          socket.send(JSON.stringify({ type: "setFaster", faster: true }));
          pendingFaster.current = false;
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
        setInspectId(null);
        if (message.view.status === "gameOver") clearSession();
      }
    };
    socket.onclose = () => {
      if (socketRef.current === socket) {
        setOnline(false);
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
    setShowSettings(false);
    setShowHistory(false);
    setDismissedDrawId(null);
    setEliminatedAck(false);
    setError(null);
    setRejoining(false);
    setGate("home");
  };

  const game = view && view.status !== "lobby" ? (view as GameView) : null;
  const drawnCard = useMemo(() => {
    if (!game?.lastDrawn) return null;
    if (game.lastDrawnId != null) return game.hand.find((card) => card.id === game.lastDrawnId) ?? null;
    return [...game.hand].reverse().find((card) => card.kind === game.lastDrawn) ?? null;
  }, [game]);

  useEffect(() => {
    if (!game?.lastDrawn) setDismissedDrawId(null);
  }, [game?.lastDrawn]);

  const revealing = Boolean(drawnCard && dismissedDrawId !== drawnCard.id && !game?.prompt && drawnCard.kind !== "explodingKitten");
  const visibleHand = useMemo(() => {
    if (!game) return [];
    if (revealing && drawnCard) return game.hand.filter((card) => card.id !== drawnCard.id);
    return game.hand;
  }, [game, revealing, drawnCard]);

  const selectedCards = useMemo(
    () => visibleHand.filter((card) => selected.includes(card.id)),
    [visibleHand, selected],
  );

  const playSelected = (targetId?: string, named?: CardKind, cards = selectedCards) => {
    if (!game) return;
    send({ type: "play", cardIds: cards.map((card) => card.id), targetId, named });
  };

  const onPlay = (cards = selectedCards) => {
    if (!game || cards.length === 0) return;
    const kinds = new Set(cards.map((card) => card.kind));
    const needsTarget = cards.length > 1 || cards[0]?.kind === "favor";
    if (cards.length === 1 && CATS.has(cards[0].kind)) {
      setError("A single cat card cannot be played.");
      return;
    }
    if (cards.length > 1 && kinds.size !== 1) {
      setError("Those cards do not match.");
      return;
    }
    if (needsTarget) {
      setPickingTarget(true);
      return;
    }
    playSelected(undefined, undefined, cards);
  };

  const canAct = Boolean(game && game.yourTurn && game.phase === "play" && !game.prompt && !revealing);
  const you = game?.players.find((player) => player.id === game.you);
  const exploded = Boolean(you && !you.alive && game?.status === "playing");

  const inspect = inspectId != null ? visibleHand.find((card) => card.id === inspectId) ?? game?.hand.find((card) => card.id === inspectId) : null;
  const selectedTitle = selectedCards.length === 1 ? selectedCards[0].title : null;

  // Shared by the hand and the Play buttons, so the buttons sit above the lifted card.
  const handCenter = (visibleHand.length - 1) / 2;
  const stageStyle = {
    "--gaps": Math.max(visibleHand.length - 1, 1),
    // The wheel spins the picked card to the middle, so the buttons stay centred.
    "--sel": usesWheel(visibleHand.length, viewport) ? 0 : (selectionCenter(visibleHand, selected) ?? handCenter) - handCenter,
  } as CSSProperties;

  return (
    <div className={`stage ${viewport.frame} ${view ? "" : `gate-${gate}`}`} style={stageStyle}>
      <TableStage
        mode={!view ? (gate === "home" ? "menu" : gate) : view.status === "lobby" ? "lobby" : "play"}
        viewport={viewport}
        hand={visibleHand.map((card) => ({ id: card.id, kind: card.kind }))}
        selected={selected}
        drawCount={game?.drawCount ?? 0}
        discardTop={game?.discardTop ?? null}
        discardTitle={game?.discardTitle ?? null}
        interactive={Boolean(game && game.status === "playing" && !game.prompt && !revealing && !showGuide && !showSettings && !inspectId)}
        canDraw={canAct}
        reducedMotion={settings.reducedMotion}
        onSelectCard={(id) => {
          setError(null);
          setPickingTarget(false);
          setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
        }}
        onInspectCard={(id) => setInspectId(id)}
        onDraw={() => canAct && send({ type: "draw" })}
      />

      {rejoining && !view ? (
        <div className="overlay">
          <div className="panel center">
            <span className="badge">CONNECTION INTERRUPTED</span>
            <h2>RECONNECTING...</h2>
            <p className="sub">Syncing your hand and tabletop state.</p>
            <button className="btn" onClick={goHome}>
              Leave Room
            </button>
          </div>
        </div>
      ) : null}

      {!view && !rejoining && gate === "home" ? (
        <Home
          error={error}
          online={online}
          portrait={portrait}
          onCreate={() => setGate("create")}
          onJoin={() => setGate("join")}
          onGuide={() => setShowGuide(true)}
          onSettings={() => setShowSettings(true)}
        />
      ) : null}

      {!view && !rejoining && gate === "create" ? (
        <CreateGame
          name={name}
          avatar={avatar}
          faster={fasterPref}
          portrait={portrait}
          error={error}
          onName={setName}
          onAvatar={(id) => {
            setAvatar(id);
            saveAvatarId(id);
          }}
          onFaster={setFasterPref}
          onBack={() => setGate("home")}
          onCreate={() => {
            pendingFaster.current = fasterPref;
            send({ type: "create", name });
          }}
        />
      ) : null}

      {!view && !rejoining && gate === "join" ? (
        <JoinGame
          name={name}
          code={code}
          avatar={avatar}
          portrait={portrait}
          error={error}
          onName={setName}
          onCode={setCode}
          onAvatar={(id) => {
            setAvatar(id);
            saveAvatarId(id);
          }}
          onBack={() => setGate("home")}
          onJoin={() => send({ type: "join", code, name })}
        />
      ) : null}

      {view?.status === "lobby" ? (
        <Lobby
          view={view}
          avatar={avatar}
          portrait={portrait}
          error={error}
          onStart={() => send({ type: "start" })}
          onLeave={goHome}
          onCopy={() => navigator.clipboard.writeText(view.code)}
          onSettings={() => setShowSettings(true)}
        />
      ) : null}

      {game && game.status === "playing" ? (
        <PlayHud
          view={game}
          avatar={avatar}
          frame={viewport.frame}
          canAct={canAct}
          selectedCount={selectedCards.length}
          selectedTitle={selectedTitle}
          pickingTarget={pickingTarget}
          error={error}
          onDraw={() => send({ type: "draw" })}
          onPlay={() => onPlay()}
          onInspect={() => selected[0] != null && setInspectId(selected[0])}
          onClear={() => {
            setError(null);
            setSelected([]);
          }}
          onCancelTarget={() => setPickingTarget(false)}
          onGuide={() => setShowGuide(true)}
          onHistory={() => setShowHistory(true)}
          onSettings={() => setShowSettings(true)}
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
        />
      ) : null}

      {game && game.status === "playing" ? (
        <Prompt
          view={game}
          naming={naming}
          onCancelPick={() => {
            setPickingTarget(false);
            setNaming(false);
            setPendingTarget(null);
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
      ) : null}

      {revealing && drawnCard ? (
        <div className="overlay">
          <div className="panel center">
            <h2>YOU DREW</h2>
            <div className="prompt-card" style={{ width: 180 }}>
              <CardFace kind={drawnCard.kind} title={drawnCard.title} blurb="short" badge />
            </div>
            <button className="btn primary" onClick={() => setDismissedDrawId(drawnCard.id)}>
              Close
            </button>
          </div>
        </div>
      ) : null}

      {inspect ? (
        inspectCard(
          inspect.kind,
          inspect.title,
          canAct,
          () => setInspectId(null),
          () => {
            setInspectId(null);
            const cards = selected.includes(inspect.id) ? selectedCards : [inspect];
            setSelected(cards.map((card) => card.id));
            onPlay(cards);
          },
        )
      ) : null}

      {exploded && !eliminatedAck ? (
        <div className="overlay">
          <div className="panel center">
            <img className="avatar lg" src={avatarFor(game!.you, game!.you, avatar)} alt="" />
            <span className="badge">ELIMINATED</span>
            <h2>YOU EXPLODED!</h2>
            <p className="sub">
              You drew an Exploding Kitten with no Defuse card left. {game!.players.filter((player) => player.alive).length} survivors
              remain at the table.
            </p>
            <div className="panel-actions">
              <button className="btn primary" onClick={() => setEliminatedAck(true)}>
                Watch as Spectator
              </button>
              <button className="btn" onClick={goHome}>
                Leave Room
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {game?.status === "gameOver" ? <GameOver view={game} avatar={avatar} onLobby={goHome} onPlayAgain={goHome} /> : null}

      {showHistory && game ? (
        <aside className="history-panel">
          <div className="panel-head">
            <div>
              <h2>ACTIVITY HISTORY</h2>
              <p className="mono">ROOM {game.code}</p>
            </div>
            <button className="icon-btn boxed" type="button" aria-label="Close history" onClick={() => setShowHistory(false)}>
              ×
            </button>
          </div>
          {[...game.log].reverse().map((line, index) => (
            <div className="history-item" key={`${line}-${index}`}>
              <EventText text={line} names={game.players.map((player) => player.name)} />
            </div>
          ))}
        </aside>
      ) : null}

      {showGuide ? <CardGuide onClose={() => setShowGuide(false)} /> : null}
      {showSettings ? (
        <SettingsPanel
          settings={settings}
          room={view?.code}
          host={Boolean(view && view.you === view.hostId)}
          onChange={setSettings}
          onClose={() => setShowSettings(false)}
          onLeave={view ? goHome : undefined}
        />
      ) : null}

      {!online && error && !view ? (
        <div className="overlay">
          <div className="panel center">
            <span className="badge">DISCONNECTED</span>
            <h2>UNABLE TO RECONNECT</h2>
            <p className="sub">{error}</p>
            <div className="panel-actions">
              <button className="btn primary" onClick={() => location.reload()}>
                Retry Connection
              </button>
              <button className="btn" onClick={goHome}>
                Main Menu
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
