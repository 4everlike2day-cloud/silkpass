import Home from '@/views/Home'
import {alt} from '@/lib/seo'

export const metadata = {
  title: {absolute: "Welcome 2 UZ · O'zbekiston bo'ylab esdalik pasporti"},
  description: "Toshkent, Samarqand, Buxoro va Xiva uchun cho'ntak pasporti. Har bir shaharda original muhr yig'ing.",
  alternates: alt('uz', '/'),
}

export default function Page() {
  return <Home lang="uz" />
}
