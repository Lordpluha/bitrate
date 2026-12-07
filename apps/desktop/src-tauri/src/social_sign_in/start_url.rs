//! The API address a desktop social sign-in starts at.

/// Providers the API signs listeners in with.
const PROVIDERS: [&str; 2] = ["google", "facebook"];

/// An S256 PKCE challenge: a SHA-256 digest in unpadded base64url, always 43 characters.
const CHALLENGE_LENGTH: usize = 43;

/// Where the system browser starts a sign-in with `provider`, or `None` for an unknown provider
/// or a challenge of the wrong shape. `client=native` makes the API end on
/// `bitrate://auth/callback` with a one-time code instead of the web player; the renderer only
/// opens this once the documents were accepted, hence `acceptLegal=true`.
pub fn start_url(api_base: &str, provider: &str, code_challenge: &str) -> Option<String> {
    let is_challenge = code_challenge.len() == CHALLENGE_LENGTH
        && code_challenge
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    if !PROVIDERS.contains(&provider) || !is_challenge {
        return None;
    }
    Some(format!(
        "{api_base}/api/v1/auth/oauth/{provider}?acceptLegal=true&client=native&codeChallenge={code_challenge}"
    ))
}

#[cfg(test)]
#[path = "start_url_tests.rs"]
mod tests;
