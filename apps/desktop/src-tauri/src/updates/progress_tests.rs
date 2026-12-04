use super::DownloadProgress;

#[test]
fn reports_each_percentage_once() {
    let mut progress = DownloadProgress::default();
    assert_eq!(progress.advance(100, Some(1000)), Some(10));
    assert_eq!(progress.advance(1, Some(1000)), None);
    assert_eq!(progress.advance(899, Some(1000)), Some(100));
}

#[test]
fn never_goes_past_one_hundred() {
    let mut progress = DownloadProgress::default();
    assert_eq!(progress.advance(2000, Some(1000)), Some(100));
}

#[test]
fn says_nothing_without_a_total_size() {
    let mut progress = DownloadProgress::default();
    assert_eq!(progress.advance(500, None), None);
    assert_eq!(progress.advance(500, Some(0)), None);
}
