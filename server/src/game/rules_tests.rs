use super::cards::{full_deck, Card, CardKind};
use super::engine::{Game, GameAction, Phase};
use super::setup::{expected_draw_count, start_game};
use super::view::view_for;

fn seats(count: usize) -> Vec<(String, String)> {
    (0..count)
        .map(|index| (format!("p{index}"), format!("P{index}")))
        .collect()
}

fn game(count: usize) -> Game {
    start_game(&seats(count), false, 7).expect("deal")
}

fn give(game: &mut Game, player: &str, kind: CardKind) -> u32 {
    static NEXT: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(20_000);
    let id = NEXT.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
    let card = Card { id, kind };
    game.players
        .iter_mut()
        .find(|p| p.id == player)
        .unwrap()
        .hand
        .push(card);
    id
}

fn clear_nopes(game: &mut Game) {
    for player in &mut game.players {
        player.hand.retain(|card| card.kind != CardKind::Nope);
    }
}

fn pass_all(game: &mut Game) {
    let waiting = game.awaiting.clone();
    for id in waiting {
        game.apply(&id, GameAction::PassNope).unwrap();
    }
}

#[test]
fn deck_has_56_cards() {
    assert_eq!(full_deck().len(), 56);
}

#[test]
fn setup_counts_match_player_count() {
    for players in 2..=5 {
        let dealt = game(players);
        assert_eq!(dealt.draw.len(), expected_draw_count(players, false));
        assert_eq!(
            dealt
                .draw
                .iter()
                .filter(|card| card.kind == CardKind::ExplodingKitten)
                .count(),
            players - 1
        );
        for player in &dealt.players {
            assert_eq!(player.hand.len(), 8);
            assert!(player.hand.iter().any(|card| card.kind == CardKind::Defuse));
        }
        let defuses_in_play = dealt
            .players
            .iter()
            .flat_map(|player| player.hand.iter())
            .chain(dealt.draw.iter())
            .filter(|card| card.kind == CardKind::Defuse)
            .count();
        let expected_defuses = players + if players == 5 { 1 } else { 2 };
        assert_eq!(defuses_in_play, expected_defuses);
    }
    assert_eq!(expected_draw_count(2, false), 35);
    assert_eq!(expected_draw_count(3, false), 29);
    assert_eq!(expected_draw_count(4, false), 23);
    assert_eq!(expected_draw_count(5, false), 16);
}

#[test]
fn faster_game_removes_about_a_third_before_kittens() {
    let normal = start_game(&seats(2), false, 3).unwrap();
    let faster = start_game(&seats(2), true, 3).unwrap();
    assert!(faster.draw.len() < normal.draw.len());
    assert_eq!(
        faster
            .draw
            .iter()
            .filter(|card| card.kind == CardKind::ExplodingKitten)
            .count(),
        1
    );
}

#[test]
fn attack_gives_two_turns_and_stacks() {
    let mut game = game(2);
    clear_nopes(&mut game);
    let attack = give(&mut game, "p0", CardKind::Attack);
    game.apply(
        "p0",
        GameAction::Play {
            card_ids: vec![attack],
            target: None,
            named: None,
        },
    )
    .unwrap();
    pass_all(&mut game);
    assert_eq!(game.current, "p1");
    assert_eq!(game.turns_remaining, 2);
    assert!(game.under_attack);

    let counter = give(&mut game, "p1", CardKind::Attack);
    game.apply(
        "p1",
        GameAction::Play {
            card_ids: vec![counter],
            target: None,
            named: None,
        },
    )
    .unwrap();
    pass_all(&mut game);
    assert_eq!(game.current, "p0");
    assert_eq!(game.turns_remaining, 4);
}

#[test]
fn second_attack_turn_passes_three() {
    let mut game = game(2);
    clear_nopes(&mut game);
    game.current = "p1".into();
    game.turns_remaining = 1;
    game.under_attack = true;
    let attack = give(&mut game, "p1", CardKind::Attack);
    game.apply(
        "p1",
        GameAction::Play {
            card_ids: vec![attack],
            target: None,
            named: None,
        },
    )
    .unwrap();
    pass_all(&mut game);
    assert_eq!(game.current, "p0");
    assert_eq!(game.turns_remaining, 3);
}

