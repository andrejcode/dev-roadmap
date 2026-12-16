import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import type * as NextNavigation from 'next/navigation'
import { Children, isValidElement, type ComponentProps } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import Home from './page'
import RoadmapPage from './roadmaps/[id]/page'
import RoadmapsPage from './roadmaps/page'
import { AccountMenu } from '@/components/account-menu'
import { Roadmap } from '@/components/roadmap'
import { DeleteRoadmap } from '@/components/roadmap/delete-roadmap'
import { EditorNodeCard } from '@/components/roadmap/editor-node-card'
import { ForkAttribution } from '@/components/roadmap/fork-attribution'
import { ForkControls } from '@/components/roadmap/fork-controls'
import { TopicContent } from '@/components/roadmap/topic-content'
import { TooltipProvider } from '@/components/ui/tooltip'
import { authClient } from '@/lib/auth-client'
import { roadmaps } from '@/lib/roadmap/fixtures'
import { frontendRoadmap } from '@/lib/roadmap/fixtures/frontend'
import type { LearningProgress } from '@/lib/roadmap/progress'
import { getRoadmap, searchRoadmaps } from '@/lib/roadmap/service'

vi.mock('@/lib/auth', () => ({
  auth: { api: { getSession: vi.fn(async () => null) } },
}))
vi.mock('@/lib/auth-client', () => ({
  authClient: { signOut: vi.fn() },
}))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof NextNavigation>()),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))
vi.mock('@/lib/roadmap/service', () => {
  class RoadmapError extends Error {
    status = 404
  }
  return {
    RoadmapError,
    searchRoadmaps: vi.fn(async () =>
      roadmaps.map((roadmap) => ({
        ...roadmap,
        topics: roadmap.nodes.length,
        tags: [],
        author: { name: 'Dev Roadmap' },
      })),
    ),
    getRoadmap: vi.fn(async (id: string) => {
      const definition = roadmaps.find((roadmap) => roadmap.id === id)
      if (!definition) {
        throw new RoadmapError('Not found')
      }
      return {
        definition,
        authorId: 'dev-roadmap',
        author: { name: 'Dev Roadmap' },
        tags: definition.tags,
        visibility: 'public',
      }
    }),
  }
})

afterEach(cleanup)
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function coordinate(node: HTMLElement, axis: 'x' | 'y') {
  return Number.parseFloat(
    node.style.getPropertyValue(`--roadmap-node-${axis}`),
  )
}

describe('editor topic limit', () => {
  it('disables adding without disabling editing an existing topic', () => {
    const onEdit = vi.fn()
    render(
      <TooltipProvider>
        <EditorNodeCard
          node={{
            id: 'entry',
            title: 'Entry',
            description: '',
            x: 0,
            y: 0,
            position: { row: 0, column: 0 },
          }}
          sides={['up']}
          disabled={false}
          addDisabled
          onEdit={onEdit}
          onAdd={vi.fn()}
        />
      </TooltipProvider>,
    )
    expect(
      screen.getByRole('button', { name: 'Add topic up of Entry' }),
    ).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Edit topic: Entry' }))
    expect(onEdit).toHaveBeenCalledOnce()
  })
})

describe('Home', () => {
  it('links visitors to the catalog, editor and featured roadmap', () => {
    render(<Home />)
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Know what to learn next.',
      }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Create a roadmap' }),
    ).toHaveAttribute('href', '/roadmaps/new')
    expect(
      screen.getByRole('link', {
        name: /Explore the Frontend Development roadmap/,
      }),
    ).toHaveAttribute('href', '/roadmaps/frontend')
    expect(
      screen.getByRole('link', { name: 'Browse roadmaps' }),
    ).toHaveAttribute('href', '/roadmaps')
    expect(
      screen.queryByRole('region', { name: 'Roadmap canvas' }),
    ).not.toBeInTheDocument()
  })
})

