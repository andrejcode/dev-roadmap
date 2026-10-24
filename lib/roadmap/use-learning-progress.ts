'use client'

import { useState, useSyncExternalStore } from 'react'

import {
  EMPTY_PROGRESS,
  parseProgress,
  summarizeProgress,
  type LearningProgress,
  type NodeStatus,
} from './progress'
import type { RoadmapDefinition } from './types'

const CHANGE_EVENT = 'roadmap-progress-change'
const fallback = new Map<string, string>()

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

export function useLearningProgress(roadmap: RoadmapDefinition) {
  const key = `dev-roadmap:progress:v1:${roadmap.id}`
  const [storageUnavailable, setStorageUnavailable] = useState(false)

  function read() {
    if (fallback.has(key)) {
      return fallback.get(key)!
    }
    try {
      return window.localStorage.getItem(key)
    } catch {
      return fallback.get(key) ?? null
    }
  }

  const saved = useSyncExternalStore(subscribe, read, () => null)
  const progress = parseProgress(saved, roadmap)

  function update(change: (current: LearningProgress) => LearningProgress) {
    const next = JSON.stringify(change(parseProgress(read(), roadmap)))
    try {
      window.localStorage.setItem(key, next)
      fallback.delete(key)
      setStorageUnavailable(false)
    } catch {
      fallback.set(key, next)
      setStorageUnavailable(true)
    }
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }

  function setNodeStatus(id: string, status: NodeStatus) {
    update((current) =>
      current.started && roadmap.nodes.some((node) => node.id === id)
        ? { ...current, nodes: { ...current.nodes, [id]: status } }
        : current,
    )
  }

  function openNode(id: string) {
    const current = parseProgress(read(), roadmap)
    if (
      current.started &&
      (!current.nodes[id] || current.nodes[id] === 'not-started')
    ) {
      setNodeStatus(id, 'in-progress')
    }
  }

  return {
    progress,
    summary: summarizeProgress(roadmap, progress),
    storageUnavailable: storageUnavailable || fallback.has(key),
    start: () => update((current) => ({ ...current, started: true })),
    reset: () => update(() => EMPTY_PROGRESS),
    openNode,
    setNodeStatus,
  }
}
