import RootShell, {rootMetadata} from '@/components/RootShell'
import NotFoundView from '@/components/NotFoundView'

// Страница 404 для всего сайта (у языков разные корневые макеты, поэтому она общая).
// Язык текста NotFoundView определяет сам по адресу.
export const metadata = {...rootMetadata, title: '404'}

export default function GlobalNotFound() {
  return <RootShell lang="en"><NotFoundView /></RootShell>
}