#[test]
fn skip_cancels_one_attack_turn() {
    let mut game = game(2);
    clear_nopes(&mut game);
    game.current = "p1".into();
    game.turns_remaining = 2;
    game.under_attack = true;
    let skip = give(&mut game, "p1", CardKind::Skip);
    game.apply(
        "p1",
        GameAction::Play {
            card_ids: vec![skip],
            target: None,
            named: None,
        },
    )
    .unwrap();
    pass_all(&mut game);
    assert_eq!(game.current, "p1");
    assert_eq!(game.turns_remaining, 1);
}

#[test]
fn nope_cancels_attack_and_double_nope_restores_it() {
    let mut game = game(2);
    clear_nopes(&mut game);
    let attack = give(&mut game, "p0", CardKind::Attack);
    give(&mut game, "p1", CardKind::Nope);
    game.apply(
        "p0",
        GameAction::Play {
            card_ids: vec![attack],
            target: None,
            named: None,
        },
    )
    .unwrap();
    assert_eq!(game.phase, Phase::Nope);
    game.apply("p1", GameAction::Nope).unwrap();
    assert_eq!(game.phase, Phase::Play);
    assert_eq!(game.current, "p0");
    assert_eq!(game.turns_remaining, 1);
    assert!(!game.under_attack);

    let attack = give(&mut game, "p0", CardKind::Attack);
    give(&mut game, "p1", CardKind::Nope);
    give(&mut game, "p0", CardKind::Nope);
    game.apply(
        "p0",
        GameAction::Play {
            card_ids: vec![attack],
            target: None,
            named: None,
        },
    )
    .unwrap();
    game.apply("p1", GameAction::Nope).unwrap();
    assert_eq!(game.phase, Phase::Nope);
    game.apply("p0", GameAction::Nope).unwrap();
    assert_eq!(game.current, "p1");
    assert_eq!(game.turns_remaining, 2);
}

#[test]
fn defuse_puts_kitten_back_and_ends_only_this_turn() {
    let mut game = game(2);
    clear_nopes(&mut game);
    game.current = "p0".into();
    game.turns_remaining = 2;
    game.under_attack = true;
    game.draw.insert(
        0,
        Card {
            id: 900,
            kind: CardKind::ExplodingKitten,
        },
    );
    if !game.players[0]
        .hand
        .iter()
        .any(|card| card.kind == CardKind::Defuse)
    {
        give(&mut game, "p0", CardKind::Defuse);
    }
    let before = game.draw.len();
    game.apply("p0", GameAction::Draw).unwrap();
    assert_eq!(game.phase, Phase::Defuse);
    game.apply("p0", GameAction::Defuse).unwrap();
    game.apply("p0", GameAction::Insert { index: 0 }).unwrap();
    assert_eq!(game.draw.len(), before);
    assert_eq!(game.draw[0].kind, CardKind::ExplodingKitten);
    assert_eq!(game.current, "p0");
    assert_eq!(game.turns_remaining, 1);
    assert!(game.players[0].alive);
}

#[test]
fn explode_without_defuse_can_end_the_game() {
    let mut game = game(2);
    for card in &mut game.players[0].hand {
        if card.kind == CardKind::Defuse {
            card.kind = CardKind::Skip;
        }
    }
    game.draw.insert(
        0,
        Card {
            id: 901,
            kind: CardKind::ExplodingKitten,
        },
    );
    game.apply("p0", GameAction::Draw).unwrap();
    assert!(!game.players[0].alive);
    assert_eq!(game.phase, Phase::GameOver);
    assert_eq!(game.winner.as_deref(), Some("p1"));
}

#[test]
fn pair_and_triple_and_favor() {
    let mut game = game(2);
    clear_nopes(&mut game);
    let a = give(&mut game, "p0", CardKind::Tacocat);
    let b = give(&mut game, "p0", CardKind::Tacocat);
    let before = game.players[1].hand.len();
    game.apply(
        "p0",
        GameAction::Play {
            card_ids: vec![a, b],
            target: Some("p1".into()),
            named: None,
        },
    )
    .unwrap();
    pass_all(&mut game);
    assert_eq!(game.players[1].hand.len(), before - 1);

    let c = give(&mut game, "p0", CardKind::Skip);
    let d = give(&mut game, "p0", CardKind::Skip);
    let e = give(&mut game, "p0", CardKind::Skip);
    give(&mut game, "p1", CardKind::Shuffle);
    game.apply(
        "p0",
        GameAction::Play {
            card_ids: vec![c, d, e],
            target: Some("p1".into()),
            named: Some(CardKind::Shuffle),
        },
    )
    .unwrap();
    pass_all(&mut game);
    assert!(game.players[0]
        .hand
        .iter()
        .any(|card| card.kind == CardKind::Shuffle));

    game.players[1].hand.clear();
    let favor = give(&mut game, "p0", CardKind::Favor);
    game.apply(
        "p0",
        GameAction::Play {
            card_ids: vec![favor],
            target: Some("p1".into()),
            named: None,
        },
    )
    .unwrap();
    pass_all(&mut game);
    assert_eq!(game.phase, Phase::Play);
}

