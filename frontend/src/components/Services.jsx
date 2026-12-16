import { useLanguage } from '../i18n/LanguageContext'
import { useEffect, useState } from 'react'
import api from '../services/api'

const empty = { name: '', description: '', price: '', duration_minutes: '30' }
const inputClass = 'mt-1 block w-full border border-black/15 bg-white px-3 py-2 font-normal'
const buttonClass = 'border border-black/15 px-4 py-2 text-xs font-bold uppercase tracking-widest'

export default function Services() {
  const { t } = useLanguage()
  const [services, setServices] = useState([])
  const [form, setForm] = useState(empty)
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const fail = (requestError) => setError(requestError.response?.data?.message || 'Unable to save the service')
  const load = () => api.get('/admin/services').then(({ data }) => setServices(data)).catch(fail)

  useEffect(() => { load() }, [])

  const reset = () => {
    setForm(empty)
    setEditingId(null)
  }

  const run = async (request, done) => {
    setError('')
    setMessage('')
    try {
      await request()
      await load()
      setMessage(done)
      return true
    } catch (requestError) {
      fail(requestError)
      return false
    }
  }

  const body = (service) => ({
    name: service.name,
    description: service.description || '',
    price: Number(service.price),
    duration_minutes: Number(service.duration_minutes),
    is_active: service.is_active ?? true,
  })

  const submit = async (event) => {
    event.preventDefault()
    const saved = await run(
      () => editingId ? api.put(`/admin/services/${editingId}`, body(form)) : api.post('/admin/services', body(form)),
      t(editingId ? '{name} updated.' : '{name} added.', { name: form.name }),
    )
    if (saved) reset()
  }

  const edit = (service) => {
    setEditingId(service.id)
    setForm({ ...service, description: service.description || '' })
    setError('')
    setMessage('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const setActive = (service, isActive) => run(
    () => api.put(`/admin/services/${service.id}`, body({ ...service, is_active: isActive })),
    t(isActive ? '{name} is now shown to customers.' : '{name} is now hidden from customers.', { name: service.name }),
  )

  const field = (name) => ({ value: form[name], onChange: (event) => setForm({ ...form, [name]: event.target.value }), className: inputClass })

  return (
    <div className="mt-6 space-y-5">
      {error && <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
      {message && <p className="border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{message}</p>}

      <form onSubmit={submit} className="grid gap-4 border border-black/10 bg-white p-6 md:grid-cols-[1fr_140px_140px]">
        <h2 className="font-serif text-2xl md:col-span-3">{t(editingId ? 'Edit service' : 'Add a service')}</h2>
        <label className="text-sm font-bold">{t('Name')}<input {...field('name')} maxLength={100} required /></label>
        <label className="text-sm font-bold">{t('Price ($)')}<input {...field('price')} type="number" min="0" step="0.01" required /></label>
        <label className="text-sm font-bold">{t('Minutes')}<input {...field('duration_minutes')} type="number" min="5" max="480" step="5" required /></label>
        <label className="text-sm font-bold md:col-span-3">{t('Description')}<input {...field('description')} /></label>
        <div className="flex gap-2 md:col-span-3">
          <button className="bg-black px-5 py-3 text-xs font-bold uppercase tracking-widest text-white">{t(editingId ? 'Save changes' : 'Add service')}</button>
          {editingId && <button type="button" onClick={reset} className={buttonClass}>{t('Cancel')}</button>}
        </div>
      </form>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <article key={service.id} className={`flex flex-col border border-black/10 p-6 ${service.is_active ? 'bg-white' : 'bg-neutral-100'}`}>
            <p className="text-xs font-bold uppercase text-neutral-500">{service.duration_minutes} {t('minutes')} · {t(service.is_active ? 'shown' : 'hidden')}</p>
            <h2 className="mt-3 font-serif text-2xl">{service.name}</h2>
            <p className="mt-2 grow text-sm text-neutral-600">{service.description}</p>
            <strong className="mt-4 text-xl">${Number(service.price).toFixed(2)}</strong>
            <div className="mt-4 flex gap-2 border-t border-black/10 pt-4">
              <button onClick={() => edit(service)} className={buttonClass}>{t('Edit')}</button>
              <button onClick={() => setActive(service, !service.is_active)} className={buttonClass}>{t(service.is_active ? 'Hide' : 'Show')}</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
