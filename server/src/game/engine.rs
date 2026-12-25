use rand::rngs::StdRng;
use rand::seq::SliceRandom;
use rand::Rng;
use serde::{Deserialize, Serialize};

use super::cards::{Card, CardKind};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Phase {
    Play,
    Nope,
    Favor,
    SeeFuture,
    Defuse,
    DefuseInsert,
    GameOver,
}

#[derive(Clone, Debug)]
pub struct Player {
    pub id: String,
    pub name: String,
    pub hand: Vec<Card>,
    pub alive: bool,
    pub out_of_play: Vec<Card>,
    pub exploded_kitten: Option<Card>,
    pub connected: bool,
}

#[derive(Clone, Debug)]
pub enum PendingPlay {
    Single(CardKind),
    Pair,
    Triple { named: CardKind },
}

#[derive(Clone, Debug)]
pub struct Pending {
    pub actor: String,
    pub cards: Vec<Card>,
    pub play: PendingPlay,
    pub target: Option<String>,
}

#[derive(Clone, Debug)]
pub enum GameAction {
    Play {
        card_ids: Vec<u32>,
        target: Option<String>,
        named: Option<CardKind>,
    },
    Draw,
    Nope,
    PassNope,
    FavorGive { card_id: u32 },
    Defuse,
    Insert { index: usize },
    AckPeek,
}

pub struct Game {
    pub players: Vec<Player>,
    pub draw: Vec<Card>,
    pub discard: Vec<Card>,
    pub current: String,
    pub turns_remaining: u8,
    pub under_attack: bool,
    pub phase: Phase,
    pub pending: Option<Pending>,
    pub nope_count: u32,
    pub window_actor: String,
    pub awaiting: Vec<String>,
    pub favor_target: Option<String>,
    pub drawn_kitten: Option<Card>,
    pub peek_owner: Option<String>,
    pub peek: Vec<CardKind>,
    pub notice_owner: Option<String>,
    pub notice: Option<String>,
    pub last_draw_owner: Option<String>,
    pub last_draw: Option<CardKind>,
    pub last_draw_id: Option<u32>,
    pub log: Vec<String>,
    pub winner: Option<String>,
    pub rng: StdRng,
}

impl Game {
    pub fn apply(&mut self, player_id: &str, action: GameAction) -> Result<(), String> {
        if self.phase == Phase::GameOver {
            return Err("The game is over.".into());
        }
        self.clear_ephemeral(player_id);
        match action {
            GameAction::Play {
                card_ids,
                target,
                named,
            } => self.play(player_id, card_ids, target, named),
            GameAction::Draw => self.draw(player_id),
            GameAction::Nope => self.nope(player_id),
            GameAction::PassNope => self.pass_nope(player_id),
            GameAction::FavorGive { card_id } => self.favor_give(player_id, card_id),
            GameAction::Defuse => self.defuse(player_id),
            GameAction::Insert { index } => self.insert(player_id, index),
            GameAction::AckPeek => self.ack_peek(player_id),
        }
    }

    fn clear_ephemeral(&mut self, player_id: &str) {
        if self.notice_owner.as_deref() == Some(player_id) {
            self.notice_owner = None;
            self.notice = None;
        }
        if self.last_draw_owner.as_deref() == Some(player_id) {
            self.last_draw_owner = None;
            self.last_draw = None;
            self.last_draw_id = None;
        }
    }

    fn play(
        &mut self,
        player_id: &str,
        card_ids: Vec<u32>,
        target: Option<String>,
        named: Option<CardKind>,
    ) -> Result<(), String> {
        self.require_turn(player_id)?;
        if self.phase != Phase::Play {
            return Err("You cannot play a card right now.".into());
        }
        if card_ids.is_empty() {
            return Err("Choose a card.".into());
        }
        let preview = self.cards_in_hand(player_id, &card_ids)?;
        let mut pending = self.classify(&preview, target, named)?;
        let cards = self.take_cards(player_id, &card_ids)?;
        pending.actor = player_id.to_string();
        pending.cards = cards.clone();
        for card in cards {
            self.discard.push(card);
        }
        let label = play_label(&pending);
        self.log
            .push(format!("{} played {}.", self.name_of(player_id), label));
        self.pending = Some(pending);
        self.nope_count = 0;
        self.open_nope(player_id);
        Ok(())
    }

