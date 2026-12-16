'use client'

import { CircleAlert, Pencil, Plus, Save, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { MetadataSheet, TopicSheet } from './editor-sheets'
import { RoadmapCanvas } from './roadmap-canvas'
import { RoadmapHeader } from './roadmap-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  connections,
  putTopic,
  removeBranch,
  roadmapDraftSchema,
  ROADMAP_LIMITS,
} from '@/lib/roadmap/editor'
import { EMPTY_PROGRESS } from '@/lib/roadmap/progress'
import type {
  ConnectionType,
  Orientation,
  RoadmapDefinition,
  RoadmapNode,
} from '@/lib/roadmap/types'

type Selection = {
  node: RoadmapNode
  parentId?: string
  orientation?: Orientation
  type: ConnectionType
  adding: boolean
}
const toDraft = (roadmap: RoadmapDefinition, visibility: string) => ({
  title: roadmap.title,
  description: roadmap.description,
  tags: roadmap.tags,
  entryNodeId: roadmap.entryNodeId,
  nodes: roadmap.nodes,
  visibility,
})

export function RoadmapEditor({
  initial,
  userId,
  initialVisibility = 'private',
  attribution,
  version,
  started = false,
}: {
  initial?: RoadmapDefinition
  userId: string
  initialVisibility?: string
  attribution?: ReactNode
  version?: string
  started?: boolean
}) {
  const router = useRouter()
  const [roadmap, setRoadmap] = useState<RoadmapDefinition>(
    initial ?? {
      id: 'draft',
      authorId: userId,
      title: '',
      description: '',
      tags: [],
      entryNodeId: '',
      nodes: [],
    },
  )
  const [visibility, setVisibility] = useState(initialVisibility)
  const [detailsOpen, setDetailsOpen] = useState(!initial)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resetAccepted, setResetAccepted] = useState(false)
  const [confirmVisibility, setConfirmVisibility] = useState(false)
  const [confirmation, setConfirmation] = useState<
    'reset' | 'cancel' | 'delete' | null
  >(started ? 'reset' : null)
  const [allowed, setAllowed] = useState(!started)
  const saved = useRef(false)
  const dirty =
    JSON.stringify(toDraft(roadmap, visibility)) !==
    JSON.stringify(initial ? toDraft(initial, initialVisibility) : null)
  const destination = initial
    ? `/roadmaps/${encodeURIComponent(initial.id)}`
    : '/roadmaps?view=mine'

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (dirty && !saved.current) {
        event.preventDefault()
      }
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [dirty])

  function addTopic(parentId?: string, orientation?: Orientation) {
    const parent = roadmap.nodes.find((node) => node.id === parentId)
    setSelection({
      node: { id: crypto.randomUUID(), title: '', description: '' },
      parentId,
      orientation,
      type: parent?.next?.required ? 'optional' : 'required',
      adding: true,
    })
  }
  function editTopic(id: string) {
    const node = roadmap.nodes.find((node) => node.id === id)!
    for (const parent of roadmap.nodes) {
      const connection = connections(parent).find(
        (connection) => connection.id === id,
      )
      if (connection) {
        setSelection({
          node,
          parentId: parent.id,
          orientation: connection.orientation,
          type: connection.type,
          adding: false,
        })
        return
      }
    }
    setSelection({ node, type: 'required', adding: false })
  }
  async function save() {
    const result = roadmapDraftSchema.safeParse(toDraft(roadmap, visibility))
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Invalid roadmap.')
      return
    }
    setPending(true)
    setError(null)
    try {
      const response = await fetch(
        initial
          ? `/api/roadmaps/${encodeURIComponent(initial.id)}`
          : '/api/roadmaps',
        {
          method: initial ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            initial
              ? {
                  action: 'edit',
                  draft: result.data,
                  version,
                  resetProgress: resetAccepted,
                }
              : result.data,
          ),
        },
      )
      const body = await response.json()
      if (!response.ok) {
        if (
          response.status === 409 &&
          body.error === 'Confirm the learning progress reset before saving.'
        ) {
          setConfirmation('reset')
        }
        throw new Error(body.error ?? 'Unable to save roadmap.')
      }
      saved.current = true
      router.replace(`/roadmaps/${encodeURIComponent(body.id)}`)
      router.refresh()
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to save roadmap.',
      )
      setPending(false)
    }
  }
  const parent = roadmap.nodes.find((node) => node.id === selection?.parentId)
  const canRequire =
    !parent?.next?.required || parent.next.required.id === selection?.node.id
  const canOptional =
    !parent ||
    connections(parent).filter(
      (connection) =>
        connection.type === 'optional' && connection.id !== selection?.node.id,
    ).length < 3

  return (
    <TooltipProvider>
      <main
        data-roadmap-page
        data-roadmap-editor
        aria-busy={pending}
        className="relative isolate flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto has-data-[roadmap-maximized=true]:overflow-clip"
      >
        <div className="flex min-h-112 min-w-0 flex-1 flex-col px-4 pb-4 sm:min-h-0 sm:px-6 sm:pb-6">
          <RoadmapHeader
            roadmap={roadmap}
            visibility={visibility}
            attribution={attribution}
            editing
            actions={
              allowed && (
                <>
                  <Button
                    variant="outline"
                    disabled={pending}
                    onClick={() => setDetailsOpen(true)}
                  >
                    <Pencil data-icon="inline-start" />
                    Details
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={pending}
                    onClick={() => {
                      if (dirty) {
                        setConfirmation('cancel')
                      } else {
                        router.replace(destination)
                      }
                    }}
                  >
                    <X data-icon="inline-start" />
                    Cancel
                  </Button>
                  <Button
                    aria-label={pending ? 'Saving...' : 'Save roadmap'}
                    disabled={pending || !dirty || !roadmap.nodes.length}
                    onClick={() => {
                      if (initial && visibility !== initialVisibility) {
                        setConfirmVisibility(true)
                      } else {
                        void save()
                      }
                    }}
                  >
                    <Save data-icon="inline-start" />
                    {pending ? (
                      'Saving...'
                    ) : (
                      <span>
                        Save<span className="max-sm:hidden"> roadmap</span>
                      </span>
                    )}
                  </Button>
                </>
              )
            }
          >
            {error && (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </RoadmapHeader>
          {allowed &&
            (roadmap.nodes.length ? (
              <RoadmapCanvas
                roadmap={roadmap}
                progress={EMPTY_PROGRESS}
                onNodeOpen={() => {}}
                onNodeStatusChange={() => {}}
                editor={{
                  disabled: pending,
                  addDisabled: roadmap.nodes.length >= ROADMAP_LIMITS.topics,
                  onEdit: editTopic,
                  onAdd: addTopic,
                }}
              />
            ) : (
              <div className="flex min-h-80 flex-1 items-center justify-center">
                <Button disabled={!roadmap.title} onClick={() => addTopic()}>
                  <Plus data-icon="inline-start" />
                  Add starting topic
                </Button>
              </div>
            ))}
        </div>
        {allowed && detailsOpen && (
          <MetadataSheet
            initial={{ ...roadmap, visibility }}
            creating={!initial && !roadmap.title}
            onClose={() => {
              if (!roadmap.title) {
                router.replace(destination)
              } else {
                setDetailsOpen(false)
              }
            }}
            onApply={({ visibility, ...metadata }) => {
              setRoadmap({ ...roadmap, ...metadata })
              setVisibility(visibility)
              setDetailsOpen(false)
              if (!roadmap.nodes.length) {
                addTopic()
              }
            }}
          />
        )}
        {allowed && selection && (
          <TopicSheet
            key={selection.node.id}
            node={selection.node}
            adding={selection.adding}
            entry={!selection.parentId}
            initialType={selection.type}
            canRequire={canRequire}
            canOptional={canOptional}
            onClose={() => setSelection(null)}
            onDelete={() => setConfirmation('delete')}
            onApply={(node, type) => {
              try {
                setRoadmap(
                  putTopic(
                    roadmap,
                    node,
                    selection.parentId,
                    selection.orientation,
                    type,
                  ),
                )
                setSelection(null)
                setError(null)
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : 'Unable to update topic.',
                )
              }
            }}
          />
        )}
        <AlertDialog
          open={confirmVisibility}
          onOpenChange={setConfirmVisibility}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Make roadmap {visibility}?</AlertDialogTitle>
              <AlertDialogDescription>
                {visibility === 'public'
                  ? 'Anyone will be able to find, view, and fork this roadmap.'
                  : 'Only you will be able to view this roadmap. Existing forks will remain available to their owners.'}{' '}
                This will save all draft changes.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setConfirmVisibility(false)
                  void save()
                }}
              >
                Save as {visibility}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog
          open={confirmation !== null}
          onOpenChange={(open) => {
            if (!open) {
              if (!allowed) {
                router.replace(destination)
              } else {
                setConfirmation(null)
              }
            }
          }}
        >
          <AlertDialogContent className="max-h-[calc(100svh-2rem)] max-w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {confirmation === 'reset'
                  ? 'Edit roadmap and reset progress?'
                  : confirmation === 'delete'
                    ? 'Delete this branch?'
                    : 'Discard roadmap changes?'}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {confirmation === 'reset'
                  ? 'Saving changes to roadmap content will reset all of its learning progress. Changing only visibility or canceling without saving keeps your progress. Other copies are unaffected.'
                  : confirmation === 'delete'
                    ? 'This topic and all of its descendants will be removed from the draft. The deletion takes effect when you save the roadmap.'
                    : 'Your unsaved changes will be discarded. The saved roadmap and learning progress will stay unchanged.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (confirmation === 'reset') {
                    setResetAccepted(true)
                    setAllowed(true)
                  } else if (confirmation === 'delete' && selection) {
                    setRoadmap(removeBranch(roadmap, selection.node.id))
                    setSelection(null)
                  } else {
                    saved.current = true
                    router.replace(destination)
                  }
                  setConfirmation(null)
                }}
              >
                {confirmation === 'reset'
                  ? 'Continue editing'
                  : confirmation === 'delete'
                    ? 'Delete branch'
                    : 'Discard changes'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </TooltipProvider>
  )
}
