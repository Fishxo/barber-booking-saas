import { useLanguage } from '../i18n/LanguageContext'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../services/api'
import PageBanner from '../components/PageBanner'
import { today } from '../utils/date'
import { useShop } from '../context/ShopContext'
import cutImage from '../assets/barber-tools.jpg'

export default function BookingPage() {
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { slug } = useShop()
  const [services, setServices] = useState([])
  const [serviceId, setServiceId] = useState(params.get('service') || '')
  const [date, setDate] = useState('')
  const [barbers, setBarbers] = useState([])
  const [barberId, setBarberId] = useState('')
  const [slots, setSlots] = useState([])
  const [startTime, setStartTime] = useState('')
  const [custom, setCustom] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/shops/${slug}/services`).then(({ data }) => {
      setServices(data)
      if (!serviceId && data.length) setServiceId(data[0].id)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    api.get(`/shops/${slug}/barbers`).then(({ data }) => {
      setBarbers(data)
      // With only one barber there is nothing to choose.
      if (data.length === 1) setBarberId(data[0].id)
    }).catch(() => setError('Unable to load the barbers'))
  }, [])

  const selectedService = useMemo(() => services.find((service) => String(service.id) === String(serviceId)), [services, serviceId])

  useEffect(() => {
    setStartTime('')
    setCustom(false)
    setSlots([])
    setError('')
    if (!serviceId || !date || !barberId) return
    api.get(`/shops/${slug}/availability`, { params: { serviceId, date, barberId } })
      .then(({ data }) => setSlots(data.availableSlots || []))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load availability'))
  }, [serviceId, date, barberId])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post(`/shops/${slug}/appointments`, { serviceId, barberId, appointmentDate: date, startTime, customerName, customerPhone })
      // Remembered on this device, so the customer need not type the reference again.
      localStorage.setItem(`booking_${slug}`, JSON.stringify({ phone: data.customer_phone, reference: data.booking_reference }))
      navigate(`/${slug}/confirmation`, { state: { appointment: data } })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Booking could not be submitted')
    } finally {
      setLoading(false)
    }
  }

  const minimumDate = today()

  return (
    <>
    <PageBanner image={cutImage} eyebrow={t('Reserve your chair')} title={t('Book Appointment')} />
    <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
      {error && <p className="mt-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
      <form onSubmit={submit} className="mt-8 grid gap-6 lg:grid-cols-[1.45fr_.55fr]">
        <div className="space-y-6">
          <div className="border border-black/10 bg-white p-6"><h2 className="font-serif text-2xl">{t('1. Choose a service')}</h2><div className="mt-5 grid gap-3 md:grid-cols-3">{services.map((service) => <button type="button" key={service.id} onClick={() => setServiceId(service.id)} className={`border p-4 text-left ${String(serviceId) === String(service.id) ? 'border-black bg-[#f1ede4]' : 'border-black/10 hover:border-black/40'}`}><span className="block font-serif text-lg">{t(service.name)}</span><span className="mt-2 block text-sm text-neutral-500">{service.duration_minutes} {t('min')} · ${Number(service.price).toFixed(2)}</span></button>)}</div></div>
          <div className="border border-black/10 bg-white p-6"><h2 className="font-serif text-2xl">{t('2. Select date & time')}</h2>{barbers.length > 1 && <fieldset className="mt-5"><legend className="text-sm font-bold">{t('Barber')}</legend><div className="mt-2 flex flex-wrap gap-2">{barbers.map((barber) => <button type="button" key={barber.id} onClick={() => setBarberId(barber.id)} aria-pressed={barberId === barber.id} className={`border px-4 py-3 ${barberId === barber.id ? 'border-black bg-[#f1ede4]' : 'border-black/10 hover:border-black/40'}`}>{barber.name}</button>)}</div></fieldset>}<label className="mt-5 block text-sm font-bold">{t('Date')}<input type="date" min={minimumDate} value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 block w-full border border-black/15 px-4 py-3" required /></label><label className="mt-5 block text-sm font-bold">{t('Time')}<select value={custom ? 'custom' : startTime} onChange={(event) => { const isCustom = event.target.value === 'custom'; setCustom(isCustom); setStartTime(isCustom ? '' : event.target.value) }} disabled={!date || !barberId} className="mt-2 block w-full border border-black/15 bg-white px-4 py-3 disabled:bg-neutral-100 disabled:text-neutral-400" required><option value="">{t(!barberId ? 'Choose a barber first' : !date ? 'Choose a date first' : 'Choose a time')}</option>{slots.map((slot) => <option key={slot.start_time} value={slot.start_time}>{slot.start_time.slice(0, 5)}</option>)}<option value="custom">{t('Custom time…')}</option></select></label>{custom && <label className="mt-4 block text-sm font-bold">{t('Your time')}<input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} className="mt-2 block w-full border border-black/15 px-4 py-3" required /></label>}{date && barberId && slots.length === 0 && <p className="mt-3 text-sm text-neutral-500">{t('No suggested times. The shop may be closed or full that day.')}</p>}</div>
          <div className="border border-black/10 bg-white p-6"><h2 className="font-serif text-2xl">{t('3. Your details')}</h2><div className="mt-5 grid gap-4 md:grid-cols-2"><label className="text-sm font-bold">{t('Full name')}<input value={customerName} onChange={(event) => setCustomerName(event.target.value)} className="mt-2 block w-full border border-black/15 px-4 py-3" required /></label><label className="text-sm font-bold">{t('Phone number')}<input type="tel" inputMode="numeric" maxLength={10} pattern="0[79][0-9]{8}" title={t('Phone number must be 10 digits and start with 09 or 07')} placeholder="09XXXXXXXX" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} className="mt-2 block w-full border border-black/15 px-4 py-3" required /></label></div></div>
        </div>
        <aside className="h-fit bg-[#171717] p-6 text-white lg:sticky lg:top-24"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b59a5b]">{t('Booking summary')}</p><h2 className="mt-4 font-serif text-2xl">{t(selectedService?.name || 'Select a service')}</h2><dl className="mt-6 space-y-4 text-sm">{barbers.length > 1 && <div className="flex justify-between border-b border-white/10 pb-4"><dt className="text-neutral-400">{t('Barber')}</dt><dd>{barbers.find((barber) => barber.id === barberId)?.name || t('Not selected')}</dd></div>}<div className="flex justify-between border-b border-white/10 pb-4"><dt className="text-neutral-400">{t('Date')}</dt><dd>{date || t('Not selected')}</dd></div><div className="flex justify-between border-b border-white/10 pb-4"><dt className="text-neutral-400">{t('Time')}</dt><dd>{startTime ? startTime.slice(0, 5) : t('Not selected')}</dd></div><div className="flex justify-between"><dt className="text-neutral-400">{t('Duration')}</dt><dd>{selectedService?.duration_minutes || 0} {t('min')}</dd></div></dl><div className="mt-6 flex items-end justify-between border-t border-white/20 pt-5"><span className="text-sm text-neutral-400">{t('Total')}</span><strong className="text-2xl">${selectedService ? Number(selectedService.price).toFixed(2) : '0.00'}</strong></div><button type="submit" disabled={loading || !startTime || !barberId} className="mt-6 w-full bg-[#b59a5b] px-5 py-3 text-sm font-bold uppercase tracking-widest text-black disabled:cursor-not-allowed disabled:opacity-50">{t(loading ? 'Submitting…' : 'Send Request')}</button>{(!startTime || !barberId) && <p className="mt-3 text-center text-sm text-[#d1b56d]">{t(!barberId ? 'Choose a barber to continue.' : date ? 'Choose a time to continue.' : 'Choose a date and a time.')}</p>}</aside>
      </form>
    </section>
    </>
  )
}