    fn classify(
        &self,
        cards: &[Card],
        target: Option<String>,
        named: Option<CardKind>,
    ) -> Result<Pending, String> {
        match cards.len() {
            1 => {
                let kind = cards[0].kind;
                if kind.is_cat() {
                    return Err("A single cat card cannot be played.".into());
                }
                if matches!(
                    kind,
                    CardKind::Nope | CardKind::Defuse | CardKind::ExplodingKitten
                ) {
                    return Err("That card cannot be played now.".into());
                }
                if kind == CardKind::Favor {
                    let target = self.require_target(target)?;
                    return Ok(Pending {
                        actor: String::new(),
                        cards: cards.to_vec(),
                        play: PendingPlay::Single(kind),
                        target: Some(target),
                    });
                }
                Ok(Pending {
                    actor: String::new(),
                    cards: cards.to_vec(),
                    play: PendingPlay::Single(kind),
                    target: None,
                })
            }
            2 | 3 => {
                let kind = cards[0].kind;
                if cards.iter().any(|card| card.kind != kind) {
                    return Err("Those cards do not match.".into());
                }
                if kind == CardKind::ExplodingKitten {
                    return Err("Those cards cannot be played.".into());
                }
                let target = self.require_target(target)?;
                let play = if cards.len() == 2 {
                    PendingPlay::Pair
                } else {
                    let named = named.ok_or("Name the card you want.")?;
                    PendingPlay::Triple { named }
                };
                Ok(Pending {
                    actor: String::new(),
                    cards: cards.to_vec(),
                    play,
                    target: Some(target),
                })
            }
            _ => Err("Play one card, a matching pair, or three of a kind.".into()),
        }
    }

    fn require_target(&self, target: Option<String>) -> Result<String, String> {
        let target = target.ok_or("Choose a player.")?;
        let player = self
            .players
            .iter()
            .find(|player| player.id == target)
            .ok_or("That player is not in the game.")?;
        if !player.alive {
            return Err("That player is out.".into());
        }
        if player.id == self.current {
            return Err("Choose another player.".into());
        }
        Ok(target)
    }

    fn draw(&mut self, player_id: &str) -> Result<(), String> {
        self.require_turn(player_id)?;
        if self.phase != Phase::Play {
            return Err("You cannot draw right now.".into());
        }
        let card = self.draw.first().cloned().ok_or("The draw pile is empty.")?;
        self.draw.remove(0);
        self.peek_owner = None;
        self.peek.clear();
        if card.kind == CardKind::ExplodingKitten {
            self.log
                .push(format!("{} drew an Exploding Kitten.", self.name_of(player_id)));
            self.drawn_kitten = Some(card);
            if self.hand_has(player_id, CardKind::Defuse) {
                self.phase = Phase::Defuse;
            } else {
                self.explode(player_id);
            }
            return Ok(());
        }
        self.player_mut(player_id)?.hand.push(card.clone());
        self.last_draw_owner = Some(player_id.to_string());
        self.last_draw = Some(card.kind);
        self.last_draw_id = Some(card.id);
        self.log
            .push(format!("{} drew a card.", self.name_of(player_id)));
        self.end_one_turn();
        Ok(())
    }

    fn nope(&mut self, player_id: &str) -> Result<(), String> {
        if self.phase != Phase::Nope {
            return Err("There is nothing to Nope.".into());
        }
        if !self.awaiting.iter().any(|id| id == player_id) {
            return Err("You cannot Nope right now.".into());
        }
        let card = self.remove_kind(player_id, CardKind::Nope)?;
        self.discard.push(card);
        self.nope_count += 1;
        self.log
            .push(format!("{} played Nope.", self.name_of(player_id)));
        self.open_nope(player_id);
        Ok(())
    }

    fn pass_nope(&mut self, player_id: &str) -> Result<(), String> {
        if self.phase != Phase::Nope {
            return Err("There is no Nope window.".into());
        }
        let before = self.awaiting.len();
        self.awaiting.retain(|id| id != player_id);
        if self.awaiting.len() == before {
            return Err("You are not being asked to Nope.".into());
        }
        if self.awaiting.is_empty() {
            self.finish_nope()?;
        }
        Ok(())
    }

    fn open_nope(&mut self, actor: &str) {
        self.phase = Phase::Nope;
        self.window_actor = actor.to_string();
        self.awaiting = self
            .players
            .iter()
            .filter(|player| {
                player.alive
                    && player.id != actor
                    && player.hand.iter().any(|card| card.kind == CardKind::Nope)
            })
            .map(|player| player.id.clone())
            .collect();
        if self.awaiting.is_empty() {
            let _ = self.finish_nope();
        }
    }

    fn finish_nope(&mut self) -> Result<(), String> {
        let pending = self.pending.take().ok_or("Nothing to resolve.")?;
        if self.nope_count % 2 == 1 {
            self.log.push("The play was noped.".into());
            self.phase = Phase::Play;
            self.awaiting.clear();
            return Ok(());
        }
        self.resolve(pending)
    }

