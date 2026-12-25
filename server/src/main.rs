use std::collections::HashMap;
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;

use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::State;
use axum::response::IntoResponse;
use axum::routing::get;
use axum::Router;
use exploding_kittens_server::game::engine::GameAction;
use exploding_kittens_server::protocol::{ClientMessage, ServerMessage};
use exploding_kittens_server::rooms::{parse_named, Rooms};
use futures_util::{SinkExt, StreamExt};
use tokio::sync::{mpsc, Mutex};
use tower_http::cors::CorsLayer;
use tower_http::services::{ServeDir, ServeFile};
use uuid::Uuid;

#[derive(Clone)]
struct AppState {
    rooms: Arc<Mutex<Rooms>>,
    clients: Arc<Mutex<HashMap<String, Client>>>,
}

struct Client {
    room: Option<String>,
    player_id: Option<String>,
    tx: mpsc::UnboundedSender<String>,
}

#[tokio::main]
async fn main() {
    let state = AppState {
        rooms: Arc::new(Mutex::new(Rooms::default())),
        clients: Arc::new(Mutex::new(HashMap::new())),
    };

    let dist = dist_dir();
    let mut app = Router::new()
        .route("/ws", get(ws_handler))
        .route("/health", get(|| async { "ok" }))
        .layer(CorsLayer::permissive())
        .with_state(state);

    if dist.join("index.html").exists() {
        let index = dist.join("index.html");
        app = app.fallback_service(ServeDir::new(dist).fallback(ServeFile::new(index)));
    }

    let port = std::env::var("PORT")
        .ok()
        .and_then(|value| value.parse().ok())
        .unwrap_or(8787);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    let listener = tokio::net::TcpListener::bind(addr).await.expect("bind");
    println!("exploding kittens server on {addr}");
    axum::serve(listener, app).await.expect("server");
}

fn dist_dir() -> PathBuf {
    let from_env = std::env::var("CLIENT_DIST").ok().map(PathBuf::from);
    from_env.unwrap_or_else(|| PathBuf::from("dist"))
}

async fn ws_handler(ws: WebSocketUpgrade, State(state): State<AppState>) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, state))
}

async fn handle_socket(socket: WebSocket, state: AppState) {
    let (mut sink, mut stream) = socket.split();
    let (tx, mut rx) = mpsc::unbounded_channel::<String>();
    let client_id = Uuid::new_v4().to_string();
    state.clients.lock().await.insert(
        client_id.clone(),
        Client {
            room: None,
            player_id: None,
            tx: tx.clone(),
        },
    );

    let writer = tokio::spawn(async move {
        while let Some(text) = rx.recv().await {
            if sink.send(Message::Text(text)).await.is_err() {
                break;
            }
        }
    });

    while let Some(Ok(message)) = stream.next().await {
        let Message::Text(text) = message else {
            continue;
        };
        if let Err(error) = handle_text(&state, &client_id, &text).await {
            let _ = tx.send(error_json(&error));
        }
    }

    let departed = {
        let mut clients = state.clients.lock().await;
        clients.remove(&client_id)
    };
    if let Some(client) = departed {
        if let (Some(code), Some(player_id)) = (client.room, client.player_id) {
            let still_seated = {
                let clients = state.clients.lock().await;
                clients.values().any(|other| {
                    other.room.as_deref() == Some(code.as_str())
                        && other.player_id.as_deref() == Some(player_id.as_str())
                })
            };
            if !still_seated {
                state.rooms.lock().await.disconnect(&code, &player_id);
                broadcast(&state, &code).await;
            }
        }
    }
    writer.abort();
}

