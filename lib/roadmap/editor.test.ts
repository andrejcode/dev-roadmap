import { describe, expect, it } from 'vitest'

import {
  availableSides,
  putTopic,
  removeBranch,
  roadmapDraftSchema,
} from './editor'
import type { RoadmapDefinition } from './types'

const roadmap: RoadmapDefinition = {
  id: 'test',
  authorId: 'owner',
  title: 'Test',
  description: '',
  tags: [],
  entryNodeId: 'first',
  nodes: [
    {
      id: 'first',
      title: 'First',
      description: '',
      next: {
        required: { id: 'second', orientation: 'down' },
        optional: { id: 'branch', orientation: 'right' },
      },
    },
    { id: 'second', title: 'Second', description: '' },
    {
      id: 'branch',
      title: 'Branch',
      description: '',
      next: { required: { id: 'last', orientation: 'down' } },
    },
    { id: 'last', title: 'Last', description: '' },
  ],
}
const draft = () => ({
  title: roadmap.title,
  description: '',
  tags: [],
  visibility: 'private',
  entryNodeId: roadmap.entryNodeId,
  nodes: structuredClone(roadmap.nodes),
})

describe('roadmap editor validation', () => {
  it('accepts a required chain and optional branches with empty descriptions', () => {
    expect(roadmapDraftSchema.safeParse(draft()).success).toBe(true)
  })
  it('rejects oversized or blank titles, descriptions, and unsafe content', () => {
    for (const title of ['', '   ', 'a'.repeat(101)]) {
      expect(roadmapDraftSchema.safeParse({ ...draft(), title }).success).toBe(
        false,
      )
    }
    expect(
      roadmapDraftSchema.safeParse({ ...draft(), description: 'a'.repeat(501) })
        .success,
    ).toBe(false)
    for (const content of [
      {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'a'.repeat(30001) }],
          },
        ],
      },
      { type: 'script' },
      {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'link',
                marks: [
                  { type: 'link', attrs: { href: 'javascript:alert(1)' } },
                ],
              },
            ],
          },
        ],
      },
    ]) {
      const input = draft()
      input.nodes[0].content = content
      expect(roadmapDraftSchema.safeParse(input).success).toBe(false)
    }
  })
  it('rejects duplicate IDs, disconnected graphs, occupied sides, multiple required successors and unknown tags', () => {
    expect(
      roadmapDraftSchema.safeParse({ ...draft(), tags: ['invented'] }).success,
    ).toBe(false)
    expect(
      roadmapDraftSchema.safeParse({
        ...draft(),
        nodes: [...roadmap.nodes, roadmap.nodes[0]],
      }).success,
    ).toBe(false)
    expect(
      roadmapDraftSchema.safeParse({
        ...draft(),
        nodes: [
          ...roadmap.nodes,
          { id: 'orphan', title: 'Orphan', description: '' },
        ],
      }).success,
    ).toBe(false)
    const input = draft()
    input.nodes[0].next!.optional = { id: 'branch', orientation: 'down' }
    expect(roadmapDraftSchema.safeParse(input).success).toBe(false)
    expect(
      roadmapDraftSchema.safeParse({
        ...draft(),
        nodes: [
          {
            ...roadmap.nodes[0],
            next: {
              required: [
                { id: 'second', orientation: 'down' },
                { id: 'branch', orientation: 'right' },
              ],
            },
          },
          ...roadmap.nodes.slice(1),
        ],
      }).success,
    ).toBe(false)
  })
  it('hides incoming and outgoing connection sides', () => {
    expect(availableSides(roadmap, 'first')).toEqual(['up', 'left'])
    expect(availableSides(roadmap, 'branch')).toEqual(['up', 'right'])
  })
  it('adds topics and changes connection types without replacing a required sibling or mutating the original', () => {
    expect(
      putTopic(roadmap, roadmap.nodes[1], 'first', 'down', 'required'),
    ).toBe(roadmap)
    expect(putTopic(roadmap, roadmap.nodes[0])).toBe(roadmap)
    const added = putTopic(
      roadmap,
      { id: 'new', title: 'New', description: '' },
      'first',
      'up',
      'optional',
    )
    expect(added.nodes).toHaveLength(5)
    expect(roadmap.nodes[0].next?.optional).toEqual({
      id: 'branch',
      orientation: 'right',
    })
    expect(() =>
      putTopic(roadmap, roadmap.nodes[2], 'first', 'right', 'required'),
    ).toThrow('required next topic')
    const changed = putTopic(
      roadmap,
      roadmap.nodes[1],
      'first',
      'down',
      'optional',
    )
    expect(changed.nodes[0].next?.required).toBeUndefined()
    expect(roadmap.nodes[0].next?.required?.id).toBe('second')
  })
  it('deletes descendants and connections but preserves the entry', () => {
    const result = removeBranch(roadmap, 'branch')
    expect(result.nodes.map((node) => node.id)).toEqual(['first', 'second'])
    expect(result.nodes[0].next?.optional).toEqual([])
    expect(
      roadmapDraftSchema.safeParse({ ...draft(), nodes: result.nodes }).success,
    ).toBe(true)
    expect(() => removeBranch(roadmap, 'first')).toThrow('starting topic')
    expect(roadmap.nodes).toHaveLength(4)
  })
})
