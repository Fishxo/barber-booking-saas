import { useState } from 'react'
import api from '../services/api'
import { useLanguage } from '../i18n/LanguageContext'

const inputClass = 'mt-1 block w-full border border-black/15 px-3 py-2 font-normal'

export default function ShopSettings({ shop, onSaved }) {
  const { t } = useLanguage()
  const [form, setForm] = useState({ name: shop.name, phone: shop.phone, address: shop.address })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const field = (name) => ({ value: form[name], onChange: (event) => setForm({ ...form, [name]: event.target.value }), className: inputClass })

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      const { data } = await api.put('/admin/shop', form)
      onSaved(data)
      setMessage(t('Saved.'))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save the shop')
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 max-w-xl space-y-4 border border-black/10 bg-white p-6">
      {error && <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
      {message && <p className="border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{message}</p>}
      <label className="block text-sm font-bold">{t('Shop name')}<input {...field('name')} maxLength={100} required /></label>
      <label className="block text-sm font-bold">{t('Address')}<input {...field('address')} maxLength={200} /></label>
      <label className="block text-sm font-bold">{t('Phone number')}<input {...field('phone')} type="tel" maxLength={10} required /></label>
      <button className="bg-black px-5 py-3 text-xs font-bold uppercase tracking-widest text-white">{t('Save changes')}</button>
    </form>
  )
}
