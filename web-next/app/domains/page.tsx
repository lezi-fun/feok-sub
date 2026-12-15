import { Domains } from '@/components/workspace'

export default async function DomainsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { d } = await searchParams
  return <Domains selectedId={typeof d === 'string' ? d : undefined} />
}
