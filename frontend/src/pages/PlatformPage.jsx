import { useEffect, useState } from 'react'
import api from '../services/api'
import { useAdmin } from '../context/AdminContext'
import { useLanguage } from '../i18n/LanguageContext'
import NewShop from '../components/NewShop'

export default function PlatformPage() {
  const { t } = useLanguage()
  const { logout } = useAdmin()
  const [shops, setShops] = useState([])
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')

  const fail = (requestError) => setError(requestError.response?.data?.message || 'Unable to load the shops')
  const load = () => api.get('/platform/shops').then(({ data }) => setShops(data)).catch(fail)

  useEffect(() => { load() }, [])

  const toggle = async (shop) => {
    if (shop.is_active && !window.confirm(t('Switch off {name}? Customers and its owner lose access until you switch it on.', { name: shop.name }))) return
    await api.patch(`/platform/shops/${shop.id}`, { is_active: !shop.is_active }).then(load).catch(fail)
  }

  return (
    <section className="mx-auto min-h-[70vh] max-w-4xl px-5 py-10">
      <div className="flex items-center justify-between"><h1 className="font-serif text-4xl">{t('All shops')} ({shops.length})</h1><button onClick={logout} className="border border-black/15 px-4 py-2"><span className="text-xs font-bold uppercase tracking-widest">{t('Log out')}</span></button></div>
      {error && <p className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
      <NewShop onCreated={load} />
      <ul className="mt-6 space-y-3">
        {shops.map((shop) => (
          <li key={shop.id} className={`flex flex-wrap items-center justify-between gap-3 border border-black/10 p-5 ${shop.is_active ? 'bg-white' : 'bg-neutral-100'}`}>
            <div>
              <p className="font-serif text-2xl">{shop.name}</p>
              <p className="text-sm text-neutral-600">/{shop.slug} · {shop.phone} · {t('{n} bookings', { n: shop.bookings })}</p>
            </div>
            <div className="flex gap-2">
            <button onClick={() => navigator.clipboard.writeText(`${window.location.origin}/${shop.slug}`).then(() => setCopied(shop.id))} className="border border-black/15 px-4 py-2"><span className="text-xs font-bold uppercase tracking-widest">{t(copied === shop.id ? 'Copied' : 'Copy link')}</span></button>
            <button onClick={() => toggle(shop)} className="border border-black/15 px-4 py-2"><span className="text-xs font-bold uppercase tracking-widest">{t(shop.is_active ? 'Switch off' : 'Switch on')}</span></button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
