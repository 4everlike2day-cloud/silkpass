import RootShell, {rootMetadata, rootViewport} from '@/components/RootShell'

export const metadata = rootMetadata
export const viewport = rootViewport

export default function Layout({children}: {children: React.ReactNode}) {
  return <RootShell lang="uz">{children}</RootShell>
}
