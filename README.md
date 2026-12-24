# Exploding Kittens

Mobile-first online game for 2 to 5 players. Each person plays on their own phone and joins with a 6-character code.

The phone UI is Vite, React, and TypeScript. The game server is Rust.

## Run

```bash
cargo run --manifest-path server/Cargo.toml
npm install
npm run dev
```

Open the Vite URL. Create a game on one browser, then join with the code on another.

The Rust server listens on port 8787. Vite proxies `/ws` to that server.

## Tests

```bash
cargo test --manifest-path server/Cargo.toml
```

## Rules

This uses the current Original Edition base game: 56 cards, 2 to 5 players, Two of a Kind and Three of a Kind. Five Different Cards is not included. Faster Game is an optional host toggle and starts off.

No official card art is included.
