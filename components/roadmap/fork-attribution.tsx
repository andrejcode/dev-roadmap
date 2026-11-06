import Link from 'next/link'

export function ForkAttribution({
  source,
}: {
  source: { author: { name: string } | null; href: string | null } | null
}) {
  const label = `Forked from ${source?.author?.name ?? 'Unknown author'}`
  return source?.href ? (
    <Link
      href={source.href}
      className="relative z-10 wrap-break-word rounded-sm underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
    >
      {label}
    </Link>
  ) : (
    <span className="wrap-break-word">{label}</span>
  )
}
