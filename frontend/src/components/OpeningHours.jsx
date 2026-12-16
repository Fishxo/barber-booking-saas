import { useLanguage } from '../i18n/LanguageContext'
import { useEffect, useState } from 'react'
import api from '../services/api'
import { useShop } from '../context/ShopContext'

const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// The weekly hours as the admin saved them, Monday first.
export default function OpeningHours() {
  const { t } = useLanguage()
  const { slug } = useShop()
  const [week, setWeek] = useState([])

  useEffect(() => {
    api.get(`/shops/${slug}/business-hours`).then(({ data }) => setWeek(data)).catch(() => {})
  }, [slug])

  const ordered = [...week].sort((a, b) => ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7))

  return ordered.map((item) => (
    <span key={item.day_of_week} className="block">
      {t(names[item.day_of_week])} · {item.is_closed ? t('Closed') : `${item.opening_time.slice(0, 5)}–${item.closing_time.slice(0, 5)}`}
    </span>
  ))
}