    fn resolve(&mut self, mut pending: Pending) -> Result<(), String> {
        pending.actor = self.current.clone();
        match pending.play {
            PendingPlay::Single(CardKind::Attack) => {
                let next = self.next_living(&self.current);
                // A fresh Attack gives 2 turns. An Attack played while already
                // attacked passes the remaining owed turns plus 2.
                let owed = if self.under_attack {
                    self.turns_remaining.saturating_add(2)
                } else {
                    2
                };
                self.log.push(format!(
                    "{} must take {} turns.",
                    self.name_of(&next),
                    owed
                ));
                self.current = next;
                self.turns_remaining = owed;
                self.under_attack = true;
                self.peek_owner = None;
                self.peek.clear();
                self.phase = Phase::Play;
            }
            PendingPlay::Single(CardKind::Skip) => {
                self.log
                    .push(format!("{} skipped the draw.", self.name_of(&self.current)));
                self.end_one_turn();
            }
            PendingPlay::Single(CardKind::Favor) => {
                let target = pending.target.clone().ok_or("Favor needs a target.")?;
                if self.player(&target)?.hand.is_empty() {
                    self.log.push(format!(
                        "{} had no card to give.",
                        self.name_of(&target)
                    ));
                    self.phase = Phase::Play;
                } else {
                    self.favor_target = Some(target);
                    self.phase = Phase::Favor;
                }
            }
            PendingPlay::Single(CardKind::Shuffle) => {
                self.draw.shuffle(&mut self.rng);
                self.peek_owner = None;
                self.peek.clear();
                self.log.push("The draw pile was shuffled.".into());
                self.phase = Phase::Play;
            }
            PendingPlay::Single(CardKind::SeeTheFuture) => {
                let count = self.draw.len().min(3);
                self.peek = self.draw.iter().take(count).map(|card| card.kind).collect();
                self.peek_owner = Some(self.current.clone());
                self.phase = Phase::SeeFuture;
            }
            PendingPlay::Single(_) => return Err("That play cannot resolve.".into()),
            PendingPlay::Pair => {
                let target = pending.target.clone().ok_or("Choose a player.")?;
                self.steal_random(&target)?;
                self.phase = Phase::Play;
            }
            PendingPlay::Triple { named } => {
                let target = pending.target.clone().ok_or("Choose a player.")?;
                self.steal_named(&target, named)?;
                self.phase = Phase::Play;
            }
        }
        self.awaiting.clear();
        Ok(())
    }

    fn steal_random(&mut self, target: &str) -> Result<(), String> {
        let actor = self.current.clone();
        let len = self.player(target)?.hand.len();
        if len == 0 {
            self.log.push(format!(
                "{} had no card to steal.",
                self.name_of(target)
            ));
            return Ok(());
        }
        let index = self.rng.gen_range(0..len);
        let card = self.player_mut(target)?.hand.remove(index);
        self.notice_owner = Some(actor.clone());
        self.notice = Some(format!("You stole {}.", card.kind.title()));
        self.player_mut(&actor)?.hand.push(card);
        self.log.push(format!(
            "{} stole a card from {}.",
            self.name_of(&actor),
            self.name_of(target)
        ));
        Ok(())
    }

    fn steal_named(&mut self, target: &str, named: CardKind) -> Result<(), String> {
        let actor = self.current.clone();
        let found = self
            .player(target)?
            .hand
            .iter()
            .position(|card| card.kind == named);
        self.log.push(format!(
            "{} asked {} for {}.",
            self.name_of(&actor),
            self.name_of(target),
            named.title()
        ));
        if let Some(index) = found {
            let card = self.player_mut(target)?.hand.remove(index);
            self.player_mut(&actor)?.hand.push(card);
            self.notice_owner = Some(actor);
            self.notice = Some(format!("You took {}.", named.title()));
        } else {
            self.notice_owner = Some(actor);
            self.notice = Some(format!("{} did not have {}.", self.name_of(target), named.title()));
        }
        Ok(())
    }

    fn favor_give(&mut self, player_id: &str, card_id: u32) -> Result<(), String> {
        if self.phase != Phase::Favor {
            return Err("Nobody is asking for a favor.".into());
        }
        if self.favor_target.as_deref() != Some(player_id) {
            return Err("The favor is not yours to give.".into());
        }
        let index = self
            .player(player_id)?
            .hand
            .iter()
            .position(|card| card.id == card_id)
            .ok_or("That card is not in your hand.")?;
        let card = self.player_mut(player_id)?.hand.remove(index);
        let actor = self.current.clone();
        self.notice_owner = Some(actor.clone());
        self.notice = Some(format!("{} gave you {}.", self.name_of(player_id), card.kind.title()));
        self.player_mut(&actor)?.hand.push(card);
        self.log.push(format!(
            "{} gave {} a card.",
            self.name_of(player_id),
            self.name_of(&actor)
        ));
        self.favor_target = None;
        self.phase = Phase::Play;
        Ok(())
    }