describe('Account and fork error alerts', () => {
  it('cancels deletion without a request and keeps failed deletions open for retry', async () => {
    const fetch = vi.fn(async () => ({
      ok: false,
      json: async () => ({ error: 'Unable to delete roadmap.' }),
    }))
    vi.stubGlobal('fetch', fetch)
    render(<DeleteRoadmap id="owned" title="My roadmap" />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete roadmap' }))
    let dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Existing forks will not be affected.')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    )
    expect(fetch).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Delete roadmap' }))
    dialog = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Delete roadmap' }),
    )
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Unable to delete roadmap.',
    )
    expect(fetch).toHaveBeenCalledWith('/api/roadmaps/owned', {
      method: 'DELETE',
    })
    expect(
      within(dialog).getByRole('button', { name: 'Delete roadmap' }),
    ).toBeEnabled()
  })

  it('keeps the sign-in link for guests without a profile menu', () => {
    render(<AccountMenu user={null} />)
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
    )
    expect(
      screen.queryByRole('button', { name: 'Profile menu' }),
    ).not.toBeInTheDocument()
  })

  it('shows a dismissible sign-out alert without removing the account controls', async () => {
    vi.mocked(authClient.signOut).mockRejectedValueOnce(
      new Error('Unavailable'),
    )
    render(<AccountMenu user={{ name: 'Learner' }} />)
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Profile menu' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveAttribute('data-slot', 'alert')
    expect(alert).toHaveTextContent('Unable to sign out. Please try again.')
    expect(screen.getByRole('button', { name: 'Profile menu' })).toBeEnabled()
    fireEvent.click(
      within(alert).getByRole('button', { name: 'Dismiss sign-out error' }),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Profile menu' }))
    expect(
      await screen.findByRole('menuitem', { name: 'My roadmaps' }),
    ).toHaveAttribute('href', '/roadmaps?view=mine')
  })

  it('shows a failed fork in a shadcn alert and permits retrying', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        json: async () => ({ error: 'Unable to save roadmap.' }),
      })),
    )
    render(<ForkControls id="frontend" />)
    fireEvent.click(screen.getByRole('button', { name: 'Fork roadmap' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveAttribute('data-slot', 'alert')
    expect(alert).toHaveTextContent('Unable to save roadmap.')
    expect(screen.getByRole('button', { name: 'Fork roadmap' })).toBeEnabled()
  })
})

