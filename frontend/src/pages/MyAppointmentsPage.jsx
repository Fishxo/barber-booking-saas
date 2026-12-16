import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import PageBanner from '../components/PageBanner'
import QueueStatus from '../components/QueueStatus'
import { useLanguage } from '../i18n/LanguageContext'
import { today } from '../utils/date'
import { useShop } from '../context/ShopContext'
import shopImage from '../assets/barbershop-hero.jpg'

const byTime = (a, b) => `${a.appointment_date} ${a.start_time}`.localeCompare(`${b.appointment_date} ${b.start_time}`)

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

export default function MyAppointmentsPage() {
  const { t } = useLanguage()
  const { slug } = useShop()
  const key = `booking_${slug}`
  // Remembered on this device, so returning customers see their list at once.
  const [searched, setSearched] = useState(() => read(key))
  const [form, setForm] = useState(() => searched || { phone: '', reference: '' })
  const [appointments, setAppointments] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback((who) => api.post(`/shops/${slug}/track`, who)
    .then(({ data }) => {
      setAppointments(data)
      setError('')
      localStorage.setItem(key, JSON.stringify(who))
    })
    .catch((requestError) => {
      setAppointments(null)
      setError(requestError.response?.data?.message || 'Unable to load your appointments')
    }), [slug, key])

  // Refreshes so the queue position stays current.
  useEffect(() => {
    if (!searched) return undefined
    load(searched)
    const timer = setInterval(() => load(searched), 15000)
    return () => clearInterval(timer)
  }, [searched, load])

  const search = (event) => {
    event.preventDefault()
    setAppointments(null)
    setSearched({ phone: form.phone.trim(), reference: form.reference.trim() })
  }

  const forget = () => {
    localStorage.removeItem(key)
    setForm({ phone: '', reference: '' })
    setSearched(null)
    setAppointments(null)
    setError('')
  }

  const isUpcoming = (item) => ['PENDING', 'APPROVED'].includes(item.status) && item.appointment_date >= today()
  const upcoming = (appointments || []).filter(isUpcoming).sort(byTime)
  const past = (appointments || []).filter((item) => !isUpcoming(item))

  return (
    <>
      <PageBanner image={shopImage} eyebrow={t('Your place in line')} title={t('My Appointments')} />
      <section className="mx-auto max-w-2xl px-5 py-12">
        <form onSubmit={search} className="flex flex-col gap-3 sm:flex-row">
          <input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder={t('Enter phone number')} aria-label={t('Phone number')} className="grow border border-black/15 bg-white px-4 py-3" required />
          <input value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} placeholder={t('Booking reference')} aria-label={t('Booking reference')} className="grow border border-black/15 bg-white px-4 py-3" required />
          <button className="bg-black px-6 py-3 text-sm font-bold uppercase tracking-widest text-white">{t('Show')}</button>
        </form>
        {searched && <button type="button" onClick={forget} className="mt-3 text-sm underline">{t('Forget me on this device')}</button>}

        {error && <p className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
        {appointments && upcoming.length === 0 && (
          <p className="mt-8 border border-black/10 bg-white p-6 text-center text-neutral-600">{t('You have no upcoming appointments.')} <Link to={`/${slug}/book`} className="font-bold underline">{t('Book one')}</Link></p>
        )}
        <div className="mt-8 space-y-8">
          {upcoming.map((item) => (
            <article key={item.id}>
              <QueueStatus appointment={item} />
              <p className="border border-black/10 bg-white p-4 text-sm"><strong>{t(item.service_name)}</strong> · {item.barber_name} · {t('{date} at {time}', { date: item.appointment_date, time: item.start_time.slice(0, 5) })} · <span className="font-mono">{item.booking_reference}</span></p>
            </article>
          ))}
        </div>
        {past.length > 0 && (
          <>
            <h2 className="mt-12 font-serif text-2xl">{t('History')}</h2>
            <ul className="mt-4 divide-y divide-black/5 border border-black/10 bg-white text-sm">
              {past.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 p-4"><span><strong>{t(item.service_name)}</strong> · {item.barber_name} · {t('{date} at {time}', { date: item.appointment_date, time: item.start_time.slice(0, 5) })}</span><span className="text-xs font-bold">{t(item.status)}</span></li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  )
}
