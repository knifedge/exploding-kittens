use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

use rand::Rng;
use uuid::Uuid;

use crate::game::engine::GameAction;
use crate::game::{start_game, view_for, CardKind, Game};
use crate::protocol::{game_view, LobbyPlayer, LobbyView};

const ALPHABET: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

#[derive(Clone)]
pub struct Seat {
    pub id: String,
    pub name: String,
    pub token: String,
    pub connected: bool,
}

pub struct Room {
    pub code: String,
    pub host_id: String,
    pub faster: bool,
    pub seats: Vec<Seat>,
    pub game: Option<Game>,
}

impl Room {
    fn seat(&self, player_id: &str) -> Option<&Seat> {
        self.seats.iter().find(|seat| seat.id == player_id)
    }

    fn seat_mut(&mut self, player_id: &str) -> Option<&mut Seat> {
        self.seats.iter_mut().find(|seat| seat.id == player_id)
    }

    pub fn view_for(&self, player_id: &str) -> serde_json::Value {
        if let Some(game) = &self.game {
            let mut view = view_for(game, player_id);
            for player in &mut view.players {
                if let Some(seat) = self.seat(&player.id) {
                    player.connected = seat.connected;
                }
            }
            let status_over = game.winner.is_some();
            let mut value = game_view(view, &self.code, &self.host_id, self.faster);
            if let Some(object) = value.as_object_mut() {
                object.insert(
                    "status".into(),
                    serde_json::json!(if status_over { "gameOver" } else { "playing" }),
                );
            }
            value
        } else {
            serde_json::to_value(LobbyView {
                status: "lobby",
                code: self.code.clone(),
                host_id: self.host_id.clone(),
                you: player_id.to_string(),
                faster_game: self.faster,
                players: self
                    .seats
                    .iter()
                    .map(|seat| LobbyPlayer {
                        id: seat.id.clone(),
                        name: seat.name.clone(),
                        connected: seat.connected,
                    })
                    .collect(),
            })
            .expect("lobby")
        }
    }
}

#[derive(Default)]
pub struct Rooms {
    rooms: HashMap<String, Room>,
}

pub struct Joined {
    pub code: String,
    pub player_id: String,
    pub token: String,
}

impl Rooms {
    pub fn create(&mut self, name: &str) -> Result<Joined, String> {
        let name = clean_name(name)?;
        let code = self.fresh_code();
        let player_id = Uuid::new_v4().to_string();
        let token = Uuid::new_v4().to_string();
        let room = Room {
            code: code.clone(),
            host_id: player_id.clone(),
            faster: false,
            seats: vec![Seat {
                id: player_id.clone(),
                name,
                token: token.clone(),
                connected: true,
            }],
            game: None,
        };
        self.rooms.insert(code.clone(), room);
        Ok(Joined {
            code,
            player_id,
            token,
        })
    }

    pub fn join(&mut self, code: &str, name: &str) -> Result<Joined, String> {
        let name = clean_name(name)?;
        let code = normalize_code(code)?;
        let room = self
            .rooms
            .get_mut(&code)
            .ok_or("No game uses that code.")?;
        if room.game.is_some() {
            return Err("That game has already started.".into());
        }
        if room.seats.len() >= 5 {
            return Err("That game is full.".into());
        }
        if room.seats.iter().any(|seat| seat.name.eq_ignore_ascii_case(&name)) {
            return Err("That name is already taken.".into());
        }
        let player_id = Uuid::new_v4().to_string();
        let token = Uuid::new_v4().to_string();
        room.seats.push(Seat {
            id: player_id.clone(),
            name,
            token: token.clone(),
            connected: true,
        });
        Ok(Joined {
            code,
            player_id,
            token,
        })
    }

    pub fn reconnect(&mut self, code: &str, token: &str) -> Result<Joined, String> {
        let code = normalize_code(code)?;
        let room = self
            .rooms
            .get_mut(&code)
            .ok_or("No game uses that code.")?;
        let seat = room
            .seats
            .iter_mut()
            .find(|seat| seat.token == token)
            .ok_or("That seat could not be restored.")?;
        seat.connected = true;
        let player_id = seat.id.clone();
        if let Some(game) = &mut room.game {
            game.set_connected(&player_id, true);
        }
        Ok(Joined {
            code,
            player_id,
            token: token.to_string(),
        })
    }

    pub fn disconnect(&mut self, code: &str, player_id: &str) {
        if let Some(room) = self.rooms.get_mut(code) {
            if let Some(seat) = room.seat_mut(player_id) {
                seat.connected = false;
            }
            if let Some(game) = &mut room.game {
                game.set_connected(player_id, false);
            }
        }
    }

    pub fn leave(&mut self, code: &str, player_id: &str) -> Result<(), String> {
        let empty = {
            let room = self.room_mut(code)?;
            if room.seat(player_id).is_none() {
                return Err("You are not in that game.".into());
            }
            if let Some(game) = &mut room.game {
                game.forfeit(player_id)?;
            }
            room.seats.retain(|seat| seat.id != player_id);
            if room.host_id == player_id {
                if let Some(next) = room.seats.first() {
                    room.host_id = next.id.clone();
                }
            }
            room.seats.is_empty()
        };
        if empty {
            self.rooms.remove(code);
        }
        Ok(())
    }

