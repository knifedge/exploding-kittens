type Props = {
  name: string;
  code: string;
  error: string | null;
  onName: (value: string) => void;
  onCode: (value: string) => void;
  onCreate: () => void;
  onJoin: () => void;
};

export function Home({ name, code, error, onName, onCode, onCreate, onJoin }: Props) {
  return (
    <main className="screen">
      <p className="eyebrow">Original rules · 2 to 5 players</p>
      <h1>Exploding Kittens</h1>
      <p className="lede">Create a game, share the code, and play from your own phone.</p>
      <label>
        Your name
        <input value={name} maxLength={20} onChange={(event) => onName(event.target.value)} />
      </label>
      <button className="primary" onClick={onCreate} disabled={!name.trim()}>
        Create game
      </button>
      <label>
        Game code
        <input
          value={code}
          maxLength={6}
          autoCapitalize="characters"
          onChange={(event) => onCode(event.target.value.toUpperCase())}
        />
      </label>
      <button onClick={onJoin} disabled={!name.trim() || code.trim().length !== 6}>
        Join game
      </button>
      {error ? <p className="error">{error}</p> : null}
    </main>
  );
}