describe('Roadmap pages', () => {
  it('lists both roadmaps as links with descriptions and topic counts', async () => {
    render(await RoadmapsPage({}))
    expect(
      screen.getByRole('heading', { level: 1, name: 'Roadmaps' }),
    ).toBeVisible()
    const views = screen.getByRole('navigation', { name: 'Roadmap views' })
    expect(
      within(views).getByRole('link', { name: 'Explore' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      within(views).getByRole('link', { name: 'My roadmaps' }),
    ).toHaveAttribute('href', '/roadmaps?view=mine')
    for (const roadmap of roadmaps) {
      const link = screen.getByRole('link', { name: roadmap.title })
      const card = link.closest<HTMLElement>('[data-slot="card"]')!
      expect(link).toHaveAttribute('href', `/roadmaps/${roadmap.id}`)
      expect(within(card).getByText(roadmap.description)).toBeVisible()
      expect(
        within(card).getByText(`${roadmap.nodes.length} topics`),
      ).toBeVisible()
    }
  })

  it.each(['/roadmaps/intermediate', null])(
    'credits the immediate source on forked cards (%s)',
    async (href) => {
      const results = await searchRoadmaps()
      vi.mocked(searchRoadmaps).mockResolvedValueOnce(
        results.map((roadmap) => ({
          ...roadmap,
          sourceId: 'intermediate',
          source: { author: { name: 'Contributor' }, href },
          author: { id: 'learner', name: 'Learner' },
          originalAuthor: { id: 'dev-roadmap', name: 'Dev Roadmap' },
        })),
      )
      render(await RoadmapsPage({}))
      for (const roadmap of roadmaps) {
        const card = screen
          .getByRole('link', { name: roadmap.title })
          .closest<HTMLElement>('[data-slot="card"]')!
        expect(card).toHaveTextContent('By Learner · Forked from Contributor')
        const sourceLink = within(card).queryByRole('link', {
          name: 'Forked from Contributor',
        })
        if (href) {
          expect(sourceLink).toHaveAttribute('href', href)
        } else {
          expect(sourceLink).not.toBeInTheDocument()
          expect(
            within(card).getByText('Forked from Contributor'),
          ).toBeVisible()
        }
        expect(card.querySelector('a a')).toBeNull()
        expect(
          within(card).queryByText(/Original author:/),
        ).not.toBeInTheDocument()
        expect(within(card).queryByText(/Dev Roadmap/)).not.toBeInTheDocument()
      }
    },
  )

  it.each(['/roadmaps/intermediate', null])(
    'uses the same source attribution on detail pages (%s)',
    async (href) => {
      const original = await getRoadmap('frontend')
      vi.mocked(getRoadmap).mockResolvedValueOnce({
        ...original,
        sourceId: 'intermediate',
        source: { author: { name: 'Contributor' }, href },
      })
      render(await RoadmapPage({ params: Promise.resolve({ id: 'frontend' }) }))
      expect(screen.getByText('Forked from Contributor')).toBeVisible()
      const descriptionRow = screen.getByText(
        frontendRoadmap.description,
      ).parentElement!
      expect(
        within(descriptionRow).getByText('Forked from Contributor'),
      ).toBeVisible()
      const sourceLink = screen.queryByRole('link', {
        name: 'Forked from Contributor',
      })
      if (href) {
        expect(sourceLink).toHaveAttribute('href', href)
      } else {
        expect(sourceLink).not.toBeInTheDocument()
      }
      expect(screen.queryByText(/Original author:/)).not.toBeInTheDocument()
    },
  )

  it('renders unavailable source attribution without a link', () => {
    render(<ForkAttribution source={null} />)
    expect(screen.getByText('Forked from Unknown author')).toBeVisible()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it.each(roadmaps)('renders the $title route', async (roadmap) => {
    const page = await RoadmapPage({
      params: Promise.resolve({ id: roadmap.id }),
    })
    const component = Children.toArray(page.props.children).find(
      (child) => isValidElement(child) && child.type === Roadmap,
    )
    if (!isValidElement<ComponentProps<typeof Roadmap>>(component)) {
      throw new Error('Expected the roadmap client component.')
    }
    expect(component.props.descriptionMetadata).toHaveProperty(
      'key',
      'description-metadata',
    )
    render(page)
    const title = screen.getByRole('heading', { level: 1, name: roadmap.title })
    expect(title).toBeVisible()
    for (const tag of roadmap.tags) {
      expect(
        within(title.parentElement!).getByText(tag, { exact: true }),
      ).toBeVisible()
    }
    const descriptionRow = screen.getByText(roadmap.description).parentElement!
    expect(within(descriptionRow).getByText('By Dev Roadmap')).toBeVisible()
    expect(
      screen.queryByText('public', { exact: true }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Roadmaps' }),
    ).not.toBeInTheDocument()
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

function FrontendRoadmap({
  initialProgress,
  canLearn = false,
}: { initialProgress?: LearningProgress; canLearn?: boolean } = {}) {
  return (
    <main>
      <Roadmap
        roadmap={frontendRoadmap}
        initialProgress={initialProgress}
        canLearn={canLearn}
      />
    </main>
  )
}

describe('Roadmap', () => {
  it('keeps public previews read-only and links to sign-in', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    render(<FrontendRoadmap />)
    expect(
      screen.getByRole('link', { name: 'Sign in to learn' }),
    ).toHaveAttribute('href', '/sign-in?next=%2Froadmaps%2Ffrontend')
    expect(
      screen.queryByRole('button', { name: 'Start learning' }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    const sheet = await screen.findByRole('dialog', { name: 'HTML' })
    expect(
      within(sheet).queryByRole('button', { name: 'Mark completed' }),
    ).not.toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('restores database progress and confirms undoing completion', async () => {
    const initialProgress: LearningProgress = {
      started: true,
      nodes: { html: 'completed' },
    }
    const fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ started: true, nodes: { html: 'in-progress' } }),
    }))
    vi.stubGlobal('fetch', fetch)
    render(<FrontendRoadmap initialProgress={initialProgress} canLearn />)
    expect(screen.getByText('6% completed')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'HTML' }))
    const sheet = await screen.findByRole('dialog', { name: 'HTML' })
    expect(within(sheet).getByText('Completed')).toBeVisible()
    expect(fetch).not.toHaveBeenCalled()
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Mark not completed' }),
    )
    const confirmation = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Confirm change' }),
    )
    await waitFor(() =>
      expect(within(sheet).getByText('In progress')).toBeVisible(),
    )
    expect(fetch).toHaveBeenCalledWith(
      '/api/roadmaps/frontend',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          action: 'node',
          nodeId: 'html',
          status: 'in-progress',
        }),
      }),
    )
  })

  it('shows save errors without pretending unsaved progress was persisted', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        json: async () => ({ error: 'Unable to save progress.' }),
      })),
    )
    render(<FrontendRoadmap canLearn />)
    fireEvent.click(screen.getByRole('button', { name: 'Start learning' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveAttribute('data-slot', 'alert')
    expect(alert).toHaveTextContent('Unable to save progress.')
    expect(screen.queryByText('0% completed')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start learning' })).toBeEnabled()
  })

  it('keeps topic sheets closed until starting learning is persisted', async () => {
    let finishStart!: (response: {
      ok: boolean
      json: () => Promise<LearningProgress>
    }) => void
    const startResponse = new Promise<{
      ok: boolean
      json: () => Promise<LearningProgress>
    }>((resolve) => {
      finishStart = resolve
    })
    const fetch = vi
      .fn()
      .mockImplementationOnce(() => startResponse)
      .mockResolvedValue({
        ok: true,
        json: async () => ({ started: true, nodes: { html: 'in-progress' } }),
      })
    vi.stubGlobal('fetch', fetch)
    render(<FrontendRoadmap canLearn />)
    fireEvent.click(screen.getByRole('button', { name: 'Start learning' }))
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce())
    const topic = screen.getByRole('button', { name: 'HTML' })
    expect(topic).toBeDisabled()
    fireEvent.click(topic)
    expect(
      screen.queryByRole('dialog', { name: 'HTML' }),
    ).not.toBeInTheDocument()
    finishStart({ ok: true, json: async () => ({ started: true, nodes: {} }) })
    await waitFor(() => expect(topic).toBeEnabled())
    fireEvent.click(topic)
    const sheet = await screen.findByRole('dialog', { name: 'HTML' })
    await waitFor(() =>
      expect(within(sheet).getByText('In progress')).toBeVisible(),
    )
  })

  it('waits for the server to confirm starting and resets through the API', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ started: true, nodes: {} }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ started: false, nodes: {} }),
      })
    vi.stubGlobal('fetch', fetch)
    render(<FrontendRoadmap canLearn />)
    fireEvent.click(screen.getByRole('button', { name: 'Start learning' }))
    await waitFor(() => expect(screen.getByText('0% completed')).toBeVisible())
    const reset = await screen.findByRole('button', { name: 'Reset progress' })
    await waitFor(() => expect(reset).toBeEnabled())
    fireEvent.click(reset)
    const confirmation = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(confirmation).getByRole('button', { name: 'Reset roadmap' }),
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Start learning' }),
      ).toBeVisible(),
    )
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/roadmaps/frontend',
      expect.objectContaining({ body: JSON.stringify({ action: 'reset' }) }),
    )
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
