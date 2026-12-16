import { useState } from 'react'
import api from '../services/api'
import { useLanguage } from '../i18n/LanguageContext'

const empty = { shopName: '', slug: '', address: '', phone: '', ownerName: '', username: '', password: '' }
const inputClass = 'mt-2 block w-full border border-black/15 px-4 py-3 font-normal'
const toSlug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 40)

const shopLink = (slug) => `${window.location.origin}/${slug}`

export default function NewShop({ onCreated }) {
  const { t } = useLanguage()
  const [form, setForm] = useState(empty)
  const [ownLink, setOwnLink] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(null)
  const [saving, setSaving] = useState(false)

  const field = (name) => ({ value: form[name], onChange: (event) => setForm({ ...form, [name]: event.target.value }), className: inputClass, required: name !== 'address', autoComplete: 'off' })

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setCreated(null)
    setSaving(true)
    try {
      const { data } = await api.post('/platform/shops', { ...form, slug: form.slug.replace(/-+$/, '') })
      setCreated(data)
      setForm(empty)
      setOwnLink(false)
      onCreated()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create the shop')
    }
    setSaving(false)
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-4 border border-black/10 bg-white p-6 md:grid-cols-2">
      <h2 className="font-serif text-2xl md:col-span-2">{t('Add a barbershop')}</h2>
      {error && <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 md:col-span-2">{t(error)}</p>}
      {created && <p className="break-all border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 md:col-span-2">{t('Shop created. Give the owner their username, password and this link:')} <strong>{shopLink(created.slug)}</strong></p>}
      {/* The link follows the shop name until you write your own. */}
      <label className="block text-sm font-bold">{t('Shop name')}<input {...field('shopName')} maxLength={100} onChange={(event) => setForm({ ...form, shopName: event.target.value, slug: ownLink ? form.slug : toSlug(event.target.value) })} /></label>
      <label className="block text-sm font-bold">{t('Shop link')}<input {...field('slug')} minLength={3} maxLength={40} onChange={(event) => { setOwnLink(true); setForm({ ...form, slug: toSlug(event.target.value) }) }} /><span className="mt-1 block text-xs font-normal text-neutral-500">{shopLink(form.slug || '…')}</span></label>
      <label className="block text-sm font-bold">{t('Address')}<input {...field('address')} maxLength={200} /></label>
      <label className="block text-sm font-bold">{t('Phone number')}<input {...field('phone')} type="tel" inputMode="numeric" maxLength={10} pattern="0[79][0-9]{8}" title={t('Phone number must be 10 digits and start with 09 or 07')} placeholder="09XXXXXXXX" /></label>
      <label className="block text-sm font-bold">{t('Owner\'s name')}<input {...field('ownerName')} maxLength={100} /></label>
      <label className="block text-sm font-bold">{t('Username')}<input {...field('username')} minLength={3} maxLength={50} /></label>
      <label className="block text-sm font-bold">{t('Password (8 or more characters)')}<input {...field('password')} minLength={8} maxLength={72} /></label>
      <button disabled={saving} className="bg-black px-5 py-3 text-sm font-bold uppercase tracking-widest text-white disabled:opacity-50 md:col-span-2">{t(saving ? 'Creating…' : 'Create shop')}</button>
    </form>
  )
}
