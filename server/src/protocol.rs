use serde::{Deserialize, Serialize};

use crate::game::view::PlayerView;
use crate::game::CardKind;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", tag = "type")]
pub enum ClientMessage {
    Create { name: String },
    Join { code: String, name: String },
    Reconnect { code: String, token: String },
    Leave,
    SetFaster { faster: bool },
    Start,
    #[serde(rename_all = "camelCase")]
    Play {
        card_ids: Vec<u32>,
        #[serde(default)]
        target_id: Option<String>,
        #[serde(default)]
        named: Option<String>,
    },
    Draw,
    Nope,
    PassNope,
    #[serde(rename_all = "camelCase")]
    FavorGive { card_id: u32 },
    Defuse,
    Insert { index: usize },
    AckPeek,
}

impl ClientMessage {
    pub fn named_kind(named: &Option<String>) -> Result<Option<CardKind>, String> {
        match named {
            Some(value) => CardKind::parse(value)
                .map(Some)
                .ok_or_else(|| "Unknown card name.".into()),
            None => Ok(None),
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase", tag = "type")]
pub enum ServerMessage {
    #[serde(rename_all = "camelCase")]
    Welcome {
        player_id: String,
        token: String,
        code: String,
        view: serde_json::Value,
    },
    State { view: serde_json::Value },
    Error { message: String },
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LobbyPlayer {
    pub id: String,
    pub name: String,
    pub connected: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LobbyView {
    pub status: &'static str,
    pub code: String,
    pub host_id: String,
    pub you: String,
    pub faster_game: bool,
    pub players: Vec<LobbyPlayer>,
}

pub fn game_view(view: PlayerView, code: &str, host_id: &str, faster: bool) -> serde_json::Value {
    let mut value = serde_json::to_value(view).expect("view");
    if let Some(object) = value.as_object_mut() {
        object.insert("status".into(), serde_json::json!(if object.get("phase") == Some(&serde_json::json!("gameOver")) { "gameOver" } else { "playing" }));
        object.insert("code".into(), serde_json::json!(code));
        object.insert("hostId".into(), serde_json::json!(host_id));
        object.insert("fasterGame".into(), serde_json::json!(faster));
    }
    value
}
