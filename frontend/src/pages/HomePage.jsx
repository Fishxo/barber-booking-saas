import { useLanguage } from '../i18n/LanguageContext'

// Customers arrive by their barber's own link, so this page lists no shops.
export default function HomePage() {
  const { t } = useLanguage()
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 text-center">
      <h1 className="font-serif text-4xl">{t('Book your barber without waiting in line.')}</h1>
      <p className="mt-4 text-neutral-600">{t('To book, open the link your barbershop gave you.')}</p>
    </section>
  )
}
