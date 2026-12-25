use rand::seq::SliceRandom;
use rand::{Rng, SeedableRng};
use rand::rngs::StdRng;

use super::cards::{full_deck, Card, CardKind};
use super::engine::{Game, Phase, Player};

pub fn start_game(player_ids: &[(String, String)], faster: bool, seed: u64) -> Result<Game, String> {
    let count = player_ids.len();
    if !(2..=5).contains(&count) {
        return Err("A game needs 2 to 5 players.".into());
    }

    let mut rng = StdRng::seed_from_u64(seed);
    let mut deck = full_deck();
    let mut kittens: Vec<Card> = deck
        .iter()
        .filter(|card| card.kind == CardKind::ExplodingKitten)
        .cloned()
        .collect();
    let mut defuses: Vec<Card> = deck
        .iter()
        .filter(|card| card.kind == CardKind::Defuse)
        .cloned()
        .collect();
    deck.retain(|card| card.kind != CardKind::ExplodingKitten && card.kind != CardKind::Defuse);

    let mut players = Vec::new();
    for (id, name) in player_ids {
        let defuse = defuses.pop().expect("six defuses");
        players.push(Player {
            id: id.clone(),
            name: name.clone(),
            hand: vec![defuse],
            alive: true,
            out_of_play: Vec::new(),
            exploded_kitten: None,
            connected: true,
        });
    }

    let extras_kept = if count == 5 { 1 } else { 2 };
    for _ in 0..extras_kept {
        if let Some(card) = defuses.pop() {
            deck.push(card);
        }
    }
    // Remaining defuses leave the game.

    deck.shuffle(&mut rng);
    for player in &mut players {
        for _ in 0..7 {
            let card = deck.pop().ok_or("Deck ran out while dealing.")?;
            player.hand.push(card);
        }
    }

    if faster && deck.len() >= 3 {
        deck.shuffle(&mut rng);
        let remove = deck.len() / 3;
        deck.truncate(deck.len() - remove);
    }

    let kitten_count = count - 1;
    for _ in 0..kitten_count {
        let kitten = kittens.pop().expect("enough kittens");
        let index = rng.gen_range(0..=deck.len());
        deck.insert(index, kitten);
    }
    deck.shuffle(&mut rng);

    let first = players[0].id.clone();
    let mut game = Game {
        players,
        draw: deck,
        discard: Vec::new(),
        current: first,
        turns_remaining: 1,
        under_attack: false,
        phase: Phase::Play,
        pending: None,
        nope_count: 0,
        window_actor: String::new(),
        awaiting: Vec::new(),
        favor_target: None,
        drawn_kitten: None,
        peek_owner: None,
        peek: Vec::new(),
        notice_owner: None,
        notice: None,
        last_draw_owner: None,
        last_draw: None,
        last_draw_id: None,
        log: vec!["The game started.".into()],
        winner: None,
        rng,
    };
    game.log.push(format!("{} goes first.", game.players[0].name));
    Ok(game)
}

pub fn expected_draw_count(players: usize, faster: bool) -> usize {
    let extras = if players == 5 { 1 } else { 2 };
    let remaining = 46 + extras - players * 7;
    let after_faster = if faster {
        remaining - remaining / 3
    } else {
        remaining
    };
    after_faster + (players - 1)
}
