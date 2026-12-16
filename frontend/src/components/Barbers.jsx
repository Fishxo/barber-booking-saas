import { useEffect, useState } from 'react'
import api from '../services/api'
import { useLanguage } from '../i18n/LanguageContext'

const buttonClass = 'border border-black/15 px-4 py-2 text-xs font-bold uppercase tracking-widest'

export default function Barbers() {
  const { t } = useLanguage()
  const [barbers, setBarbers] = useState([])
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')

  const fail = (requestError) => setError(requestError.response?.data?.message || 'Unable to save the barber')
  const load = () => api.get('/admin/barbers').then(({ data }) => setBarbers(data)).catch(fail)

  useEffect(() => { load() }, [])

  const reset = () => {
    setName('')
    setEditingId(null)
  }

  const run = async (request) => {
    setError('')
    try {
      await request()
      await load()
      return true
    } catch (requestError) {
      fail(requestError)
      return false
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    const editing = barbers.find((barber) => barber.id === editingId)
    const saved = await run(() => editing
      ? api.put(`/admin/barbers/${editing.id}`, { name, is_active: editing.is_active })
      : api.post('/admin/barbers', { name }))
    if (saved) reset()
  }

  return (
    <div className="mt-6 space-y-5">
      {error && <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}

      <form onSubmit={submit} className="border border-black/10 bg-white p-6">
        <h2 className="font-serif text-2xl">{t(editingId ? 'Rename barber' : 'Add a barber')}</h2>
        <label className="mt-4 block text-sm font-bold">{t('Name')}<input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required className="mt-1 block w-full max-w-sm border border-black/15 px-3 py-2 font-normal" /></label>
        <div className="mt-4 flex gap-2">
          <button className="bg-black px-5 py-3 text-xs font-bold uppercase tracking-widest text-white">{t(editingId ? 'Save changes' : 'Add barber')}</button>
          {editingId && <button type="button" onClick={reset} className={buttonClass}>{t('Cancel')}</button>}
        </div>
      </form>

      <ul className="space-y-3">
        {barbers.map((barber) => (
          <li key={barber.id} className={`flex flex-wrap items-center justify-between gap-3 border border-black/10 p-5 ${barber.is_active ? 'bg-white' : 'bg-neutral-100'}`}>
            <p className="font-serif text-2xl">{barber.name} <span className="font-sans text-xs font-bold uppercase text-neutral-500">{t(barber.is_active ? 'shown' : 'hidden')}</span></p>
            <div className="flex gap-2">
              <button onClick={() => { setEditingId(barber.id); setName(barber.name); setError('') }} className={buttonClass}>{t('Edit')}</button>
              <button onClick={() => run(() => api.put(`/admin/barbers/${barber.id}`, { name: barber.name, is_active: !barber.is_active }))} className={buttonClass}>{t(barber.is_active ? 'Hide' : 'Show')}</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
