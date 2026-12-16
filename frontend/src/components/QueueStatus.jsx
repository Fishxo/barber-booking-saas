import { useLanguage } from '../i18n/LanguageContext'
import { today } from '../utils/date'

const messages = {
  PENDING: ['Waiting for the barber', 'Your request is sent. Your number appears here once the barber accepts it.'],
  REJECTED: ['Request not accepted', 'The barber could not take this time. Please book another one.'],
  CANCELLED: ['Appointment cancelled', 'This appointment was cancelled.'],
  COMPLETED: ['All done', 'Thanks for visiting. See you next time.'],
}

export default function QueueStatus({ appointment }) {
  const { t } = useLanguage()
  const { status, queue_number: number, people_ahead: ahead, appointment_date: date } = appointment

  if (status === 'APPROVED' && date >= today()) {
    return (
      <div className="bg-[#171717] p-6 text-center text-white">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#d1b56d]">{t('Accepted · your number')}</p>
        <p className="mt-2 font-serif text-7xl">{number}</p>
        <p className="mt-3 text-lg font-bold">
          {ahead === 0 ? t('You are next in line') : t(ahead === 1 ? '1 person before you' : '{n} people before you', { n: ahead })}
        </p>
        <p className="mt-2 text-sm text-neutral-400">
          {t('{date} at {time}', { date: date === today() ? t('Today') : date, time: appointment.start_time.slice(0, 5) })} · {t('updates automatically')}
        </p>
      </div>
    )
  }

  const [title, text] = messages[status] || ['Appointment passed', 'This appointment date has passed.']
  return (
    <div className="border border-[#b59a5b]/50 bg-[#f1ede4] p-6 text-center">
      <p className="font-serif text-2xl">{t(title)}</p>
      <p className="mt-2 text-sm text-neutral-600">{t(text)}</p>
    </div>
  )
}
