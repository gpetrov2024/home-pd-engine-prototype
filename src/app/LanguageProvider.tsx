import { useEffect, type ReactNode } from 'react'
import { LanguageContext } from './language'
import { useSession } from './session'

/**
 * Gives the patient area its reader's language and sets <html lang> to match, so
 * screen readers pronounce Spanish as Spanish (dialogs render outside the page,
 * so the attribute goes on the document). Leaving MyPD sets it back to English.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useSession((s) => s.language)
  useEffect(() => {
    document.documentElement.lang = language
    return () => {
      document.documentElement.lang = 'en'
    }
  }, [language])
  return <LanguageContext value={language}>{children}</LanguageContext>
}
