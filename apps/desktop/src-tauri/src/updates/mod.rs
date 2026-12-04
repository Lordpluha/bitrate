//! In-app updates: check the latest GitHub Release, download its signed package, install it and
//! restart. The renderer drives these commands through `src/shared/native/updateCommands.ts`.

mod pending;
mod progress;

use std::fmt::Display;

use tauri::{AppHandle, State};
use tauri_plugin_updater::UpdaterExt;

use crate::events::emit_update_progress;
pub use pending::PendingUpdate;
use progress::DownloadProgress;

const NOTHING_TO_INSTALL: &str = "there is no update to install";

/// The running version, for Settings.
#[tauri::command]
pub fn app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

/// The newer version on offer, if any. `tauri dev` never offers one: it has no installed package
/// to replace.
#[tauri::command]
pub async fn check_for_update(
    app: AppHandle,
    pending: State<'_, PendingUpdate>,
) -> Result<Option<String>, String> {
    if tauri::is_dev() {
        return Ok(None);
    }
    let update = app
        .updater()
        .map_err(describe)?
        .check()
        .await
        .map_err(describe)?;
    let version = update.as_ref().map(|update| update.version.clone());
    pending.offer(update);
    Ok(version)
}

/// Downloads the offered update and verifies its signature, reporting progress as events.
#[tauri::command]
pub async fn download_update(
    app: AppHandle,
    pending: State<'_, PendingUpdate>,
) -> Result<(), String> {
    let offered = pending.get().ok_or(NOTHING_TO_INSTALL)?;
    if offered.package.is_some() {
        return Ok(());
    }
    let mut progress = DownloadProgress::default();
    let package = offered
        .update
        .download(
            |chunk, total| {
                if let Some(percent) = progress.advance(chunk, total) {
                    emit_update_progress(&app, percent);
                }
            },
            || {},
        )
        .await
        .map_err(describe)?;
    pending.downloaded(&offered.update.version, package);
    Ok(())
}

/// Installs the downloaded package and restarts. The package is kept, so a declined
/// administrator prompt can be retried. On Windows the installer ends this process itself.
#[tauri::command]
pub async fn install_update(
    app: AppHandle,
    pending: State<'_, PendingUpdate>,
) -> Result<(), String> {
    let offered = pending.get().ok_or(NOTHING_TO_INSTALL)?;
    let package = offered.package.ok_or(NOTHING_TO_INSTALL)?;
    let update = offered.update;
    // Blocks while the system asks for the administrator's password and the package unpacks.
    tauri::async_runtime::spawn_blocking(move || update.install(package.as_slice()))
        .await
        .map_err(describe)?
        .map_err(describe)?;
    app.request_restart();
    Ok(())
}

/// Logs a failure and passes it on; the renderer shows its own translated message.
fn describe(error: impl Display) -> String {
    let message = error.to_string();
    eprintln!("bitrate: update failed: {message}");
    message
}
