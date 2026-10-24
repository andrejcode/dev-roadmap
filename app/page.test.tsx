import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { TopicContent } from '@/components/roadmap/topic-content'
import { Roadmap } from '@/components/roadmap'
import { roadmaps } from '@/lib/roadmap/fixtures'
import { frontendRoadmap } from '@/lib/roadmap/fixtures/frontend'
import Home from './page'
import RoadmapsPage from './roadmaps/page'
import RoadmapPage from './roadmaps/[id]/page'

afterEach(cleanup)
afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
})

function coordinate(node: HTMLElement, axis: 'x' | 'y') {
  return Number.parseFloat(
    node.style.getPropertyValue(`--roadmap-node-${axis}`),
  )
}

describe('Home', () => {
  it('welcomes visitors and links to the roadmap catalog', () => {
    render(<Home />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Welcome to DevRoadmap' }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Browse roadmaps' }),
    ).toHaveAttribute('href', '/roadmaps')
    expect(
      screen.queryByRole('region', { name: 'Roadmap canvas' }),
    ).not.toBeInTheDocument()
  })
})

describe('Roadmap pages', () => {
  it('lists both roadmaps as links with descriptions and topic counts', () => {
    render(<RoadmapsPage />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Roadmaps' }),
    ).toBeVisible()
    expect(screen.getAllByRole('link')).toHaveLength(roadmaps.length)
    for (const roadmap of roadmaps) {
      const link = screen.getByRole('link', { name: roadmap.title })
      expect(link).toHaveAttribute('href', `/roadmaps/${roadmap.id}`)
      expect(within(link).getByText(roadmap.description)).toBeVisible()
      expect(
        within(link).getByText(`${roadmap.nodes.length} topics`),
      ).toBeVisible()
    }
  })

  it.each(roadmaps)('renders the $title route', async (roadmap) => {
    render(await RoadmapPage({ params: Promise.resolve({ id: roadmap.id }) }))
    expect(
      screen.getByRole('heading', { level: 1, name: roadmap.title }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Roadmaps' })).toHaveAttribute(
      'href',
      '/roadmaps',
    )
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(
      roadmap.nodes.length,
    )
  })

  it('rejects an unknown roadmap ID', async () => {
    await expect(
      RoadmapPage({ params: Promise.resolve({ id: 'missing' }) }),
    ).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
  })
})

function FrontendRoadmap() {
  return (
    <main>
      <Roadmap roadmap={frontendRoadmap} />
    </main>
  )
}

describe('Roadmap', () => {
  it('finishes below 100%, confirms undoing a required topic, and resets individual topics', async () => {
    const nodes = Object.fromEntries(
      [
        'web-foundations',
        'html',
        'css',
        'javascript',
        'typescript',
        'react',
        'react-testing',
        'performance',
        'deployment',
      ].map((id) => [id, 'completed']),
    )
    localStorage.setItem(
      'dev-roadmap:progress:v1:frontend',
      JSON.stringify({ started: true, nodes }),
    )
    render(<FrontendRoadmap />)
    expect(screen.getByText('Completed')).toBeVisible()
    expect(screen.getByText('50% completed')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    const sheet = await screen.findByRole('dialog', { name: 'HTML' })
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Mark not completed' }),
    )
    let confirmation = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Confirm change' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(within(sheet).getByText('In progress')).toBeVisible()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Reset topic' }))
    confirmation = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Cancel' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(within(sheet).getByText('In progress')).toBeVisible()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Reset topic' }))
    confirmation = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Confirm change' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(within(sheet).getByText('Not started')).toBeVisible()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('44% completed')).toBeVisible()
    expect(screen.getByText('In progress')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    expect(
      within(await screen.findByRole('dialog', { name: 'HTML' })).getByText(
        'In progress',
      ),
    ).toBeVisible()
  })

  it('isolates roadmap progress and responds to changes from another tab', async () => {
    const view = render(<FrontendRoadmap />)
    fireEvent.click(screen.getByRole('button', { name: 'Start learning' }))
    view.rerender(
      <Roadmap
        roadmap={roadmaps.find((roadmap) => roadmap.id === 'backend')!}
      />,
    )
    expect(screen.getByRole('button', { name: 'Start learning' })).toBeVisible()
    view.rerender(<FrontendRoadmap />)
    expect(
      screen.queryByRole('button', { name: 'Start learning' }),
    ).not.toBeInTheDocument()
    localStorage.setItem(
      'dev-roadmap:progress:v1:frontend',
      JSON.stringify({ started: true, nodes: { html: 'completed' } }),
    )
    fireEvent(
      window,
      new StorageEvent('storage', { key: 'dev-roadmap:progress:v1:frontend' }),
    )
    expect(screen.getByText('6% completed')).toBeVisible()
  })

  it('keeps tracking in memory and warns when saving to storage fails', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    })
    render(
      <Roadmap roadmap={{ ...frontendRoadmap, id: 'storage-unavailable' }} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Start learning' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Browser storage is unavailable',
    )
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    const sheet = await screen.findByRole('dialog', { name: 'HTML' })
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Mark completed' }),
    )
    expect(within(sheet).getByText('Completed')).toBeVisible()
  })

  it('browses without starting, tracks opened topics after starting, and restores saved progress', async () => {
    const view = render(<FrontendRoadmap />)
    expect(screen.queryByText('0% completed')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    let sheet = await screen.findByRole('dialog', { name: 'HTML' })
    expect(
      within(sheet).queryByRole('button', { name: 'Mark completed' }),
    ).not.toBeInTheDocument()
    expect(localStorage.getItem('dev-roadmap:progress:v1:frontend')).toBeNull()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Start learning' }))
    expect(screen.getByText('0% completed')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    sheet = await screen.findByRole('dialog', { name: 'HTML' })
    expect(within(sheet).getByText('In progress')).toBeVisible()
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Mark completed' }),
    )
    expect(within(sheet).getByText('Completed')).toBeVisible()
    view.unmount()
    render(<FrontendRoadmap />)
    expect(screen.getByText('6% completed')).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'HTML' }).closest('article'),
    ).toHaveAttribute('data-node-status', 'completed')
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    sheet = await screen.findByRole('dialog', { name: 'HTML' })
    expect(within(sheet).getByText('Completed')).toBeVisible()
  })

  it('marks skipped topics completed without confirmation', async () => {
    render(<FrontendRoadmap />)
    fireEvent.click(screen.getByRole('button', { name: 'Start learning' }))
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    const sheet = await screen.findByRole('dialog', { name: 'HTML' })
    fireEvent.click(within(sheet).getByRole('button', { name: 'Skip topic' }))
    expect(within(sheet).getByText('Skipped')).toBeVisible()
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Mark completed' }),
    )
    expect(within(sheet).getByText('Completed')).toBeVisible()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('requires confirmation to undo completion, skip completed topics, or reset a roadmap', async () => {
    render(<FrontendRoadmap />)
    fireEvent.click(screen.getByRole('button', { name: 'Start learning' }))
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    const sheet = await screen.findByRole('dialog', { name: 'HTML' })
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Mark completed' }),
    )
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Mark not completed' }),
    )
    let confirmation = await screen.findByRole('alertdialog', {
      name: 'Change topic progress?',
    })
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Cancel' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(within(sheet).getByText('Completed')).toBeVisible()

    fireEvent.click(within(sheet).getByRole('button', { name: 'Skip topic' }))
    confirmation = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Confirm change' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(within(sheet).getByText('Skipped')).toBeVisible()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('0% completed')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Reset progress' }))
    confirmation = await screen.findByRole('alertdialog', {
      name: 'Reset roadmap progress?',
    })
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Cancel' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(
      screen.queryByRole('button', { name: 'Start learning' }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reset progress' }))
    confirmation = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Reset roadmap' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('button', { name: 'Start learning' })).toBeVisible()
    expect(screen.queryByText('0% completed')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'HTML' }).closest('article'),
    ).toHaveAttribute('data-node-status', 'not-started')
  })

  it('renders structured learning material without an editable surface', async () => {
    render(<FrontendRoadmap />)
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))

    const dialog = within(await screen.findByRole('dialog', { name: 'HTML' }))
    expect(
      dialog.getByRole('heading', { name: 'Structure before styling' }),
    ).toBeVisible()
    expect(dialog.getByRole('table')).toBeVisible()
    expect(
      dialog.getByText('<h1>My first page</h1>', { exact: false }),
    ).toBeVisible()
    expect(
      dialog.getByRole('button', {
        name: 'MDN: Structuring content with HTML',
      }),
    ).toBeVisible()
    expect(dialog.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('renders the roadmap title and description as page content', () => {
    const { container } = render(<FrontendRoadmap />)
    const view = within(container)

    expect(
      view.getByRole('heading', { level: 1, name: 'Frontend Development' }),
    ).toBeInTheDocument()
    expect(view.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      view.getByText(
        'Learn how to build modern web applications using HTML, CSS, JavaScript, and React.',
      ),
    ).toBeInTheDocument()
    expect(container.querySelector('header')).not.toBeInTheDocument()
    expect(view.getByRole('main')).not.toHaveClass('p-4', 'h-svh')
  })

  it('renders the roadmap nodes and connection types', () => {
    const { container } = render(<FrontendRoadmap />)
    const view = within(container)

    for (const node of frontendRoadmap.nodes) {
      expect(
        view.getByRole('heading', { level: 2, name: node.title }),
      ).toBeVisible()
    }

    expect(
      container.querySelectorAll('[data-connection-type="required"]'),
    ).toHaveLength(9)
    expect(
      container.querySelectorAll('[data-connection-type="optional"]'),
    ).toHaveLength(8)

    const react = view.getByRole('heading', { level: 2, name: 'React' })
    const testing = view.getByRole('heading', {
      level: 2,
      name: 'State & Data',
    })
    const reactNode = react.closest('article')!
    const testingNode = testing.closest('article')!

    expect(coordinate(testingNode, 'x')).toBeLessThan(
      coordinate(reactNode, 'x'),
    )
    expect(coordinate(testingNode, 'y')).toBe(coordinate(reactNode, 'y'))

    const javascriptNode = view
      .getByRole('heading', { level: 2, name: 'JavaScript' })
      .closest('article')!
    const javascriptTestingNode = view
      .getByRole('heading', { level: 2, name: 'Git & Tooling' })
      .closest('article')!
    const fundamentalsNode = view
      .getByRole('heading', { level: 2, name: 'Unit Testing' })
      .closest('article')!

    expect(coordinate(javascriptTestingNode, 'x')).toBeLessThan(
      coordinate(javascriptNode, 'x'),
    )
    expect(coordinate(javascriptTestingNode, 'y')).toBe(
      coordinate(javascriptNode, 'y'),
    )
    expect(coordinate(fundamentalsNode, 'y')).toBeGreaterThan(
      coordinate(testingNode, 'y'),
    )
    expect(coordinate(fundamentalsNode, 'x')).toBe(coordinate(testingNode, 'x'))

    expect(container.querySelectorAll('[stroke-dasharray="7 7"]')).toHaveLength(
      8,
    )
  })

  it('opens node details and closes them with the close button or Escape', async () => {
    render(<FrontendRoadmap />)

    const htmlTrigger = screen.getByRole('button', {
      name: 'HTML',
    })
    fireEvent.click(htmlTrigger)

    const dialog = await screen.findByRole('dialog', { name: 'HTML' })
    expect(dialog).toHaveAccessibleDescription(
      'Learn the basics of HTML, the standard markup language for creating web pages.',
    )
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole('button', { name: 'React' }))
    const reactDialog = await screen.findByRole('dialog', { name: 'React' })
    expect(reactDialog).toHaveAccessibleDescription(
      'Learn the basics of React, a popular JavaScript library for building user interfaces.',
    )
    fireEvent.keyDown(reactDialog, { key: 'Escape', code: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('requires confirmation before opening an external resource', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    render(<FrontendRoadmap />)
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    const sheet = await screen.findByRole('dialog', { name: 'HTML' })
    const resource = within(sheet).getByRole('button', {
      name: 'MDN: Structuring content with HTML',
    })
    fireEvent.click(resource)
    const confirmation = await screen.findByRole('alertdialog', {
      name: 'Open external resource?',
    })
    expect(
      within(confirmation).getByText(
        'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content',
      ),
    ).toBeVisible()
    expect(open).not.toHaveBeenCalled()
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Cancel' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(open).not.toHaveBeenCalled()
    expect(sheet).toBeVisible()

    fireEvent.click(resource)
    const nextConfirmation = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(nextConfirmation).getByRole('button', { name: 'Continue' }),
    )
    expect(open).toHaveBeenCalledExactlyOnceWith(
      'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content',
      '_blank',
      'noopener,noreferrer',
    )
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(sheet).toBeVisible()
  })

  it('renders code as text and rejects unsafe documents without mounting markup', () => {
    const { container, rerender } = render(
      <TopicContent
        content={{
          type: 'doc',
          content: [
            {
              type: 'codeBlock',
              content: [
                {
                  type: 'text',
                  text: '<script>alert("not executable")</script>',
                },
              ],
            },
          ],
        }}
      />,
    )
    expect(container.querySelector('pre code')).toHaveTextContent(
      '<script>alert("not executable")</script>',
    )
    expect(container.querySelector('script')).not.toBeInTheDocument()
    expect(
      container.querySelector('[contenteditable="true"]'),
    ).not.toBeInTheDocument()
    rerender(
      <TopicContent
        content={{
          type: 'doc',
          content: [{ type: 'iframe', attrs: { src: 'https://example.com' } }],
        }}
      />,
    )
    expect(
      screen.getByText("This topic's learning material is unavailable."),
    ).toBeVisible()
    expect(container.querySelector('iframe')).not.toBeInTheDocument()
  })

  it('toggles focus mode without replacing the viewport or resetting zoom', () => {
    render(<FrontendRoadmap />)
    const viewport = screen.getByRole('region', { name: 'Roadmap canvas' })
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    viewport.scrollTop = 200
    viewport.scrollLeft = 120
    fireEvent.click(screen.getByRole('button', { name: 'Maximize roadmap' }))
    expect(
      screen.getByRole('button', { name: 'Minimize roadmap' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: 'Roadmap canvas' })).toBe(
      viewport,
    )
    expect(screen.getByLabelText('Zoom level')).toHaveTextContent('125%')
    expect(viewport.scrollTop).toBe(200)
    expect(viewport.scrollLeft).toBe(120)
    fireEvent.click(screen.getByRole('button', { name: 'Minimize roadmap' }))
    expect(
      screen.getByRole('button', { name: 'Maximize roadmap' }),
    ).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Maximize roadmap' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(
      screen.getByRole('button', { name: 'Maximize roadmap' }),
    ).toHaveFocus()
  })

  it('lets a node sheet handle Escape before minimizing the roadmap', async () => {
    render(<FrontendRoadmap />)
    fireEvent.click(screen.getByRole('button', { name: 'Maximize roadmap' }))
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    const sheet = await screen.findByRole('dialog', { name: 'HTML' })
    fireEvent.keyDown(sheet, { key: 'Escape', code: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(
      screen.getByRole('button', { name: 'Minimize roadmap' }),
    ).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(
      screen.getByRole('button', { name: 'Maximize roadmap' }),
    ).toBeVisible()
  })

  it('zooms the roadmap within limits and resets to the default level', () => {
    render(<FrontendRoadmap />)

    const controls = within(
      screen.getByRole('group', { name: 'Roadmap zoom controls' }),
    )
    const zoomIn = controls.getByRole('button', { name: 'Zoom in' })
    const zoomOut = controls.getByRole('button', { name: 'Zoom out' })
    const reset = controls.getByRole('button', { name: 'Reset zoom' })
    const level = controls.getByLabelText('Zoom level')

    expect(level).toHaveTextContent('100%')
    expect(reset).toBeDisabled()
    fireEvent.click(zoomIn)
    expect(level).toHaveTextContent('125%')
    expect(reset).toBeEnabled()
    fireEvent.click(zoomOut)
    expect(level).toHaveTextContent('100%')

    for (let index = 0; index < 8; index += 1) {
      fireEvent.click(zoomOut)
    }
    expect(level).toHaveTextContent('50%')
    expect(zoomOut).toBeDisabled()
    expect(zoomIn).toBeEnabled()

    for (let index = 0; index < 10; index += 1) {
      fireEvent.click(zoomIn)
    }
    expect(level).toHaveTextContent('200%')
    expect(zoomIn).toBeDisabled()
    expect(zoomOut).toBeEnabled()

    fireEvent.click(reset)
    expect(level).toHaveTextContent('100%')
    expect(reset).toBeDisabled()
  })
})
