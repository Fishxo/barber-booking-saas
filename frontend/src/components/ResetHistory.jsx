import { useState } from 'react'
import api from '../services/api'
import { useLanguage } from '../i18n/LanguageContext'

const choices = {
  history: ['Clear history', 'Deletes bookings from past days, and rejected or cancelled ones. Upcoming bookings stay.'],
  all: ['Delete all appointments', 'Deletes every booking, including upcoming ones.'],
}

export default function ResetHistory({ onDone }) {
  const { t } = useLanguage()
  const [scope, setScope] = useState(null)
  const [word, setWord] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const choose = (next) => {
    setScope(next)
    setWord('')
    setMessage('')
    setError('')
  }

  const reset = async (event) => {
    event.preventDefault()
    try {
      const { data } = await api.post('/admin/appointments/reset', { scope, confirm: word })
      choose(null)
      setMessage(t('{n} appointments deleted.', { n: data.deleted }))
      onDone()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to reset appointments')
    }
  }

  return (
    <div className="mt-8 border border-red-200 bg-white p-6">
      <h2 className="font-serif text-2xl">{t('Reset appointments')}</h2>
      <p className="mt-1 text-sm text-neutral-500">{t('Deleted bookings cannot be brought back.')}</p>
      {message && <p className="mt-4 border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{message}</p>}
      {error && <p className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {Object.entries(choices).map(([key, [label]]) => (
          <button key={key} type="button" onClick={() => choose(key)} className="border border-red-300 px-5 py-3 text-xs font-bold uppercase tracking-widest text-red-700 hover:bg-red-50">{t(label)}</button>
        ))}
      </div>
      {scope && (
        <form onSubmit={reset} className="mt-4 border-t border-black/10 pt-4">
          <p className="text-sm font-bold">{t(choices[scope][1])}</p>
          <label className="mt-3 block text-sm">{t('Type RESET to confirm')}<input value={word} onChange={(event) => setWord(event.target.value)} autoComplete="off" className="mt-1 block w-48 border border-black/15 px-3 py-2" /></label>
          <div className="mt-3 flex gap-3">
            <button disabled={word !== 'RESET'} className="bg-red-700 px-5 py-3 text-xs font-bold uppercase tracking-widest text-white disabled:opacity-40">{t(choices[scope][0])}</button>
            <button type="button" onClick={() => choose(null)} className="text-sm underline">{t('Cancel')}</button>
          </div>
        </form>
      )}
    </div>
  )
}