    fn defuse(&mut self, player_id: &str) -> Result<(), String> {
        self.require_turn(player_id)?;
        if self.phase != Phase::Defuse {
            return Err("There is no kitten to defuse.".into());
        }
        let card = self.remove_kind(player_id, CardKind::Defuse)?;
        self.discard.push(card);
        self.phase = Phase::DefuseInsert;
        Ok(())
    }

    fn insert(&mut self, player_id: &str, index: usize) -> Result<(), String> {
        self.require_turn(player_id)?;
        if self.phase != Phase::DefuseInsert {
            return Err("There is no kitten to put back.".into());
        }
        if index > self.draw.len() {
            return Err("That position is not in the draw pile.".into());
        }
        let kitten = self.drawn_kitten.take().ok_or("The kitten is missing.")?;
        self.draw.insert(index, kitten);
        self.log
            .push(format!("{} defused the kitten.", self.name_of(player_id)));
        self.end_one_turn();
        Ok(())
    }

    fn ack_peek(&mut self, player_id: &str) -> Result<(), String> {
        if self.phase != Phase::SeeFuture || self.peek_owner.as_deref() != Some(player_id) {
            return Err("You are not looking at the future.".into());
        }
        self.phase = Phase::Play;
        self.peek_owner = None;
        self.peek.clear();
        Ok(())
    }

    fn explode(&mut self, player_id: &str) {
        let name = self.name_of(player_id);
        let kitten = self.drawn_kitten.take();
        if let Ok(player) = self.player_mut(player_id) {
            player.alive = false;
            player.exploded_kitten = kitten;
            player.out_of_play.append(&mut player.hand);
        }
        self.log.push(format!("{name} exploded."));
        let living: Vec<String> = self
            .players
            .iter()
            .filter(|player| player.alive)
            .map(|player| player.id.clone())
            .collect();
        if living.len() == 1 {
            self.winner = Some(living[0].clone());
            self.phase = Phase::GameOver;
            self.log
                .push(format!("{} wins.", self.name_of(&living[0])));
            return;
        }
        self.current = self.next_living(player_id);
        self.turns_remaining = 1;
        self.under_attack = false;
        self.phase = Phase::Play;
    }

    fn end_one_turn(&mut self) {
        self.peek_owner = None;
        self.peek.clear();
        self.turns_remaining = self.turns_remaining.saturating_sub(1);
        if self.turns_remaining == 0 {
            self.current = self.next_living(&self.current);
            self.turns_remaining = 1;
            self.under_attack = false;
        }
        self.phase = Phase::Play;
    }

    fn require_turn(&self, player_id: &str) -> Result<(), String> {
        if self.current != player_id {
            return Err("It is not your turn.".into());
        }
        if !self.player(player_id)?.alive {
            return Err("You are out of the game.".into());
        }
        Ok(())
    }

    fn cards_in_hand(&self, player_id: &str, ids: &[u32]) -> Result<Vec<Card>, String> {
        let mut cards = Vec::new();
        for id in ids {
            if cards.iter().any(|card: &Card| card.id == *id) {
                return Err("That card was chosen twice.".into());
            }
            let card = self
                .player(player_id)?
                .hand
                .iter()
                .find(|card| card.id == *id)
                .cloned()
                .ok_or("That card is not in your hand.")?;
            cards.push(card);
        }
        Ok(cards)
    }

    fn take_cards(&mut self, player_id: &str, ids: &[u32]) -> Result<Vec<Card>, String> {
        let mut cards = Vec::new();
        for id in ids {
            let player = self.player(player_id)?;
            if !player.hand.iter().any(|card| card.id == *id) {
                return Err("That card is not in your hand.".into());
            }
            if cards.iter().any(|card: &Card| card.id == *id) {
                return Err("That card was chosen twice.".into());
            }
            let index = player
                .hand
                .iter()
                .position(|card| card.id == *id)
                .unwrap();
            cards.push(self.player_mut(player_id)?.hand.remove(index));
        }
        Ok(cards)
    }

