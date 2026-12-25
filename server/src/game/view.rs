use serde::Serialize;

use super::cards::CardKind;
use super::engine::{Game, PendingPlay, Phase};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CardView {
    pub id: u32,
    pub kind: CardKind,
    pub title: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublicPlayer {
    pub id: String,
    pub name: String,
    pub alive: bool,
    pub connected: bool,
    pub hand_count: usize,
    pub exploded: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase", tag = "type")]
pub enum Prompt {
    Nope { play: String, by: String },
    Favor { from: String },
    Defuse,
    Insert { slots: usize },
    SeeFuture,
    Wait { message: String },
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerView {
    pub you: String,
    pub phase: Phase,
    pub current_player_id: String,
    pub turns_remaining: u8,
    pub draw_count: usize,
    pub discard_top: Option<CardKind>,
    pub discard_title: Option<&'static str>,
    pub players: Vec<PublicPlayer>,
    pub hand: Vec<CardView>,
    pub prompt: Option<Prompt>,
    pub peek: Option<Vec<CardKind>>,
    pub notice: Option<String>,
    pub last_drawn: Option<CardKind>,
    pub last_drawn_id: Option<u32>,
    pub log: Vec<String>,
    pub winner_name: Option<String>,
    pub your_turn: bool,
}

pub fn view_for(game: &Game, viewer: &str) -> PlayerView {
    let hand = game
        .players
        .iter()
        .find(|player| player.id == viewer)
        .map(|player| {
            player
                .hand
                .iter()
                .map(|card| CardView {
                    id: card.id,
                    kind: card.kind,
                    title: card.kind.title(),
                })
                .collect()
        })
        .unwrap_or_default();

    let prompt = prompt_for(game, viewer);
    let peek = if game.peek_owner.as_deref() == Some(viewer) && !game.peek.is_empty() {
        Some(game.peek.clone())
    } else {
        None
    };
    let notice = if game.notice_owner.as_deref() == Some(viewer) {
        game.notice.clone()
    } else {
        None
    };
    let last_drawn = if game.last_draw_owner.as_deref() == Some(viewer) {
        game.last_draw
    } else {
        None
    };
    let last_drawn_id = if game.last_draw_owner.as_deref() == Some(viewer) {
        game.last_draw_id
    } else {
        None
    };
    let winner_name = game.winner.as_ref().map(|id| {
        game.players
            .iter()
            .find(|player| player.id == *id)
            .map(|player| player.name.clone())
            .unwrap_or_else(|| "Someone".into())
    });

    PlayerView {
        you: viewer.to_string(),
        phase: game.phase,
        current_player_id: game.current.clone(),
        turns_remaining: game.turns_remaining,
        draw_count: game.draw.len(),
        discard_top: game.discard.last().map(|card| card.kind),
        discard_title: game.discard.last().map(|card| card.kind.title()),
        players: game
            .players
            .iter()
            .map(|player| PublicPlayer {
                id: player.id.clone(),
                name: player.name.clone(),
                alive: player.alive,
                connected: player.connected,
                hand_count: player.hand.len(),
                exploded: !player.alive,
            })
            .collect(),
        hand,
        prompt,
        peek,
        notice,
        last_drawn,
        last_drawn_id,
        log: game.log.clone(),
        winner_name,
        your_turn: game.current == viewer && game.players.iter().any(|p| p.id == viewer && p.alive),
    }
}

fn prompt_for(game: &Game, viewer: &str) -> Option<Prompt> {
    match game.phase {
        Phase::Nope => {
            if game.awaiting.iter().any(|id| id == viewer) {
                let pending = game.pending.as_ref()?;
                let by = game
                    .players
                    .iter()
                    .find(|player| player.id == game.window_actor)
                    .map(|player| player.name.clone())
                    .unwrap_or_else(|| "Someone".into());
                Some(Prompt::Nope {
                    play: play_text(&pending.play, pending.cards.first().map(|card| card.kind)),
                    by,
                })
            } else if viewer == game.current || game.players.iter().any(|p| p.id == viewer) {
                Some(Prompt::Wait {
                    message: "Waiting for Nope answers.".into(),
                })
            } else {
                None
            }
        }
        Phase::Favor => {
            if game.favor_target.as_deref() == Some(viewer) {
                let from = game
                    .players
                    .iter()
                    .find(|player| player.id == game.current)
                    .map(|player| player.name.clone())
                    .unwrap_or_else(|| "Someone".into());
                Some(Prompt::Favor { from })
            } else {
                Some(Prompt::Wait {
                    message: "Waiting for a card.".into(),
                })
            }
        }
        Phase::Defuse if viewer == game.current => Some(Prompt::Defuse),
        Phase::Defuse => Some(Prompt::Wait {
            message: "A player drew an Exploding Kitten.".into(),
        }),
        Phase::DefuseInsert if viewer == game.current => Some(Prompt::Insert {
            slots: game.draw.len() + 1,
        }),
        Phase::DefuseInsert => Some(Prompt::Wait {
            message: "A player is putting the kitten back.".into(),
        }),
        Phase::SeeFuture if game.peek_owner.as_deref() == Some(viewer) => Some(Prompt::SeeFuture),
        Phase::SeeFuture => Some(Prompt::Wait {
            message: "A player is looking at the top cards.".into(),
        }),
        _ => None,
    }
}

fn play_text(play: &PendingPlay, kind: Option<CardKind>) -> String {
    match play {
        PendingPlay::Single(kind) => kind.title().to_string(),
        PendingPlay::Pair => format!("a pair of {}", kind.map(CardKind::title).unwrap_or("cards")),
        PendingPlay::Triple { named } => format!(
            "three of a kind for {}",
            named.title()
        ),
    }
}
