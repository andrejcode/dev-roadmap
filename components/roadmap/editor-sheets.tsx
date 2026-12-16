'use client'

import type { JSONContent } from '@tiptap/core'
import { Save, Trash2, X } from 'lucide-react'
import { useState } from 'react'

import { TopicEditor } from './topic-editor'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  ROADMAP_LIMITS,
  topicSchema,
  visibilitySchema,
} from '@/lib/roadmap/editor'
import { ROADMAP_TAGS, isRoadmapTag, type RoadmapTag } from '@/lib/roadmap/tags'
import type { ConnectionType, RoadmapNode } from '@/lib/roadmap/types'

const sheetClass =
  'overflow-y-auto motion-reduce:transition-none data-[side=right]:w-full data-[side=right]:sm:max-w-none data-[side=right]:lg:w-lg'

export function MetadataSheet({
  initial,
  creating,
  onApply,
  onClose,
}: {
  initial: {
    title: string
    description: string
    tags: RoadmapTag[]
    visibility: string
  }
  creating: boolean
  onApply: (metadata: {
    title: string
    description: string
    tags: RoadmapTag[]
    visibility: 'public' | 'private'
  }) => void
  onClose: () => void
}) {
  const [title, setTitle] = useState(initial.title)
  const [description, setDescription] = useState(initial.description)
  const [tags, setTags] = useState(initial.tags)
  const [visibility, setVisibility] = useState(initial.visibility)
  const [pendingVisibility, setPendingVisibility] = useState<
    'public' | 'private' | null
  >(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <SheetContent className={sheetClass}>
        <SheetHeader className="px-6 pt-6 pr-14">
          <SheetTitle>
            {creating ? 'New roadmap' : 'Roadmap details'}
          </SheetTitle>
        </SheetHeader>
        <form
          noValidate
          className="flex flex-col gap-6 px-6 pb-8"
          onSubmit={(event) => {
            event.preventDefault()
            const result = topicSchema
              .pick({ title: true, description: true })
              .safeParse({ title, description })
            if (!result.success) {
              setErrors(
                Object.fromEntries(
                  result.error.issues.map((issue) => [
                    String(issue.path[0]),
                    issue.message,
                  ]),
                ),
              )
              return
            }
            onApply({
              ...result.data,
              tags,
              visibility: visibilitySchema.parse(visibility),
            })
          }}
        >
          <FieldGroup>
            <Field data-invalid={Boolean(errors.title)}>
              <FieldLabel htmlFor="roadmap-name">Roadmap name</FieldLabel>
              <Input
                id="roadmap-name"
                value={title}
                maxLength={ROADMAP_LIMITS.title}
                aria-invalid={Boolean(errors.title)}
                aria-describedby="roadmap-name-count"
                onChange={(event) => {
                  setTitle(event.target.value)
                  setErrors({ ...errors, title: '' })
                }}
              />
              <FieldDescription id="roadmap-name-count">
                {title.length} / {ROADMAP_LIMITS.title} characters
              </FieldDescription>
              {errors.title && <FieldError>{errors.title}</FieldError>}
            </Field>
            <Field>
              <FieldLabel id="visibility-label">Visibility</FieldLabel>
              <ToggleGroup
                aria-labelledby="visibility-label"
                value={[visibility]}
                onValueChange={([value]) => {
                  if (value === 'public' || value === 'private') {
                    setPendingVisibility(value)
                  }
                }}
                variant="outline"
                spacing={0}
              >
                <ToggleGroupItem value="private">Private</ToggleGroupItem>
                <ToggleGroupItem value="public">Public</ToggleGroupItem>
              </ToggleGroup>
            </Field>
            <Field data-invalid={Boolean(errors.description)}>
              <FieldLabel htmlFor="roadmap-description">Description</FieldLabel>
              <Textarea
                id="roadmap-description"
                value={description}
                maxLength={ROADMAP_LIMITS.description}
                aria-invalid={Boolean(errors.description)}
                aria-describedby="roadmap-description-count"
                onChange={(event) => {
                  setDescription(event.target.value)
                  setErrors({ ...errors, description: '' })
                }}
              />
              <FieldDescription id="roadmap-description-count">
                {description.length} / {ROADMAP_LIMITS.description} characters
              </FieldDescription>
              {errors.description && (
                <FieldError>{errors.description}</FieldError>
              )}
            </Field>
            <Field>
              <FieldLabel htmlFor="roadmap-tags">Tags</FieldLabel>
              <Select
                value={null}
                items={ROADMAP_TAGS.filter((tag) => !tags.includes(tag)).map(
                  (tag) => ({ value: tag, label: tag }),
                )}
                onValueChange={(value) => {
                  if (
                    typeof value === 'string' &&
                    isRoadmapTag(value) &&
                    !tags.includes(value)
                  ) {
                    setTags([...tags, value])
                  }
                }}
              >
                <SelectTrigger id="roadmap-tags" className="w-full">
                  <SelectValue placeholder="Add tag" />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>
                    {ROADMAP_TAGS.filter((tag) => !tags.includes(tag)).map(
                      (tag) => (
                        <SelectItem key={tag} value={tag}>
                          {tag}
                        </SelectItem>
                      ),
                    )}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    {tag}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Remove ${tag} tag`}
                      title={`Remove ${tag} tag`}
                      onClick={() =>
                        setTags(tags.filter((value) => value !== tag))
                      }
                    >
                      <X />
                    </Button>
                  </Badge>
                ))}
              </div>
            </Field>
          </FieldGroup>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">
              <Save data-icon="inline-start" />
              {creating ? 'Create roadmap' : 'Apply details'}
            </Button>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
        {pendingVisibility && (
          <AlertDialog
            open
            onOpenChange={(open) => {
              if (!open) {
                setPendingVisibility(null)
              }
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Make roadmap {pendingVisibility}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {pendingVisibility === 'public'
                    ? 'Once you save, anyone can find, view, and fork this roadmap.'
                    : 'Once you save, only you can view this roadmap. Existing forks will not be affected.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    setVisibility(pendingVisibility)
                    setPendingVisibility(null)
                  }}
                >
                  Make {pendingVisibility}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </SheetContent>
    </Sheet>
  )
}

export function TopicSheet({
  node,
  adding,
  entry,
  initialType,
  canRequire,
  canOptional,
  onApply,
  onDelete,
  onClose,
}: {
  node: RoadmapNode
  adding: boolean
  entry: boolean
  initialType: ConnectionType
  canRequire: boolean
  canOptional: boolean
  onApply: (node: RoadmapNode, type: ConnectionType) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [title, setTitle] = useState(node.title)
  const [description, setDescription] = useState(node.description)
  const [content, setContent] = useState<JSONContent | undefined>(node.content)
  const [type, setType] = useState(initialType)
  const [errors, setErrors] = useState<Record<string, string>>({})
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <SheetContent className={sheetClass}>
        <SheetHeader className="px-6 pt-6 pr-14">
          <SheetTitle>{adding ? 'Add topic' : 'Edit topic'}</SheetTitle>
        </SheetHeader>
        <form
          noValidate
          className="flex flex-col gap-6 px-6 pb-8"
          onSubmit={(event) => {
            event.preventDefault()
            const result = topicSchema.safeParse({
              ...node,
              title,
              description,
              content,
            })
            if (!result.success) {
              setErrors(
                Object.fromEntries(
                  result.error.issues.map((issue) => [
                    String(issue.path[0]),
                    issue.message,
                  ]),
                ),
              )
              return
            }
            onApply(result.data, type)
          }}
        >
          <FieldGroup>
            <Field data-invalid={Boolean(errors.title)}>
              <FieldLabel htmlFor="topic-title">Title</FieldLabel>
              <Input
                id="topic-title"
                value={title}
                maxLength={ROADMAP_LIMITS.title}
                aria-invalid={Boolean(errors.title)}
                aria-describedby="topic-title-count"
                onChange={(event) => {
                  setTitle(event.target.value)
                  setErrors({ ...errors, title: '' })
                }}
              />
              <FieldDescription id="topic-title-count">
                {title.length} / {ROADMAP_LIMITS.title} characters
              </FieldDescription>
              {errors.title && <FieldError>{errors.title}</FieldError>}
            </Field>
            <Field data-invalid={Boolean(errors.description)}>
              <FieldLabel htmlFor="topic-description">Description</FieldLabel>
              <Textarea
                id="topic-description"
                value={description}
                maxLength={ROADMAP_LIMITS.description}
                aria-invalid={Boolean(errors.description)}
                aria-describedby="topic-description-count"
                onChange={(event) => {
                  setDescription(event.target.value)
                  setErrors({ ...errors, description: '' })
                }}
              />
              <FieldDescription id="topic-description-count">
                {description.length} / {ROADMAP_LIMITS.description} characters
              </FieldDescription>
              {errors.description && (
                <FieldError>{errors.description}</FieldError>
              )}
            </Field>
            {!entry && (
              <Field>
                <FieldLabel id="connection-type-label">Connection</FieldLabel>
                <ToggleGroup
                  aria-labelledby="connection-type-label"
                  value={[type]}
                  onValueChange={(values) => {
                    if (values[0] === 'required' || values[0] === 'optional') {
                      setType(values[0])
                    }
                  }}
                  variant="outline"
                  spacing={0}
                >
                  <ToggleGroupItem value="required" disabled={!canRequire}>
                    Required
                  </ToggleGroupItem>
                  <ToggleGroupItem value="optional" disabled={!canOptional}>
                    Optional
                  </ToggleGroupItem>
                </ToggleGroup>
                {!canRequire && (
                  <FieldDescription>
                    A required next topic already exists.
                  </FieldDescription>
                )}
                {!canOptional && (
                  <FieldDescription>
                    The parent already has three optional next topics.
                  </FieldDescription>
                )}
              </Field>
            )}
            <TopicEditor
              content={content}
              onChange={(value) => {
                setContent(value)
                setErrors({ ...errors, content: '' })
              }}
            />
            {errors.content && <FieldError>{errors.content}</FieldError>}
          </FieldGroup>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">
              <Save data-icon="inline-start" />
              {adding ? 'Add topic' : 'Apply topic'}
            </Button>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            {!adding && !entry && (
              <Button type="button" variant="destructive" onClick={onDelete}>
                <Trash2 data-icon="inline-start" />
                Delete branch
              </Button>
            )}
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
