import { describe, expect, it } from 'vitest'

import { frontendRoadmap } from './fixtures/frontend'
import { EMPTY_PROGRESS, summarizeProgress, type NodeStatus } from './progress'

const requiredIds = [
  'web-foundations',
  'html',
  'css',
  'javascript',
  'typescript',
  'react',
  'react-testing',
  'performance',
  'deployment',
]

describe('learning progress', () => {
  it('starts only after an explicit start action', () => {
    expect(summarizeProgress(frontendRoadmap, EMPTY_PROGRESS)).toMatchObject({
      status: 'not-started',
      percentage: 0,
      requiredTotal: 9,
    })
    expect(
      summarizeProgress(frontendRoadmap, { started: true, nodes: {} }).status,
    ).toBe('in-progress')
  })

  it('completes the required path without optional branches or their required children', () => {
    const nodes = Object.fromEntries(
      requiredIds.map((id) => [id, 'completed' as NodeStatus]),
    )
    expect(
      summarizeProgress(frontendRoadmap, { started: true, nodes }),
    ).toMatchObject({
      status: 'completed',
      percentage: 50,
      completed: 9,
      requiredCompleted: 9,
      requiredTotal: 9,
    })
  })

  it('does not count skipped or in-progress topics toward completion', () => {
    const nodes = Object.fromEntries(
      frontendRoadmap.nodes.map((node) => [node.id, 'completed' as NodeStatus]),
    )
    nodes.html = 'skipped'
    nodes.css = 'in-progress'
    expect(
      summarizeProgress(frontendRoadmap, { started: true, nodes }),
    ).toMatchObject({ status: 'in-progress', percentage: 89 })
    nodes.html = 'completed'
    nodes.css = 'completed'
    expect(
      summarizeProgress(frontendRoadmap, { started: true, nodes }),
    ).toMatchObject({ status: 'completed', percentage: 100 })
    nodes.html = 'not-started'
    expect(
      summarizeProgress(frontendRoadmap, { started: true, nodes }).status,
    ).toBe('in-progress')
  })
})
