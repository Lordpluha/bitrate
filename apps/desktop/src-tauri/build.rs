/// Commands the renderer may call. Listing them here generates one `allow-<command>` permission
/// each; `capabilities/default.json` grants them to the main window.
const COMMANDS: &[&str] = &[
    "app_version",
    "check_for_update",
    "download_update",
    "install_update",
    "start_social_sign_in",
];

fn main() {
    let manifest = tauri_build::AppManifest::new().commands(COMMANDS);
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("failed to run the Tauri build script");
}
