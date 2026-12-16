import { createContext, useContext, useEffect, useState } from 'react'
import am from './am'

const LanguageContext = createContext(null)

// The one server message that contains values, so it cannot be looked up as it is.
const HOURS_MESSAGE = /^Choose a time between (\S+) and (\S+) that finishes before closing$/

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => localStorage.getItem('language') === 'am' ? 'am' : 'en')

  useEffect(() => {
    localStorage.setItem('language', language)
    document.documentElement.lang = language
  }, [language])

  // The English text is the key. Text without a translation (such as a new service name) stays as written.
  const t = (text, values = {}) => {
    const hours = HOURS_MESSAGE.exec(text)
    if (hours) return t('Choose a time between {open} and {close} that finishes before closing', { open: hours[1], close: hours[2] })
    const template = (language === 'am' && am[text]) || text
    return String(template ?? '').replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match)
  }

  const toggleLanguage = () => setLanguage((current) => current === 'en' ? 'am' : 'en')

  return <LanguageContext.Provider value={{ language, t, toggleLanguage }}>{children}</LanguageContext.Provider>
}

export function useLanguage() { return useContext(LanguageContext) }