    pub fn set_faster(&mut self, code: &str, player_id: &str, faster: bool) -> Result<(), String> {
        let room = self.room_mut(code)?;
        if room.host_id != player_id {
            return Err("Only the host can change that.".into());
        }
        if room.game.is_some() {
            return Err("The game has already started.".into());
        }
        room.faster = faster;
        Ok(())
    }

    pub fn start(&mut self, code: &str, player_id: &str) -> Result<(), String> {
        let room = self.room_mut(code)?;
        if room.host_id != player_id {
            return Err("Only the host can start.".into());
        }
        if room.game.is_some() {
            return Err("The game has already started.".into());
        }
        if !(2..=5).contains(&room.seats.len()) {
            return Err("Start with 2 to 5 players.".into());
        }
        let ids: Vec<(String, String)> = room
            .seats
            .iter()
            .map(|seat| (seat.id.clone(), seat.name.clone()))
            .collect();
        let seed = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|duration| duration.as_nanos() as u64)
            .unwrap_or(1);
        room.game = Some(start_game(&ids, room.faster, seed)?);
        Ok(())
    }

    pub fn act(
        &mut self,
        code: &str,
        player_id: &str,
        action: GameAction,
    ) -> Result<(), String> {
        let room = self.room_mut(code)?;
        let game = room.game.as_mut().ok_or("The game has not started.")?;
        game.apply(player_id, action)
    }

    pub fn view(&self, code: &str, player_id: &str) -> Result<serde_json::Value, String> {
        let room = self.rooms.get(code).ok_or("No game uses that code.")?;
        if room.seat(player_id).is_none() {
            return Err("You are not in that game.".into());
        }
        Ok(room.view_for(player_id))
    }

    pub fn player_ids(&self, code: &str) -> Vec<String> {
        self.rooms
            .get(code)
            .map(|room| room.seats.iter().map(|seat| seat.id.clone()).collect())
            .unwrap_or_default()
    }

    fn room_mut(&mut self, code: &str) -> Result<&mut Room, String> {
        self.rooms
            .get_mut(code)
            .ok_or_else(|| "No game uses that code.".to_string())
    }

    fn fresh_code(&self) -> String {
        let mut rng = rand::thread_rng();
        loop {
            let code: String = (0..6)
                .map(|_| ALPHABET[rng.gen_range(0..ALPHABET.len())] as char)
                .collect();
            if !self.rooms.contains_key(&code) {
                return code;
            }
        }
    }
}

fn clean_name(name: &str) -> Result<String, String> {
    let name = name.trim();
    if name.is_empty() || name.chars().count() > 20 {
        return Err("Enter a name of up to 20 characters.".into());
    }
    Ok(name.to_string())
}

fn normalize_code(code: &str) -> Result<String, String> {
    let code = code.trim().to_ascii_uppercase();
    if code.len() != 6 || !code.bytes().all(|byte| ALPHABET.contains(&byte)) {
        return Err("Enter the 6-character game code.".into());
    }
    Ok(code)
}

pub fn parse_named(value: Option<String>) -> Result<Option<CardKind>, String> {
    match value {
        Some(value) => CardKind::parse(&value)
            .map(Some)
            .ok_or_else(|| "Unknown card name.".into()),
        None => Ok(None),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reconnect_restores_a_lobby_seat() {
        let mut rooms = Rooms::default();
        let host = rooms.create("Ada").unwrap();
        rooms.disconnect(&host.code, &host.player_id);
        let restored = rooms.reconnect(&host.code, &host.token).unwrap();
        assert_eq!(restored.player_id, host.player_id);
        let view = rooms.view(&host.code, &host.player_id).unwrap();
        assert_eq!(view["status"], "lobby");
        assert_eq!(view["players"][0]["connected"], true);
    }

    #[test]
    fn leave_lobby_transfers_host_and_blocks_reconnect() {
        let mut rooms = Rooms::default();
        let host = rooms.create("Ada").unwrap();
        let guest = rooms.join(&host.code, "Bea").unwrap();
        rooms.leave(&host.code, &host.player_id).unwrap();
        let view = rooms.view(&host.code, &guest.player_id).unwrap();
        assert_eq!(view["hostId"], guest.player_id);
        assert_eq!(view["players"].as_array().unwrap().len(), 1);
        assert!(rooms.reconnect(&host.code, &host.token).is_err());
    }

    #[test]
    fn leave_last_lobby_seat_deletes_the_room() {
        let mut rooms = Rooms::default();
        let host = rooms.create("Ada").unwrap();
        rooms.leave(&host.code, &host.player_id).unwrap();
        assert!(rooms.view(&host.code, &host.player_id).is_err());
        assert!(rooms.reconnect(&host.code, &host.token).is_err());
    }

    #[test]
    fn leave_during_game_lets_the_other_player_win() {
        let mut rooms = Rooms::default();
        let host = rooms.create("Ada").unwrap();
        let guest = rooms.join(&host.code, "Bea").unwrap();
        rooms.start(&host.code, &host.player_id).unwrap();
        rooms.leave(&host.code, &guest.player_id).unwrap();
        let view = rooms.view(&host.code, &host.player_id).unwrap();
        assert_eq!(view["status"], "gameOver");
        assert_eq!(view["winnerName"], "Ada");
        assert!(rooms.reconnect(&host.code, &guest.token).is_err());
    }
}
