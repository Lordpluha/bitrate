use super::resolve_api_base;

#[test]
fn launch_value_wins_over_the_build_value() {
    assert_eq!(
        resolve_api_base(
            Some("http://api.bitrate.localhost"),
            Some("https://api.bitrate.me")
        ),
        "http://api.bitrate.localhost"
    );
}

#[test]
fn build_value_applies_when_nothing_is_set_at_launch() {
    assert_eq!(
        resolve_api_base(None, Some("https://api.bitrate.me")),
        "https://api.bitrate.me"
    );
    assert_eq!(
        resolve_api_base(Some("  "), Some("https://api.bitrate.me")),
        "https://api.bitrate.me"
    );
}

#[test]
fn falls_back_to_the_dev_api() {
    assert_eq!(resolve_api_base(None, None), "http://localhost:3000");
    assert_eq!(
        resolve_api_base(Some(""), Some("")),
        "http://localhost:3000"
    );
}

#[test]
fn drops_a_trailing_slash() {
    assert_eq!(
        resolve_api_base(Some("https://api.bitrate.me/"), None),
        "https://api.bitrate.me"
    );
}
