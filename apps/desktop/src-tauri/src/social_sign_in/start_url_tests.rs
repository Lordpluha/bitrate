use super::start_url;

const CHALLENGE: &str = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";

#[test]
fn starts_a_native_sign_in_on_the_api() {
    assert_eq!(
        start_url("https://api.example.com", "google", CHALLENGE).as_deref(),
        Some(
            "https://api.example.com/api/v1/auth/oauth/google?acceptLegal=true&client=native&codeChallenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"
        ),
    );
    assert!(start_url("https://api.example.com", "facebook", CHALLENGE).is_some());
}

#[test]
fn refuses_a_provider_the_api_does_not_have() {
    assert_eq!(
        start_url("https://api.example.com", "apple", CHALLENGE),
        None
    );
    assert_eq!(
        start_url("https://api.example.com", "../admin", CHALLENGE),
        None
    );
}

#[test]
fn refuses_a_challenge_that_is_not_s256_base64url() {
    assert_eq!(
        start_url("https://api.example.com", "google", "short"),
        None
    );
    assert_eq!(
        start_url(
            "https://api.example.com",
            "google",
            &format!("{}=", &CHALLENGE[..42])
        ),
        None,
    );
    assert_eq!(
        start_url(
            "https://api.example.com",
            "google",
            &format!("{}&next=x", &CHALLENGE[..36])
        ),
        None,
    );
}
