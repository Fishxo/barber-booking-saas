import { useLanguage } from '../i18n/LanguageContext'
import { useEffect, useState } from 'react'
import api from '../services/api'
import { today } from '../utils/date'

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const defaultHours = { opening_time: '09:00', closing_time: '18:00' }
const short = (time) => time?.slice(0, 5) || ''
const inputClass = 'border border-black/15 bg-white px-3 py-2 disabled:bg-neutral-100 disabled:text-neutral-400'

function Switch({ open, onClick, label }) {
  const { t } = useLanguage()
  return (
    <button type="button" role="switch" aria-checked={open} aria-label={label} onClick={onClick} className={`w-24 py-2 text-xs font-bold uppercase tracking-widest ${open ? 'bg-green-800 text-white' : 'bg-neutral-200 text-neutral-600'}`}>
      {t(open ? 'Open' : 'Closed')}
    </button>
  )
}

export default function Availability() {
  const { t } = useLanguage()
  const [week, setWeek] = useState([])
  const [dates, setDates] = useState([])
  const [form, setForm] = useState({ date: today(), open: false, ...defaultHours })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const fail = (requestError) => {
    setMessage('')
    setError(requestError.response?.data?.message || 'Unable to save availability')
  }

  const loadDates = () => api.get('/admin/business-hours/dates').then(({ data }) => setDates(data)).catch(fail)

  useEffect(() => {
    api.get('/admin/business-hours').then(({ data }) => setWeek(data)).catch(fail)
    loadDates()
  }, [])

  const save = async (request, done) => {
    setError('')
    setMessage('')
    try {
      await request()
      await loadDates()
      setMessage(done)
    } catch (requestError) {
      fail(requestError)
    }
  }

  const saveDate = (date, open, opening, closing) => save(
    () => api.put(`/admin/business-hours/dates/${date}`, { is_closed: !open, opening_time: opening, closing_time: closing }),
    t(open ? '{date} is now open for booking.' : '{date} is now closed for booking.', { date }),
  )

  const removeDate = (date) => save(() => api.delete(`/admin/business-hours/dates/${date}`), t('{date} follows the weekly hours again.', { date }))

  const updateDay = (day, changes) => {
    setMessage('')
    setWeek((current) => current.map((item) => item.day_of_week === day ? { ...item, ...changes } : item))
  }

  // A day that was closed has no times yet, so fill in defaults when it is opened.
  const toggleDay = (item) => updateDay(item.day_of_week, item.is_closed
    ? { is_closed: false, opening_time: item.opening_time || defaultHours.opening_time, closing_time: item.closing_time || defaultHours.closing_time }
    : { is_closed: true })

  const todayRule = dates.find((item) => item.day === today()) || week.find((item) => item.day_of_week === new Date().getDay())
  const openToday = todayRule ? !todayRule.is_closed : false

  return (
    <div className="mt-6 max-w-3xl space-y-6">
      {error && <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
      {message && <p className="border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{message}</p>}

      {todayRule && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#171717] p-6 text-white">
          <div>
            <h2 className="font-serif text-2xl">{t(openToday ? 'Today is open for booking' : 'Today is closed for booking')}</h2>
            <p className="mt-1 text-sm text-neutral-400">{t('Bookings already made are not cancelled.')}</p>
          </div>
          <button onClick={() => saveDate(today(), !openToday, short(todayRule.opening_time) || defaultHours.opening_time, short(todayRule.closing_time) || defaultHours.closing_time)} className="bg-[#c1a45b] px-5 py-3 text-xs font-bold uppercase tracking-widest text-black">
            {t(openToday ? 'Close today' : 'Open today')}
          </button>
        </div>
      )}

      <div className="border border-black/10 bg-white p-6">
        <h2 className="font-serif text-2xl">{t('One specific date')}</h2>
        <p className="mt-1 text-sm text-neutral-500">{t('A holiday, a day off or special hours. This wins over the weekly hours.')}</p>
        <form onSubmit={(event) => { event.preventDefault(); saveDate(form.date, form.open, form.opening_time, form.closing_time) }} className="mt-4 flex flex-wrap items-center gap-3">
          <input type="date" min={today()} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} className={inputClass} required />
          <Switch open={form.open} label={t('Open on this date')} onClick={() => setForm({ ...form, open: !form.open })} />
          <input type="time" value={form.opening_time} disabled={!form.open} onChange={(event) => setForm({ ...form, opening_time: event.target.value })} className={inputClass} />
          <input type="time" value={form.closing_time} disabled={!form.open} onChange={(event) => setForm({ ...form, closing_time: event.target.value })} className={inputClass} />
          <button className="bg-black px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-white">{t('Save date')}</button>
        </form>
        <ul className="mt-4 divide-y divide-black/5 text-sm">
          {dates.map((item) => (
            <li key={item.day} className="flex items-center justify-between gap-3 py-3">
              <span><strong>{item.day}</strong> · {item.is_closed ? t('Closed') : t('Open {from}–{to}', { from: short(item.opening_time), to: short(item.closing_time) })}</span>
              <button onClick={() => removeDate(item.day)} className="underline">{t('Remove')}</button>
            </li>
          ))}
        </ul>
      </div>

      <div className="border border-black/10 bg-white p-6">
        <h2 className="font-serif text-2xl">{t('Every week')}</h2>
        <div className="mt-4 space-y-3">
          {week.map((item) => (
            <div key={item.day_of_week} className="grid items-center gap-3 border-b border-black/5 pb-3 md:grid-cols-[1fr_96px_130px_130px]">
              <strong>{t(dayNames[item.day_of_week])}</strong>
              <Switch open={!item.is_closed} label={t(dayNames[item.day_of_week])} onClick={() => toggleDay(item)} />
              <input type="time" value={short(item.opening_time)} disabled={item.is_closed} onChange={(event) => updateDay(item.day_of_week, { opening_time: event.target.value })} className={inputClass} />
              <input type="time" value={short(item.closing_time)} disabled={item.is_closed} onChange={(event) => updateDay(item.day_of_week, { closing_time: event.target.value })} className={inputClass} />
            </div>
          ))}
        </div>
        <button onClick={() => save(() => api.put('/admin/business-hours', week), t('Weekly hours saved.'))} className="mt-6 bg-black px-5 py-3 text-sm font-bold uppercase tracking-widest text-white">{t('Save weekly hours')}</button>
      </div>
    </div>
  )
}
