import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export type ReaderTheme = 'white' | 'green' | 'dark'

const STORAGE_KEY = 'littlesay_reader_settings'

interface ReaderSettings {
  fontSize: number
  lineHeight: number
  theme: ReaderTheme
}

function loadSettings(): ReaderSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { fontSize: 16, lineHeight: 1.8, theme: 'white' }
    const parsed: unknown = JSON.parse(raw)
    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      'fontSize' in parsed &&
      'lineHeight' in parsed &&
      'theme' in parsed
    ) {
      const s = parsed as ReaderSettings
      return {
        fontSize: typeof s.fontSize === 'number' ? s.fontSize : 16,
        lineHeight: typeof s.lineHeight === 'number' ? s.lineHeight : 1.8,
        theme: (['white', 'green', 'dark'] as ReaderTheme[]).includes(s.theme) ? s.theme : 'white',
      }
    }
  } catch {
    // ignore parse errors
  }
  return { fontSize: 16, lineHeight: 1.8, theme: 'white' }
}

export const useReaderStore = defineStore('reader', () => {
  const initial = loadSettings()

  const fontSize = ref<number>(initial.fontSize)
  const lineHeight = ref<number>(initial.lineHeight)
  const theme = ref<ReaderTheme>(initial.theme)

  // Persist to localStorage on every change
  watch(
    [fontSize, lineHeight, theme],
    () => {
      const settings: ReaderSettings = {
        fontSize: fontSize.value,
        lineHeight: lineHeight.value,
        theme: theme.value,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    },
    { deep: false },
  )

  function setFontSize(size: number) {
    fontSize.value = Math.max(12, Math.min(24, size))
  }

  function setLineHeight(lh: number) {
    lineHeight.value = Math.max(1.4, Math.min(2.4, lh))
  }

  function setTheme(t: ReaderTheme) {
    theme.value = t
  }

  return {
    fontSize,
    lineHeight,
    theme,
    setFontSize,
    setLineHeight,
    setTheme,
  }
})
