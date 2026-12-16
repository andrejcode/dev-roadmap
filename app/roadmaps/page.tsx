import { ArrowUpRight, Plus, Search } from 'lucide-react'
import { headers } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { ForkAttribution } from '@/components/roadmap/fork-attribution'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@/components/ui/navigation-menu'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { auth } from '@/lib/auth'
import { STATUS_LABELS } from '@/lib/roadmap/progress'
import { searchRoadmaps } from '@/lib/roadmap/service'
import { ROADMAP_TAGS } from '@/lib/roadmap/tags'

export default async function RoadmapsPage({
  searchParams,
}: {
  searchParams?: Promise<{
    q?: string
    tag?: string
    view?: string
    page?: string
  }>
}) {
  const params = (await searchParams) ?? {}
  const query = typeof params.q === 'string' ? params.q.slice(0, 200) : ''
  const tag = typeof params.tag === 'string' ? params.tag : ''
  const mine = params.view === 'mine'
  const page = Math.max(
    1,
    Math.min(10000, Number.parseInt(params.page ?? '1') || 1),
  )
  const session = await auth.api.getSession({ headers: await headers() })
  if (mine && !session) {
    redirect('/sign-in?next=%2Froadmaps%3Fview%3Dmine')
  }
  const results = await searchRoadmaps({
    query,
    tag,
    page,
    authorId: mine ? session!.user.id : undefined,
    viewerId: session?.user.id,
  })
  const nextParams = new URLSearchParams({
    q: query,
    tag,
    ...(mine ? { view: 'mine' } : {}),
  })
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">
          {mine ? 'My roadmaps' : 'Roadmaps'}
        </h1>
        <Link
          href="/roadmaps/new"
          className={buttonVariants({ variant: 'outline' })}
        >
          <Plus data-icon="inline-start" />
          Create roadmap
        </Link>
        <NavigationMenu aria-label="Roadmap views">
          <NavigationMenuList className="gap-1">
            <NavigationMenuItem>
              <NavigationMenuLink
                active={!mine}
                aria-current={!mine ? 'page' : undefined}
                render={<Link href="/roadmaps" />}
              >
                Explore
              </NavigationMenuLink>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink
                active={mine}
                aria-current={mine ? 'page' : undefined}
                render={<Link href="/roadmaps?view=mine" />}
              >
                My roadmaps
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </div>
      <form action="/roadmaps" className="flex flex-wrap items-end gap-3">
        {mine && <input type="hidden" name="view" value="mine" />}
        <FieldGroup className="min-w-0 flex-1 sm:flex-row sm:items-end">
          <Field className="min-w-40 flex-1">
            <FieldLabel htmlFor="roadmap-search">Search roadmaps</FieldLabel>
            <Input
              id="roadmap-search"
              name="q"
              type="search"
              className="focus-visible:ring-1"
              defaultValue={query}
              maxLength={200}
            />
          </Field>
          <Field className="sm:w-44">
            <FieldLabel htmlFor="roadmap-tag">Tag</FieldLabel>
            <Select
              key={tag}
              name="tag"
              defaultValue={tag}
              items={[
                { value: '', label: 'All tags' },
                ...ROADMAP_TAGS.map((tag) => ({ value: tag, label: tag })),
              ]}
            >
              <SelectTrigger
                id="roadmap-tag"
                className="w-full focus-visible:ring-1"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectGroup>
                  <SelectItem value="">All tags</SelectItem>
                  {ROADMAP_TAGS.map((tag) => (
                    <SelectItem key={tag} value={tag}>
                      {tag}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </FieldGroup>
        <Button type="submit">
          <Search data-icon="inline-start" />
          Search
        </Button>
      </form>
      {results.length === 0 && (
        <p className="py-8 text-muted-foreground">
          {mine
            ? 'No roadmaps yet. Explore public roadmaps to find one to fork.'
            : 'No roadmaps found.'}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {results.slice(0, 24).map((roadmap) => (
          <Card key={roadmap.id} className="relative h-full rounded-lg">
            <Link
              href={`/roadmaps/${roadmap.id}`}
              aria-labelledby={`${roadmap.id}-name`}
              className="absolute inset-0 rounded-lg outline-none transition-shadow hover:ring-2 hover:ring-ring/50 focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span className="sr-only">{roadmap.title}</span>
            </Link>
            <CardHeader>
              <CardTitle>
                <h2 id={`${roadmap.id}-name`}>{roadmap.title}</h2>
              </CardTitle>
              <CardDescription>{roadmap.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {(!mine || roadmap.sourceId) && (
                <p className="wrap-break-word text-sm text-muted-foreground">
                  {!mine && `By ${roadmap.author?.name ?? 'Unknown author'}`}
                  {roadmap.sourceId && (
                    <>
                      {!mine && ' · '}
                      <ForkAttribution source={roadmap.source} />
                    </>
                  )}
                </p>
              )}
              <div className="flex flex-wrap gap-1">
                {roadmap.tags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    {tag}
                  </Badge>
                ))}
                {mine && <Badge variant="outline">{roadmap.visibility}</Badge>}
              </div>
            </CardContent>
            <CardFooter className="mt-auto flex-col gap-2">
              <div className="flex w-full flex-wrap items-center gap-2">
                {roadmap.progress ? (
                  <>
                    <span>{STATUS_LABELS[roadmap.progress.status]}</span>
                    <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                      {roadmap.progress.completed}/{roadmap.topics} topics ·{' '}
                      {roadmap.progress.percentage}%
                    </span>
                  </>
                ) : (
                  <span className="mr-auto">{roadmap.topics} topics</span>
                )}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </div>
              {roadmap.progress && (
                <Progress
                  className="w-full"
                  aria-label={`${roadmap.title} completion`}
                  value={roadmap.progress.percentage}
                />
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
      <nav className="flex gap-4 text-sm" aria-label="Search pages">
        {page > 1 && (
          <Link href={`/roadmaps?${nextParams}&page=${page - 1}`}>
            Previous
          </Link>
        )}
        {results.length > 24 && (
          <Link href={`/roadmaps?${nextParams}&page=${page + 1}`}>Next</Link>
        )}
      </nav>
    </main>
  )
}
