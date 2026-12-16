import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext'
import { useAdmin } from '../context/AdminContext'
import { useShop } from '../context/ShopContext'
import OpeningHours from './OpeningHours'
import InstallApp from './InstallApp'

export default function Layout() {
  const { t, language, toggleLanguage } = useLanguage()
  const { token, role } = useAdmin()
  const shop = useShop()
  const [menuOpen, setMenuOpen] = useState(false)
  const linkClass = ({ isActive }) => `text-sm font-semibold uppercase tracking-wider ${isActive ? 'text-[#d1b56d]' : 'text-neutral-300 hover:text-white'}`
  const account = token ? (role === 'platform' ? ['/platform', 'Platform'] : ['/admin', 'My shop']) : ['/login', 'Owner sign in']
  const links = shop
    ? [[`/${shop.slug}`, shop.name], [`/${shop.slug}/my-appointments`, 'My appointments']]
    : [account]
  const nav = links.map(([to, label]) => <NavLink key={to} to={to} end className={linkClass}>{label === shop?.name ? label : t(label)}</NavLink>)

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-[#171717]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#111]/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 lg:px-8">
          <NavLink to={shop ? `/${shop.slug}` : '/'} className="truncate font-serif text-base font-bold uppercase tracking-[0.1em] sm:text-xl">{shop ? shop.name : 'Barber Booking'}</NavLink>
          <nav className="hidden items-center gap-7 md:flex">{nav}</nav>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={toggleLanguage} lang={language === 'en' ? 'am' : 'en'} className="border border-white/25 px-2 py-2 text-white hover:border-white"><span className="text-xs font-bold">{language === 'en' ? 'አማርኛ' : 'English'}</span></button>
            {shop && <NavLink to={`/${shop.slug}/book`} className="bg-[#c1a45b] px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-black hover:bg-white">{t('Book Now')}</NavLink>}
            <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={t('Menu')} className="px-2 py-1 text-2xl md:hidden">☰</button>
          </div>
        </div>
        {menuOpen && (
          <nav onClick={() => setMenuOpen(false)} className="flex flex-col gap-4 border-t border-white/10 px-5 py-4 md:hidden">
            {nav}
            <InstallApp />
          </nav>
        )}
      </header>
      <main><Outlet /></main>
      <footer className="mt-20 border-t border-white/10 bg-[#111] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-3 lg:px-8">
          <div>
            <p className="font-serif text-xl font-bold uppercase tracking-[0.15em]">{shop ? shop.name : 'Barber Booking'}</p>
            <p className="mt-4 max-w-xs text-sm leading-6 text-neutral-400">{t('Book your barber without waiting in line.')}</p>
            <InstallApp className="mt-4" />
          </div>
          {shop && (
            <>
              <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b59a5b]">{t('Visit')}</p><p className="mt-4 text-sm leading-6 text-neutral-300">{shop.address}<br /><OpeningHours /></p></div>
              <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b59a5b]">{t('Contact')}</p><p className="mt-4 text-sm"><a href={`tel:${shop.phone}`} className="text-neutral-300 underline">{shop.phone}</a></p></div>
            </>
          )}
        </div>
      </footer>
    </div>
  )
}
