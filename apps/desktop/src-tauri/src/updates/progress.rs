//! Turns download chunks into whole percents, so the renderer hears at most 101 updates.

/// How much of an update package has arrived.
#[derive(Default)]
pub struct DownloadProgress {
    received: u64,
    reported: Option<u8>,
}

impl DownloadProgress {
    /// Adds a chunk; returns the new percentage when it changed, and nothing while the server
    /// has not said how large the package is.
    pub fn advance(&mut self, chunk: usize, total: Option<u64>) -> Option<u8> {
        self.received += chunk as u64;
        let total = total.filter(|total| *total > 0)?;
        let percent = (self.received.min(total) * 100 / total) as u8;
        if self.reported == Some(percent) {
            return None;
        }
        self.reported = Some(percent);
        Some(percent)
    }
}

#[cfg(test)]
#[path = "progress_tests.rs"]
mod tests;
