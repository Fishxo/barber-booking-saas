import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import PageBanner from '../components/PageBanner'
import { useLanguage } from '../i18n/LanguageContext'
import { useShop } from '../context/ShopContext'
import shopImage from '../assets/barbershop-hero.jpg'

export default function ShopPage() {
  const { t } = useLanguage()
  const shop = useShop()
  const [services, setServices] = useState([])

  useEffect(() => {
    api.get(`/shops/${shop.slug}/services`).then(({ data }) => setServices(data)).catch(() => {})
  }, [shop.slug])

  return (
    <>
      <PageBanner image={shopImage} eyebrow={shop.address} title={shop.name} />
      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="flex flex-wrap gap-3">
          <Link to={`/${shop.slug}/book`} className="bg-[#c1a45b] px-6 py-3.5 text-sm font-bold uppercase tracking-widest text-black">{t('Book Appointment')}</Link>
          <Link to={`/${shop.slug}/my-appointments`} className="border border-black/20 px-6 py-3.5 text-sm font-bold uppercase tracking-widest">{t('My appointments')}</Link>
        </div>
        <h2 className="mt-12 font-serif text-3xl">{t('Our Services')}</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <article key={service.id} className="flex flex-col border border-black/10 bg-white p-6 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">{service.duration_minutes} {t('minutes')}</p>
              <h3 className="mt-3 font-serif text-2xl">{t(service.name)}</h3>
              <p className="mt-3 grow text-sm leading-6 text-neutral-600">{t(service.description || '')}</p>
              <div className="mt-6 flex items-center justify-between border-t border-black/10 pt-4"><strong className="text-xl">${Number(service.price).toFixed(2)}</strong><Link to={`/${shop.slug}/book?service=${service.id}`} className="bg-black px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-white">{t('Select')}</Link></div>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
