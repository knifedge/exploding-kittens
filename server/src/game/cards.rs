use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum CardKind {
    ExplodingKitten,
    Defuse,
    Attack,
    Skip,
    Favor,
    Shuffle,
    SeeTheFuture,
    Nope,
    Tacocat,
    Cattermelon,
    PotatoCat,
    BeardCat,
    RainbowRalphingCat,
}

impl CardKind {
    pub fn title(self) -> &'static str {
        match self {
            CardKind::ExplodingKitten => "Exploding Kitten",
            CardKind::Defuse => "Defuse",
            CardKind::Attack => "Attack",
            CardKind::Skip => "Skip",
            CardKind::Favor => "Favor",
            CardKind::Shuffle => "Shuffle",
            CardKind::SeeTheFuture => "See the Future",
            CardKind::Nope => "Nope",
            CardKind::Tacocat => "Tacocat",
            CardKind::Cattermelon => "Cattermelon",
            CardKind::PotatoCat => "Potato Cat",
            CardKind::BeardCat => "Beard Cat",
            CardKind::RainbowRalphingCat => "Rainbow-Ralphing Cat",
        }
    }

    pub fn is_cat(self) -> bool {
        matches!(
            self,
            CardKind::Tacocat
                | CardKind::Cattermelon
                | CardKind::PotatoCat
                | CardKind::BeardCat
                | CardKind::RainbowRalphingCat
        )
    }

    pub fn parse(value: &str) -> Option<Self> {
        Some(match value {
            "explodingKitten" | "Exploding Kitten" => CardKind::ExplodingKitten,
            "defuse" | "Defuse" => CardKind::Defuse,
            "attack" | "Attack" => CardKind::Attack,
            "skip" | "Skip" => CardKind::Skip,
            "favor" | "Favor" => CardKind::Favor,
            "shuffle" | "Shuffle" => CardKind::Shuffle,
            "seeTheFuture" | "See the Future" => CardKind::SeeTheFuture,
            "nope" | "Nope" => CardKind::Nope,
            "tacocat" | "Tacocat" => CardKind::Tacocat,
            "cattermelon" | "Cattermelon" => CardKind::Cattermelon,
            "potatoCat" | "Potato Cat" => CardKind::PotatoCat,
            "beardCat" | "Beard Cat" => CardKind::BeardCat,
            "rainbowRalphingCat" | "Rainbow-Ralphing Cat" => CardKind::RainbowRalphingCat,
            _ => return None,
        })
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Card {
    pub id: u32,
    pub kind: CardKind,
}

pub fn full_deck() -> Vec<Card> {
    let mut cards = Vec::new();
    let mut id = 1;
    let push = |kind: CardKind, count: u32, cards: &mut Vec<Card>, id: &mut u32| {
        for _ in 0..count {
            cards.push(Card { id: *id, kind });
            *id += 1;
        }
    };
    push(CardKind::ExplodingKitten, 4, &mut cards, &mut id);
    push(CardKind::Defuse, 6, &mut cards, &mut id);
    push(CardKind::Attack, 4, &mut cards, &mut id);
    push(CardKind::Skip, 4, &mut cards, &mut id);
    push(CardKind::Favor, 4, &mut cards, &mut id);
    push(CardKind::Shuffle, 4, &mut cards, &mut id);
    push(CardKind::SeeTheFuture, 5, &mut cards, &mut id);
    push(CardKind::Nope, 5, &mut cards, &mut id);
    for kind in [
        CardKind::Tacocat,
        CardKind::Cattermelon,
        CardKind::PotatoCat,
        CardKind::BeardCat,
        CardKind::RainbowRalphingCat,
    ] {
        push(kind, 4, &mut cards, &mut id);
    }
    cards
}
