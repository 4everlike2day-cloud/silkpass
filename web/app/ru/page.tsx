import Home from '@/views/Home'
import {alt} from '@/lib/seo'

export const metadata = {
  title: {absolute: 'Welcome 2 UZ · Сувенирный паспорт по Узбекистану'},
  description: 'Карманный паспорт для Ташкента, Самарканда, Бухары и Хивы. Соберите оригинальную печать в каждом городе.',
  alternates: alt('ru', '/'),
}

export default function Page() {
  return <Home lang="ru" />
}
