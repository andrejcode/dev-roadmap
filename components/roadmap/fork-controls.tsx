'use client'

import { CircleAlert, GitFork, Save } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function ForkControls({
  id,
  signedIn,
  owned,
  visibility,
  existingForkId,
}: {
  id: string
  signedIn: boolean
  owned: boolean
  visibility: string
  existingForkId?: string
}) {
  const router = useRouter()
  const [selected, setSelected] = useState(owned ? visibility : 'private')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!signedIn) {
    return null
  }
  if (existingForkId) {
    return (
      <Link
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
        href={`/roadmaps/${existingForkId}`}
      >
        Open your fork
      </Link>
    )
  }

  async function save() {
    setPending(true)
    setError(null)
    try {
      const response = await fetch(`/api/roadmaps/${encodeURIComponent(id)}`, {
        method: owned ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'visibility', visibility: selected }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error ?? 'Unable to save roadmap.')
      }
      if (owned) {
        router.refresh()
      } else {
        router.push(`/roadmaps/${result.id}`)
      }
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Unable to save roadmap.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <Field className="w-36">
        <FieldLabel htmlFor="fork-visibility">
          {owned ? 'Visibility' : 'Fork visibility'}
        </FieldLabel>
        <Select
          value={selected}
          onValueChange={(value) => value && setSelected(value)}
          items={[
            { value: 'private', label: 'Private' },
            { value: 'public', label: 'Public' },
          ]}
        >
          <SelectTrigger
            id="fork-visibility"
            className="w-full"
            disabled={pending}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="private">Private</SelectItem>
              <SelectItem value="public">Public</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <Button
        size="sm"
        onClick={() => {
          void save()
        }}
        disabled={pending || (owned && selected === visibility)}
      >
        {owned ? (
          <Save data-icon="inline-start" />
        ) : (
          <GitFork data-icon="inline-start" />
        )}
        {pending ? 'Saving...' : owned ? 'Save visibility' : 'Fork roadmap'}
      </Button>
      {error && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
