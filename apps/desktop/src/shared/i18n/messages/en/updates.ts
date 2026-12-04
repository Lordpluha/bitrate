export const updates = {
  title: 'Bitrate {version} is available',
  whatsNew: "What's new",
  update: 'Update',
  later: 'Later',
  restart: 'Restart',
  status: {
    available: 'It downloads only after you press Update.',
    downloading: 'Downloading…',
    downloadingPercent: 'Downloading… {percent}%',
    downloadFailed: 'The update could not be downloaded. Check your connection and try again.',
    ready: 'Downloaded. Music stops while Bitrate restarts.',
    installing: 'Installing… Your system may ask for an administrator password.',
    installFailed: 'The update was not installed.',
  },
  about: {
    title: 'About',
    version: 'Version',
    check: 'Check for updates',
    checking: 'Checking for updates…',
    upToDate: 'You have the latest version.',
    checkFailed: 'Could not check for updates. Try again later.',
  },
} as const
