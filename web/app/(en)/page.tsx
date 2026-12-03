import Home from '@/views/Home'
import {alt} from '@/lib/seo'

export const metadata = {alternates: alt('en', '/')}

export default function Page() {
  return <Home lang="en" />
}
