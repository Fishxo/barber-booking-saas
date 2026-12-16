import { useLanguage } from '../i18n/LanguageContext'
import { useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import { useAdmin } from '../context/AdminContext'
import { today } from '../utils/date'
import Availability from '../components/Availability'
import ResetHistory from '../components/ResetHistory'
import Services from '../components/Services'
import Barbers from '../components/Barbers'
import ShopSettings from '../components/ShopSettings'
import { Link } from 'react-router-dom'

const statuses = ['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED']

export default function AdminDashboard() {
  const { t } = useLanguage()
  const { logout } = useAdmin()
  const [appointments, setAppointments] = useState([])
  const [tab, setTab] = useState('requests')
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [error, setError] = useState('')
  const [queueDate, setQueueDate] = useState(today)
  const [selectedIds, setSelectedIds] = useState([])
  const [approving, setApproving] = useState(false)
  const [doneIds, setDoneIds] = useState([])
  const [completing, setCompleting] = useState(false)
  const [shop, setShop] = useState(null)

  const load = async () => {
    setError('')
    try {
      const appointmentResult = await api.get('/admin/appointments')
      setAppointments(appointmentResult.data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load dashboard data')
    }
  }

  useEffect(() => {
    api.get('/admin/shop').then(({ data }) => setShop(data)).catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load dashboard data'))
  }, [])

  // Check for new requests while the dashboard is open.
  useEffect(() => {
    load()
    const timer = setInterval(() => {
      api.get('/admin/appointments').then(({ data }) => setAppointments(data)).catch(() => {})
    }, 15000)
    return () => clearInterval(timer)
  }, [])

  const requests = appointments.filter((item) => item.status === 'PENDING').sort((a, b) => a.created_at.localeCompare(b.created_at))
  const queue = appointments.filter((item) => item.status === 'APPROVED' && item.appointment_date === queueDate).sort((a, b) => a.created_at.localeCompare(b.created_at))

  const stats = useMemo(() => ({
    total: appointments.length,
    pending: appointments.filter((item) => item.status === 'PENDING').length,
    approved: appointments.filter((item) => item.status === 'APPROVED').length,
    completed: appointments.filter((item) => item.status === 'COMPLETED').length,
  }), [appointments])

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/admin/appointments/${id}/status`, { status })
      await load()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update appointment')
    }
  }

  // Only requests that are still waiting count as selected.
  const chosen = requests.filter((item) => selectedIds.includes(item.id))
  const allChosen = requests.length > 0 && chosen.length === requests.length

  const toggle = (id) => setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])

  // One at a time, so a request that fails does not stop the others.
  const approveMany = async (items) => {
    setApproving(true)
    setError('')
    const failed = []
    for (const item of items) {
      try {
        await api.patch(`/admin/appointments/${item.id}/status`, { status: 'APPROVED' })
      } catch {
        failed.push(item.customer_name)
      }
    }
    await load()
    setSelectedIds([])
    setApproving(false)
    if (failed.length) setError(t('Could not approve: {names}', { names: failed.join(', ') }))
  }

  // Only accepted appointments can be finished.
  const finishable = appointments.filter((item) => item.status === 'APPROVED')
  const doneChosen = finishable.filter((item) => doneIds.includes(item.id))
  const allDoneChosen = finishable.length > 0 && doneChosen.length === finishable.length

  const toggleDone = (id) => setDoneIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])

  const completeSelected = async () => {
    setCompleting(true)
    setError('')
    const failed = []
    for (const item of doneChosen) {
      try {
        await api.patch(`/admin/appointments/${item.id}/status`, { status: 'COMPLETED' })
      } catch {
        failed.push(item.customer_name)
      }
    }
    await load()
    setDoneIds([])
    setCompleting(false)
    if (failed.length) setError(t('Could not update: {names}', { names: failed.join(', ') }))
  }

  return (
    <section className="mx-auto min-h-[70vh] max-w-7xl px-5 py-10 lg:px-8">
      <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9b7f42]">{t('Administration')}</p><h1 className="mt-2 font-serif text-4xl">{shop?.name || t('Dashboard')}</h1>{shop && <Link to={`/${shop.slug}`} className="mt-1 inline-block text-sm underline">{window.location.host}/{shop.slug}</Link>}</div><button onClick={logout} className="border border-black/15 px-4 py-2 text-xs font-bold uppercase tracking-widest">{t('Log out')}</button></div>
      <div className="mt-8 flex gap-2 overflow-x-auto border-b border-black/10">{['requests', 'queue', 'overview', 'appointments', 'barbers', 'services', 'availability', 'shop'].map((item) => <button key={item} onClick={() => setTab(item)} className={`whitespace-nowrap px-4 py-3 text-sm font-bold capitalize ${tab === item ? 'border-b-2 border-black' : 'text-neutral-500'}`}>{t(item)}{item === 'requests' && requests.length > 0 && <span className="ml-2 rounded-full bg-[#b59a5b] px-2 py-0.5 text-xs text-black">{requests.length}</span>}</button>)}</div>
      {error && <p className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}

      {tab === 'requests' && (
        <div className="mt-6 space-y-3">
          {requests.length === 0 && <p className="border border-black/10 bg-white p-8 text-center text-sm text-neutral-500">{t('No new requests.')}</p>}
          {requests.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#171717] p-4 text-white">
              <label className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={allChosen} onChange={() => setSelectedIds(allChosen ? [] : requests.map((item) => item.id))} className="h-5 w-5" /> {t('Select all')}</label>
              <div className="flex gap-2">
                <button onClick={() => approveMany(chosen)} disabled={approving || chosen.length === 0} className="border border-white/40 px-5 py-3 text-xs font-bold uppercase tracking-widest disabled:opacity-40">{t('Approve selected ({n})', { n: chosen.length })}</button>
                <button onClick={() => approveMany(requests)} disabled={approving} className="bg-[#c1a45b] px-5 py-3 text-xs font-bold uppercase tracking-widest text-black disabled:opacity-40">{approving ? t('Approving…') : t('Approve all ({n})', { n: requests.length })}</button>
              </div>
            </div>
          )}
          {requests.map((item) => (
            <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 border border-black/10 bg-white p-5">
              <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggle(item.id)} aria-label={t('Select {name}', { name: item.customer_name })} className="h-5 w-5" />
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#171717] font-serif text-xl text-white">{item.queue_number}</span>
              <div className="grow">
                <h2 className="font-serif text-2xl">{item.customer_name}</h2>
                <p className="mt-1 text-sm text-neutral-600">{item.barber_name} · {t(item.service_name)} · {t('{date} at {time}', { date: item.appointment_date, time: item.start_time.slice(0, 5) })}</p>
                <a href={`tel:${item.customer_phone}`} className="text-sm underline">{item.customer_phone}</a>
              </div>
              <div className="flex gap-2">
                <button onClick={() => updateStatus(item.id, 'APPROVED')} className="bg-black px-6 py-3 text-xs font-bold uppercase tracking-widest text-white hover:bg-green-800">{t('Approve')}</button>
                <button onClick={() => updateStatus(item.id, 'REJECTED')} className="border border-red-300 px-6 py-3 text-xs font-bold uppercase tracking-widest text-red-700 hover:bg-red-50">{t('Reject')}</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'queue' && (
        <div className="mt-6">
          <label className="text-sm font-bold">{t('Day')} <input type="date" value={queueDate} onChange={(event) => setQueueDate(event.target.value)} className="ml-2 border border-black/15 bg-white px-3 py-2" /></label>
          {queue.length === 0 && <p className="mt-4 border border-black/10 bg-white p-8 text-center text-sm text-neutral-500">{t('No one is waiting on this day.')}</p>}
          {/* One line for each barber. */}
          {[...new Set(queue.map((item) => item.barber_name))].sort().map((barber) => (
            <div key={barber}>
              <h2 className="mt-6 font-serif text-2xl">{barber}</h2>
              <ol className="mt-3 space-y-3">
                {queue.filter((item) => item.barber_name === barber).map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-4 border border-black/10 bg-white p-5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#171717] font-serif text-xl text-white">{item.queue_number}</span>
                    <div className="grow">
                      <p className="font-serif text-xl">{item.customer_name}</p>
                      <p className="text-sm text-neutral-600">{item.start_time.slice(0, 5)} · {t(item.service_name)}</p>
                    </div>
                    <button onClick={() => updateStatus(item.id, 'COMPLETED')} className="bg-black px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-white">{t('Done')}</button>
                    <button onClick={() => updateStatus(item.id, 'CANCELLED')} className="border border-black/15 px-5 py-2.5 text-xs font-bold uppercase tracking-widest">{t('Cancel')}</button>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}

      {tab === 'overview' && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[['Total', stats.total], ['Pending', stats.pending], ['Approved', stats.approved], ['Completed', stats.completed]].map(([label, value]) => <div key={label} className="border border-black/10 bg-white p-6"><p className="text-xs font-bold uppercase tracking-wider text-neutral-500">{t(label)}</p><p className="mt-3 font-serif text-4xl">{value}</p></div>)}</div>}

      {tab === 'appointments' && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 bg-[#171717] p-4 text-white">
          <label className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={allDoneChosen} disabled={finishable.length === 0} onChange={() => setDoneIds(allDoneChosen ? [] : finishable.map((item) => item.id))} className="h-5 w-5" /> {t('Select all approved')}</label>
          <button onClick={completeSelected} disabled={completing || doneChosen.length === 0} className="bg-[#c1a45b] px-5 py-3 text-xs font-bold uppercase tracking-widest text-black disabled:opacity-40">{t('Mark selected completed ({n})', { n: doneChosen.length })}</button>
        </div>
      )}

      {tab === 'appointments' && (
        <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="overflow-x-auto border border-black/10 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-black/10 text-xs uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="p-4" aria-label={t('Select')} />
                  <th className="p-4">{t('No.')}</th>
                  <th className="p-4">{t('Customer')}</th>
                  <th className="p-4">{t('Phone')}</th>
                  <th className="p-4">{t('Barber')}</th>
                  <th className="p-4">{t('Service')}</th>
                  <th className="p-4">{t('Date')}</th>
                  <th className="p-4">{t('Time')}</th>
                  <th className="p-4">{t('Status')}</th>
                  <th className="p-4">{t('Update')}</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((item) => (
                  <tr key={item.id} className="border-b border-black/5 hover:bg-[#faf9f6]">
                    <td className="p-4">{item.status === 'APPROVED' && <input type="checkbox" checked={doneIds.includes(item.id)} onChange={() => toggleDone(item.id)} aria-label={t('Select {name}', { name: item.customer_name })} className="h-5 w-5" />}</td>
                    <td className="p-4 font-serif text-xl">{item.queue_number ?? '—'}</td>
                    <td className="p-4">
                      <button onClick={() => setSelectedAppointment(item)} className="text-left">
                        <strong>{item.customer_name}</strong><br />
                        <span className="text-xs text-neutral-500">{t('View details')}</span>
                      </button>
                      {item.status === 'APPROVED' && <button onClick={() => updateStatus(item.id, 'COMPLETED')} className="mt-2 block whitespace-nowrap bg-black px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-green-800">{t('Mark completed')}</button>}
                    </td>
                    <td className="p-4">{item.customer_phone}</td>
                    <td className="p-4">{item.barber_name}</td>
                    <td className="p-4">{t(item.service_name)}</td>
                    <td className="p-4">{item.appointment_date?.slice(0, 10)}</td>
                    <td className="p-4">{item.start_time?.slice(0, 5)}</td>
                    <td className="p-4"><span className="bg-[#f1ede4] px-2 py-1 text-xs font-bold">{t(item.status)}</span></td>
                    <td className="p-4">
                      <select value={item.status} onChange={(event) => updateStatus(item.id, event.target.value)} className="border border-black/15 px-2 py-2">
                        {statuses.map((status) => <option key={status} value={status}>{t(status)}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <aside className="h-fit border border-black/10 bg-white p-5 lg:sticky lg:top-24">
            {selectedAppointment ? (
              <>
                <div className="flex items-start justify-between">
                  <div><p className="text-xs font-bold uppercase tracking-wider text-[#9b7f42]">{t('Customer details')}</p><h2 className="mt-2 font-serif text-2xl">{selectedAppointment.customer_name}</h2></div>
                  <button onClick={() => setSelectedAppointment(null)} className="text-sm text-neutral-500">{t('Close')}</button>
                </div>
                <dl className="mt-5 space-y-4 text-sm">
                  <div><dt className="text-neutral-500">{t('No.')}</dt><dd className="mt-1 font-serif text-3xl">{selectedAppointment.queue_number ?? '—'}</dd></div>
                  <div><dt className="text-neutral-500">{t('Phone')}</dt><dd className="mt-1 font-bold"><a href={`tel:${selectedAppointment.customer_phone}`} className="underline">{selectedAppointment.customer_phone}</a></dd></div>
                  <div><dt className="text-neutral-500">{t('Barber')}</dt><dd className="mt-1 font-bold">{selectedAppointment.barber_name}</dd></div>
                  <div><dt className="text-neutral-500">{t('Service')}</dt><dd className="mt-1 font-bold">{t(selectedAppointment.service_name)}</dd></div>
                  <div><dt className="text-neutral-500">{t('Date')}</dt><dd className="mt-1 font-bold">{selectedAppointment.appointment_date?.slice(0, 10)}</dd></div>
                  <div><dt className="text-neutral-500">{t('Time')}</dt><dd className="mt-1 font-bold">{selectedAppointment.start_time?.slice(0, 5)}–{selectedAppointment.end_time?.slice(0, 5)}</dd></div>
                  <div><dt className="text-neutral-500">{t('Status')}</dt><dd className="mt-1 font-bold">{t(selectedAppointment.status)}</dd></div>
                  <div><dt className="text-neutral-500">{t('Booking reference')}</dt><dd className="mt-1 font-mono font-bold">{selectedAppointment.booking_reference}</dd></div>
                </dl>
              </>
            ) : (
              <div className="py-10 text-center text-sm text-neutral-500">{t('Select a customer to view appointment details.')}</div>
            )}
          </aside>
        </div>
      )}

      {tab === 'appointments' && <ResetHistory onDone={() => { setSelectedAppointment(null); load() }} />}

      {tab === 'barbers' && <Barbers />}
      {tab === 'services' && <Services />}
      {tab === 'availability' && <Availability />}
      {tab === 'shop' && shop && <ShopSettings shop={shop} onSaved={setShop} />}
    </section>
  )
}
