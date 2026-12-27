//! Google and Facebook sign-in: the renderer asks, Rust opens the API in the system browser.
//!
//! The renderer never learns the API address or gets the opener: it passes a provider and its
//! PKCE challenge, and this command builds the one URL that may be opened. The browser comes
//! back on `bitrate://auth/callback`, which `deep_link` routes to the renderer's callback screen.

mod start_url;

use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;

use crate::config::api_base_url;
use start_url::start_url;

/// Opens the system browser on the API's native sign-in start for `provider`. Rejects an unknown
/// provider or a malformed challenge without opening anything.
#[tauri::command]
pub fn start_social_sign_in(
    app: AppHandle,
    provider: String,
    code_challenge: String,
) -> Result<(), String> {
    let url = start_url(api_base_url(), &provider, &code_challenge)
        .ok_or_else(|| "unsupported provider or malformed PKCE challenge".to_owned())?;
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|error| format!("could not open the browser: {error}"))
}
