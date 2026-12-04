//! The update the listener was offered, and its package once downloaded.

use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use tauri_plugin_updater::Update;

/// An offered update and, after the download, its verified package.
#[derive(Clone)]
pub struct Pending {
    pub update: Update,
    pub package: Option<Arc<Vec<u8>>>,
}

/// Managed state shared by the update commands.
#[derive(Default)]
pub struct PendingUpdate(Mutex<Option<Pending>>);

impl PendingUpdate {
    pub fn get(&self) -> Option<Pending> {
        self.lock().clone()
    }

    /// Remembers what a check found. A package already downloaded for the same version is kept.
    pub fn offer(&self, update: Option<Update>) {
        let mut pending = self.lock();
        let package = match (&*pending, &update) {
            (Some(old), Some(new)) if old.update.version == new.version => old.package.clone(),
            _ => None,
        };
        *pending = update.map(|update| Pending { update, package });
    }

    /// Stores the package, unless a newer check has replaced the update it belongs to.
    pub fn downloaded(&self, version: &str, package: Vec<u8>) {
        if let Some(pending) = self.lock().as_mut() {
            if pending.update.version == version {
                pending.package = Some(Arc::new(package));
            }
        }
    }

    /// The value is replaced whole, so it stays valid even if a holder of the lock panicked.
    fn lock(&self) -> MutexGuard<'_, Option<Pending>> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }
}