#[test]
fn five_different_cards_are_rejected() {
    let mut game = game(2);
    let ids = [
        give(&mut game, "p0", CardKind::Skip),
        give(&mut game, "p0", CardKind::Attack),
        give(&mut game, "p0", CardKind::Favor),
        give(&mut game, "p0", CardKind::Shuffle),
        give(&mut game, "p0", CardKind::SeeTheFuture),
    ];
    let err = game
        .apply(
            "p0",
            GameAction::Play {
                card_ids: ids.to_vec(),
                target: None,
                named: None,
            },
        )
        .unwrap_err();
    assert!(err.contains("one card"));
}

#[test]
fn see_the_future_shows_top_three_only_to_the_player() {
    let mut game = game(2);
    clear_nopes(&mut game);
    let top: Vec<_> = game.draw.iter().take(3).map(|card| card.kind).collect();
    let id = give(&mut game, "p0", CardKind::SeeTheFuture);
    game.apply(
        "p0",
        GameAction::Play {
            card_ids: vec![id],
            target: None,
            named: None,
        },
    )
    .unwrap();
    pass_all(&mut game);
    assert_eq!(game.phase, Phase::SeeFuture);
    let owner = view_for(&game, "p0");
    let other = view_for(&game, "p1");
    assert_eq!(owner.peek.as_ref(), Some(&top));
    assert!(other.peek.is_none());
    let owner_json = serde_json::to_value(&owner).unwrap();
    let other_json = serde_json::to_value(&other).unwrap();
    assert_eq!(owner_json["prompt"]["type"], "seeFuture");
    assert_eq!(other_json["prompt"]["type"], "wait");
    assert_eq!(owner_json["peek"].as_array().map(|cards| cards.len()), Some(3));
}

#[test]
fn forfeit_on_current_turn_advances_or_ends_the_game() {
    let mut two = game(2);
    two.forfeit("p0").unwrap();
    assert!(!two.players[0].alive);
    assert_eq!(two.winner.as_deref(), Some("p1"));
    assert_eq!(two.phase, Phase::GameOver);

    let mut three = game(3);
    three.forfeit("p0").unwrap();
    assert!(!three.players[0].alive);
    assert_eq!(three.current, "p1");
    assert_eq!(three.phase, Phase::Play);
    assert!(three.winner.is_none());
}

#[test]
fn last_drawn_id_is_private_to_the_drawer() {
    let mut game = game(2);
    game.draw.insert(
        0,
        Card {
            id: 910,
            kind: CardKind::Skip,
        },
    );
    game.apply("p0", GameAction::Draw).unwrap();
    let owner = view_for(&game, "p0");
    let other = view_for(&game, "p1");
    assert_eq!(owner.last_drawn, Some(CardKind::Skip));
    assert_eq!(owner.last_drawn_id, Some(910));
    assert!(owner.hand.iter().any(|card| card.id == 910));
    assert!(other.last_drawn.is_none());
    assert!(other.last_drawn_id.is_none());
}

#[test]
fn views_hide_other_hands_and_draw_order() {
    let game = game(2);
    let view = view_for(&game, "p0");
    let json = serde_json::to_value(&view).unwrap();
    assert!(json.get("draw").is_none());
    assert_eq!(view.hand.len(), 8);
    let other = view.players.iter().find(|player| player.id == "p1").unwrap();
    assert_eq!(other.hand_count, 8);
    let encoded = serde_json::to_string(&view).unwrap();
    for card in &game.players[1].hand {
        assert!(!encoded.contains(&format!("\"id\":{}", card.id)));
    }
}
