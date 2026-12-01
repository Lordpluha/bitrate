import { THEMES, type Theme } from './themes'

/** Puts the theme's class on `<html>`, where `@bitrate/tailwind` scopes each palette. */
export const applyTheme = (theme: Theme) => {
  const root = document.documentElement
  root.classList.remove(...THEMES)
  root.classList.add(theme)
  root.style.colorScheme = theme === 'light' ? 'light' : 'dark'
}
