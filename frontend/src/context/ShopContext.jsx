import { createContext, useContext, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../services/api'
import { useLanguage } from '../i18n/LanguageContext'

const ShopContext = createContext(null)

// Loads the shop named in the address and shares it with its pages, header and footer.
export function ShopProvider({ children }) {
  const { slug } = useParams()
  const { t } = useLanguage()
  const [result, setResult] = useState({})

  useEffect(() => {
    api.get(`/shops/${slug}`)
      .then(({ data }) => setResult({ slug, shop: data }))
      .catch((error) => setResult({ slug, missing: error.response?.status === 404 }))
  }, [slug])

  if (result.slug !== slug) return <p className="p-10 text-center text-neutral-500">{t('Loading…')}</p>
  if (!result.shop) {
    return (
      <div className="p-16 text-center">
        <h1 className="font-serif text-3xl">{t(result.missing ? 'Shop not found' : 'Unable to load this shop')}</h1>
        <p className="mt-4 text-neutral-600">{t('Check the link your barbershop gave you.')}</p>
      </div>
    )
  }
  return <ShopContext.Provider key={slug} value={result.shop}>{children}</ShopContext.Provider>
}

export function useShop() { return useContext(ShopContext) }
