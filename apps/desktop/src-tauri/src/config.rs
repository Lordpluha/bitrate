//! Build-time configuration of the native shell.

use std::sync::OnceLock;

/// The API a build talks to when nothing else is set: the API on its default dev port.
const DEFAULT_API_URL: &str = "http://localhost:3000";

/// The API every renderer request is forwarded to, resolved once per launch:
/// `BITRATE_API_URL` in the environment at launch (point an installed build at a local or
/// staging API without rebuilding), else the value compiled in with
/// `BITRATE_API_URL=https://api.example.com pnpm tauri build`, else the dev default.
pub fn api_base_url() -> &'static str {
    static API_BASE: OnceLock<String> = OnceLock::new();
    API_BASE.get_or_init(|| {
        resolve_api_base(
            std::env::var("BITRATE_API_URL").ok().as_deref(),
            option_env!("BITRATE_API_URL"),
        )
    })
}

/// The first non-blank of the launch and build values, or the default, without a trailing `/`.
pub fn resolve_api_base(launch: Option<&str>, build: Option<&str>) -> String {
    [launch, build]
        .into_iter()
        .flatten()
        .map(str::trim)
        .find(|value| !value.is_empty())
        .unwrap_or(DEFAULT_API_URL)
        .trim_end_matches('/')
        .to_owned()
}

/// Loopback ports tried in order for the renderer's origin.
///
/// The port is part of the origin, and the origin owns `localStorage` (theme, player session,
/// settings), so a fixed first choice keeps that state across launches. The fallbacks only
/// matter when another program already holds the first port.
pub const LOOPBACK_PORTS: [u16; 6] = [47810, 47811, 47812, 47813, 47814, 47815];

/// The route the window opens on: the player shell. Signed-out users are sent to login by the
/// renderer's own auth handling.
pub const START_PATH: &str = "/main";

/// Label of the one main window; capabilities and the window-state plugin key on it.
pub const MAIN_WINDOW: &str = "main";

#[cfg(test)]
#[path = "config_tests.rs"]
mod tests;