    fn remove_kind(&mut self, player_id: &str, kind: CardKind) -> Result<Card, String> {
        let index = self
            .player(player_id)?
            .hand
            .iter()
            .position(|card| card.kind == kind)
            .ok_or("You do not have that card.")?;
        Ok(self.player_mut(player_id)?.hand.remove(index))
    }

    fn hand_has(&self, player_id: &str, kind: CardKind) -> bool {
        self.player(player_id)
            .map(|player| player.hand.iter().any(|card| card.kind == kind))
            .unwrap_or(false)
    }

    fn next_living(&self, from: &str) -> String {
        let start = self
            .players
            .iter()
            .position(|player| player.id == from)
            .unwrap_or(0);
        for step in 1..=self.players.len() {
            let player = &self.players[(start + step) % self.players.len()];
            if player.alive {
                return player.id.clone();
            }
        }
        from.to_string()
    }

    fn player(&self, id: &str) -> Result<&Player, String> {
        self.players
            .iter()
            .find(|player| player.id == id)
            .ok_or_else(|| "Unknown player.".into())
    }

    fn player_mut(&mut self, id: &str) -> Result<&mut Player, String> {
        self.players
            .iter_mut()
            .find(|player| player.id == id)
            .ok_or_else(|| "Unknown player.".into())
    }

    fn name_of(&self, id: &str) -> String {
        self.player(id)
            .map(|player| player.name.clone())
            .unwrap_or_else(|_| "Someone".into())
    }

    pub fn set_connected(&mut self, player_id: &str, connected: bool) {
        if let Some(player) = self.players.iter_mut().find(|player| player.id == player_id) {
            player.connected = connected;
        }
    }

    pub fn forfeit(&mut self, player_id: &str) -> Result<(), String> {
        if self.phase == Phase::GameOver {
            self.set_connected(player_id, false);
            return Ok(());
        }
        if !self.player(player_id)?.alive {
            self.set_connected(player_id, false);
            return Ok(());
        }

        let name = self.name_of(player_id);
        let was_current = self.current == player_id;
        self.awaiting.retain(|id| id != player_id);

        if self.peek_owner.as_deref() == Some(player_id) {
            self.peek_owner = None;
            self.peek.clear();
        }
        if self.favor_target.as_deref() == Some(player_id) {
            self.favor_target = None;
            if !was_current {
                self.phase = Phase::Play;
            }
        }

        if was_current && self.phase == Phase::DefuseInsert {
            if let Some(kitten) = self.drawn_kitten.take() {
                let index = if self.draw.is_empty() {
                    0
                } else {
                    self.rng.gen_range(0..=self.draw.len())
                };
                self.draw.insert(index, kitten);
            }
        }

        let held_kitten = if was_current && self.phase == Phase::Defuse {
            self.drawn_kitten.take()
        } else {
            None
        };

        if let Ok(player) = self.player_mut(player_id) {
            player.alive = false;
            player.connected = false;
            player.exploded_kitten = held_kitten;
            player.out_of_play.append(&mut player.hand);
        }
        self.log.push(format!("{name} left the game."));

        if was_current {
            self.pending = None;
            self.awaiting.clear();
            self.nope_count = 0;
            self.favor_target = None;
            self.peek_owner = None;
            self.peek.clear();
            self.drawn_kitten = None;
        } else if self.phase == Phase::Nope && self.awaiting.is_empty() {
            self.finish_nope()?;
        } else if self.phase == Phase::SeeFuture && self.peek_owner.is_none() {
            self.phase = Phase::Play;
        }

        let living: Vec<String> = self
            .players
            .iter()
            .filter(|player| player.alive)
            .map(|player| player.id.clone())
            .collect();
        if living.is_empty() {
            self.phase = Phase::GameOver;
            return Ok(());
        }
        if living.len() == 1 {
            self.winner = Some(living[0].clone());
            self.phase = Phase::GameOver;
            self.pending = None;
            self.awaiting.clear();
            self.favor_target = None;
            self.log
                .push(format!("{} wins.", self.name_of(&living[0])));
            return Ok(());
        }
        if was_current || !self.players.iter().any(|player| player.id == self.current && player.alive)
        {
            self.current = self.next_living(player_id);
            self.turns_remaining = 1;
            self.under_attack = false;
            self.phase = Phase::Play;
        }
        Ok(())
    }
}

fn play_label(pending: &Pending) -> String {
    match &pending.play {
        PendingPlay::Single(kind) => kind.title().to_string(),
        PendingPlay::Pair => format!("a pair of {}", pending.cards[0].kind.title()),
        PendingPlay::Triple { named } => format!(
            "three {} and asked for {}",
            pending.cards[0].kind.title(),
            named.title()
        ),
    }
}
