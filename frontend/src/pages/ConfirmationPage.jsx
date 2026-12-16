import { useLanguage } from '../i18n/LanguageContext'
import { Link, useLocation } from 'react-router-dom'
import { useShop } from '../context/ShopContext'

export default function ConfirmationPage() {
  const { t } = useLanguage()
  const { state } = useLocation()
  const { slug } = useShop()
  const appointment = state?.appointment

  return (
    <section className="mx-auto max-w-2xl px-5 py-20 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#b59a5b] text-2xl">✓</div>
      <p className="mt-6 text-xs font-bold uppercase tracking-[0.22em] text-[#9b7f42]">{t('Request received')}</p>
      <h1 className="mt-3 font-serif text-5xl">{t('Waiting for the barber')}</h1>
      <p className="mt-4 text-neutral-600">{t('Once the barber accepts, My Appointments shows your number and how many people are before you.')}</p>
      {appointment ? <div className="mt-8 border border-black/10 bg-white p-6 text-left"><p className="text-sm text-neutral-500">{t('Booking reference')}</p><p className="mt-1 font-mono text-2xl font-bold tracking-wider">{appointment.booking_reference}</p><dl className="mt-6 space-y-3 text-sm"><div className="flex justify-between"><dt className="text-neutral-500">{t('Service')}</dt><dd>{t(appointment.service_name)}</dd></div><div className="flex justify-between"><dt className="text-neutral-500">{t('Barber')}</dt><dd>{appointment.barber_name}</dd></div><div className="flex justify-between"><dt className="text-neutral-500">{t('Date')}</dt><dd>{appointment.appointment_date}</dd></div><div className="flex justify-between"><dt className="text-neutral-500">{t('Time')}</dt><dd>{appointment.start_time?.slice(0, 5)}</dd></div><div className="flex justify-between"><dt className="text-neutral-500">{t('Status')}</dt><dd className="font-bold text-amber-700">{t(appointment.status)}</dd></div></dl></div> : <p className="mt-6 text-neutral-600">{t('Your booking details will appear here after submission.')}</p>}
      <div className="mt-8 flex justify-center gap-3"><Link to={`/${slug}/my-appointments`} className="bg-black px-5 py-3 text-sm font-bold uppercase tracking-widest text-white">{t('See my place in line')}</Link><Link to={`/${slug}`} className="border border-black/20 px-5 py-3 text-sm font-bold uppercase tracking-widest">{t('Back to the shop')}</Link></div>
    </section>
  )
}
