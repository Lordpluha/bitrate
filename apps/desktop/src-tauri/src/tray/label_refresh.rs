//! Linux: announces the tray menu's labels again shortly after launch.
//!
//! GNOME's AppIndicator extension reads the menu's layout first and its labels second. When a
//! `LayoutUpdated` signal lands right behind the first layout reply, as libappindicator's can,
//! the extension cancels the label request and never repeats it: the menu stays blank for the
//! whole run. A label change makes it ask again the next time the menu opens.

use std::time::Duration;

use tauri::{menu::MenuItem, AppHandle, Wry};

/// Long enough for the desktop to have finished reading the menu for the first time.
const REFRESH_DELAY: Duration = Duration::from_secs(5);

/// Schedules one refresh of `items`' labels.
pub fn schedule_label_refresh(app: &AppHandle, items: Vec<MenuItem<Wry>>) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(REFRESH_DELAY).await;
        let refresh = move || {
            for item in &items {
                if let Err(error) = refresh_label(item) {
                    eprintln!("bitrate: tray label refresh failed: {error}");
                }
            }
        };
        if let Err(error) = app.run_on_main_thread(refresh) {
            eprintln!("bitrate: tray label refresh failed: {error}");
        }
    });
}

/// Setting the same text again is not a change and is not announced, so the label gets a
/// trailing space for a moment.
fn refresh_label(item: &MenuItem<Wry>) -> tauri::Result<()> {
    let label = item.text()?;
    item.set_text(format!("{label} "))?;
    item.set_text(label)
}