async fn handle_text(state: &AppState, client_id: &str, text: &str) -> Result<(), String> {
    let message: ClientMessage =
        serde_json::from_str(text).map_err(|_| "That message could not be read.".to_string())?;

    match message {
        ClientMessage::Create { name } => {
            let joined = state.rooms.lock().await.create(&name)?;
            bind(state, client_id, &joined.code, &joined.player_id).await;
            send_welcome(state, client_id, &joined).await?;
            broadcast(state, &joined.code).await;
        }
        ClientMessage::Join { code, name } => {
            let joined = state.rooms.lock().await.join(&code, &name)?;
            bind(state, client_id, &joined.code, &joined.player_id).await;
            send_welcome(state, client_id, &joined).await?;
            broadcast(state, &joined.code).await;
        }
        ClientMessage::Reconnect { code, token } => {
            let joined = state.rooms.lock().await.reconnect(&code, &token)?;
            bind(state, client_id, &joined.code, &joined.player_id).await;
            send_welcome(state, client_id, &joined).await?;
            broadcast(state, &joined.code).await;
        }
        ClientMessage::Leave => {
            let (code, player_id) = identity(state, client_id).await?;
            unbind(state, client_id).await;
            state.rooms.lock().await.leave(&code, &player_id)?;
            broadcast(state, &code).await;
        }
        other => {
            let (code, player_id) = identity(state, client_id).await?;
            {
                let mut rooms = state.rooms.lock().await;
                match other {
                    ClientMessage::SetFaster { faster } => {
                        rooms.set_faster(&code, &player_id, faster)?
                    }
                    ClientMessage::Start => rooms.start(&code, &player_id)?,
                    ClientMessage::Play {
                        card_ids,
                        target_id,
                        named,
                    } => rooms.act(
                        &code,
                        &player_id,
                        GameAction::Play {
                            card_ids,
                            target: target_id,
                            named: parse_named(named)?,
                        },
                    )?,
                    ClientMessage::Draw => rooms.act(&code, &player_id, GameAction::Draw)?,
                    ClientMessage::Nope => rooms.act(&code, &player_id, GameAction::Nope)?,
                    ClientMessage::PassNope => rooms.act(&code, &player_id, GameAction::PassNope)?,
                    ClientMessage::FavorGive { card_id } => {
                        rooms.act(&code, &player_id, GameAction::FavorGive { card_id })?
                    }
                    ClientMessage::Defuse => rooms.act(&code, &player_id, GameAction::Defuse)?,
                    ClientMessage::Insert { index } => {
                        rooms.act(&code, &player_id, GameAction::Insert { index })?
                    }
                    ClientMessage::AckPeek => rooms.act(&code, &player_id, GameAction::AckPeek)?,
                    ClientMessage::Create { .. }
                    | ClientMessage::Join { .. }
                    | ClientMessage::Reconnect { .. }
                    | ClientMessage::Leave => {}
                }
            }
            broadcast(state, &code).await;
        }
    }
    Ok(())
}

async fn bind(state: &AppState, client_id: &str, code: &str, player_id: &str) {
    let mut clients = state.clients.lock().await;
    if let Some(client) = clients.get_mut(client_id) {
        client.room = Some(code.to_string());
        client.player_id = Some(player_id.to_string());
    }
}

async fn unbind(state: &AppState, client_id: &str) {
    let mut clients = state.clients.lock().await;
    if let Some(client) = clients.get_mut(client_id) {
        client.room = None;
        client.player_id = None;
    }
}

async fn identity(state: &AppState, client_id: &str) -> Result<(String, String), String> {
    let clients = state.clients.lock().await;
    let client = clients.get(client_id).ok_or("Not connected.")?;
    match (&client.room, &client.player_id) {
        (Some(code), Some(player_id)) => Ok((code.clone(), player_id.clone())),
        _ => Err("Join a game first.".into()),
    }
}

async fn send_welcome(
    state: &AppState,
    client_id: &str,
    joined: &exploding_kittens_server::rooms::Joined,
) -> Result<(), String> {
    let view = state
        .rooms
        .lock()
        .await
        .view(&joined.code, &joined.player_id)?;
    let payload = serde_json::to_string(&ServerMessage::Welcome {
        player_id: joined.player_id.clone(),
        token: joined.token.clone(),
        code: joined.code.clone(),
        view,
    })
    .map_err(|_| "Could not send the game.".to_string())?;
    send_to(state, client_id, payload).await;
    Ok(())
}

async fn broadcast(state: &AppState, code: &str) {
    let targets: Vec<(String, String)> = {
        let clients = state.clients.lock().await;
        clients
            .iter()
            .filter(|(_, client)| client.room.as_deref() == Some(code))
            .filter_map(|(id, client)| {
                client
                    .player_id
                    .as_ref()
                    .map(|player_id| (id.clone(), player_id.clone()))
            })
            .collect()
    };
    for (client_id, player_id) in targets {
        let view = state.rooms.lock().await.view(code, &player_id);
        if let Ok(view) = view {
            let payload = serde_json::to_string(&ServerMessage::State { view }).unwrap_or_default();
            send_to(state, &client_id, payload).await;
        }
    }
}

async fn send_to(state: &AppState, client_id: &str, payload: String) {
    let clients = state.clients.lock().await;
    if let Some(client) = clients.get(client_id) {
        let _ = client.tx.send(payload);
    }
}

fn error_json(message: &str) -> String {
    serde_json::to_string(&ServerMessage::Error {
        message: message.to_string(),
    })
    .unwrap_or_else(|_| "{\"type\":\"error\",\"message\":\"Something went wrong.\"}".into())
}
