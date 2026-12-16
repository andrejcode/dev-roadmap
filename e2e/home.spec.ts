import { expect, test } from '@playwright/test'

import { signInAndFork } from './auth'
import { roadmaps } from '@/lib/roadmap/fixtures'
import { frontendRoadmap } from '@/lib/roadmap/fixtures/frontend'

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]) {
  test(`maximizes the roadmap below the header at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(viewport)
    await signInAndFork(page, 'frontend')
    await page.getByRole('button', { name: 'Start learning' }).click()
    await expect(
      page.getByRole('button', { name: 'Reset progress' }),
    ).toBeEnabled()
    const canvas = page.getByRole('region', { name: 'Roadmap canvas' })
    const panel = page.locator('[data-roadmap-maximized]')
    const initialBounds = (await canvas.boundingBox())!
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
    await canvas.evaluate((element) => {
      element.scrollLeft = 200
      element.scrollTop = 400
    })
    const initialScroll = await canvas.evaluate((element) => ({
      left: element.scrollLeft,
      top: element.scrollTop,
    }))
    await page.getByRole('button', { name: 'Maximize roadmap' }).click()
    const minimize = page.getByRole('button', { name: 'Minimize roadmap' })
    await expect(minimize).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('h1')).toBeHidden()
    await expect(page.locator('main a[href="/roadmaps"]')).toBeHidden()
    await expect(
      page.getByRole('button', { name: 'Reset progress' }),
    ).toHaveCount(0)
    await expect(
      page.getByRole('banner').getByRole('link', { name: 'DevRoadmap' }),
    ).toBeVisible()
    const expandedBounds = (await panel.boundingBox())!
    const headerBounds = (await page.getByRole('banner').boundingBox())!
    expect(expandedBounds.y).toBeCloseTo(
      headerBounds.y + headerBounds.height,
      1,
    )
    expect(expandedBounds.height).toBeCloseTo(
      viewport.height - headerBounds.height,
      1,
    )
    expect(expandedBounds.width).toBe(viewport.width)
    expect((await canvas.boundingBox())!.height).toBeGreaterThan(
      initialBounds.height,
    )
    await expect(page.getByLabel('Zoom level')).toHaveText('125%')
    expect(
      await canvas.evaluate((element) => ({
        left: element.scrollLeft,
        top: element.scrollTop,
      })),
    ).toEqual(initialScroll)

    await minimize.click()
    await expect(page.locator('h1')).toBeVisible()
    expect((await canvas.boundingBox())!.height).toBeCloseTo(
      initialBounds.height,
      1,
    )
    expect(
      await canvas.evaluate((element) => ({
        left: element.scrollLeft,
        top: element.scrollTop,
      })),
    ).toEqual(initialScroll)
    await page.getByRole('button', { name: 'Maximize roadmap' }).click()
    await page.screenshot({
      path: testInfo.outputPath('maximized.png'),
      animations: 'disabled',
    })

    await page.getByRole('button', { name: 'Profile menu' }).click()
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(minimize).toBeVisible()

    await page.getByRole('button', { name: 'HTML', exact: true }).click()
    const sheet = page.getByRole('dialog', { name: 'HTML', exact: true })
    await sheet.getByRole('button', { name: 'Mark completed' }).click()
    await expect(sheet.getByText('Completed', { exact: true })).toBeVisible()
    await page.screenshot({
      path: testInfo.outputPath('maximized-sheet.png'),
      animations: 'disabled',
    })
    await sheet.getByRole('button', { name: 'Reset topic' }).click()
    const confirmation = page.getByRole('alertdialog', {
      name: 'Change topic progress?',
    })
    await expect(confirmation).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(confirmation).toBeHidden()
    await expect(sheet).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(minimize).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(
      page.getByRole('button', { name: 'Maximize roadmap' }),
    ).toBeFocused()
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.getByText('6% completed', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Zoom level')).toHaveText('125%')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport.width)
    await page.screenshot({
      path: testInfo.outputPath('restored.png'),
      animations: 'disabled',
    })
  })
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 320, height: 568 },
]) {
  for (const roadmap of roadmaps) {
    test(`tracks ${roadmap.id} learning at ${viewport.width}px`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize(viewport)
      const forkId = await signInAndFork(page, roadmap.id)
      await expect(page.getByText('0% completed', { exact: true })).toHaveCount(
        0,
      )
      const entry = roadmap.nodes.find(
        (node) => node.id === roadmap.entryNodeId,
      )!
      const trigger = page.getByRole('button', {
        name: entry.title,
        exact: true,
      })
      const sheet = page.getByRole('dialog', { name: entry.title, exact: true })
      await trigger.click()
      await expect(
        sheet.getByRole('button', { name: 'Mark completed' }),
      ).toHaveCount(0)
      await sheet.getByRole('button', { name: 'Close', exact: true }).click()
      await page.getByRole('button', { name: 'Start learning' }).click()
      await trigger.click()
      await expect(
        sheet.getByText('In progress', { exact: true }),
      ).toBeVisible()
      await sheet.getByRole('button', { name: 'Mark completed' }).click()
      await expect(sheet.getByText('Completed', { exact: true })).toBeVisible()
      await page.screenshot({
        path: testInfo.outputPath('learning-sheet.png'),
        animations: 'disabled',
      })
      await sheet.getByRole('button', { name: 'Close', exact: true }).click()
      await page.reload()
      await expect(
        page.getByText('6% completed', { exact: true }),
      ).toBeVisible()
      await trigger.click()
      await expect(sheet.getByText('Completed', { exact: true })).toBeVisible()
      await sheet.getByRole('button', { name: 'Mark not completed' }).click()
      let confirmation = page.getByRole('alertdialog', {
        name: 'Change topic progress?',
      })
      await confirmation.getByRole('button', { name: 'Cancel' }).click()
      await expect(sheet.getByText('Completed', { exact: true })).toBeVisible()
      await sheet.getByRole('button', { name: 'Mark not completed' }).click()
      await confirmation.getByRole('button', { name: 'Confirm change' }).click()
      await expect(
        sheet.getByText('In progress', { exact: true }),
      ).toBeVisible()
      await sheet.getByRole('button', { name: 'Skip topic' }).click()
      await expect(sheet.getByText('Skipped', { exact: true })).toBeVisible()
      await sheet.getByRole('button', { name: 'Close', exact: true }).click()
      await expect(
        page.getByText('0% completed', { exact: true }),
      ).toBeVisible()
      await trigger.click()
      await expect(sheet.getByText('Skipped', { exact: true })).toBeVisible()
      await sheet.getByRole('button', { name: 'Reset topic' }).click()
      await confirmation.getByRole('button', { name: 'Confirm change' }).click()
      await expect(
        sheet.getByText('Not started', { exact: true }),
      ).toBeVisible()
      await sheet.getByRole('button', { name: 'Close', exact: true }).click()

      const required: string[] = []
      let node = roadmap.nodes.find((topic) => topic.id === roadmap.entryNodeId)
      while (node) {
        required.push(node.id)
        const nextId: string | undefined = node.next?.required?.id
        node = roadmap.nodes.find((topic) => topic.id === nextId)
      }
      for (const nodeId of required) {
        const response = await page.request.patch(`/api/roadmaps/${forkId}`, {
          headers: { origin: process.env.BETTER_AUTH_URL! },
          data: { action: 'node', nodeId, status: 'completed' },
        })
        expect(response.ok()).toBe(true)
      }
      await page.reload()
      await expect(page.getByText('Completed', { exact: true })).toBeVisible()
      await expect(
        page.getByText(
          `${Math.round((required.length / roadmap.nodes.length) * 100)}% completed`,
          { exact: true },
        ),
      ).toBeVisible()
      await expect
        .poll(async () => {
          const track = await page
            .locator('[data-slot="progress-track"]')
            .boundingBox()
          const indicator = await page
            .locator('[data-slot="progress-indicator"]')
            .boundingBox()
          return Math.round((indicator!.width / track!.width) * 100)
        })
        .toBe(Math.round((required.length / roadmap.nodes.length) * 100))
      expect(required.length).toBeLessThan(roadmap.nodes.length)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(viewport.width)
      const labelsFit = await page
        .locator('main article button > span:first-child')
        .evaluateAll((labels) =>
          labels.every(
            (label) =>
              label.scrollWidth <= label.clientWidth &&
              label.scrollHeight <= label.clientHeight,
          ),
        )
      expect(labelsFit).toBe(true)
      const badgesStraddleCorners = await page
        .locator('main article')
        .evaluateAll((articles) =>
          articles.every((article) => {
            const nodeBounds = article.getBoundingClientRect()
            const badgeBounds = article
              .querySelector('[data-slot="badge"]')!
              .getBoundingClientRect()
            return (
              badgeBounds.top < nodeBounds.top &&
              badgeBounds.right > nodeBounds.right &&
              Math.abs(
                badgeBounds.left + badgeBounds.width / 2 - nodeBounds.right,
              ) <= 1.5 &&
              Math.abs(
                badgeBounds.top + badgeBounds.height / 2 - nodeBounds.top,
              ) <= 1.5
            )
          }),
        )
      expect(badgesStraddleCorners).toBe(true)
      await trigger.scrollIntoViewIfNeeded()
      const badgeBounds = await trigger
        .locator('[data-slot="badge"]')
        .boundingBox()
      const viewportBounds = await page
        .getByRole('region', { name: 'Roadmap canvas' })
        .boundingBox()
      expect(badgeBounds!.x + badgeBounds!.width).toBeLessThanOrEqual(
        viewportBounds!.x + viewportBounds!.width,
      )
      expect(badgeBounds!.y).toBeGreaterThanOrEqual(viewportBounds!.y)
      await page.screenshot({
        path: testInfo.outputPath('completed-roadmap.png'),
        animations: 'disabled',
      })
      await page.getByRole('button', { name: 'Reset progress' }).click()
      confirmation = page.getByRole('alertdialog', {
        name: 'Reset roadmap progress?',
      })
      await confirmation.getByRole('button', { name: 'Cancel' }).click()
      await expect(page.getByText('Completed', { exact: true })).toBeVisible()
      await page.getByRole('button', { name: 'Reset progress' }).click()
      await confirmation.getByRole('button', { name: 'Reset roadmap' }).click()
      await expect(
        page.getByRole('button', { name: 'Start learning' }),
      ).toBeVisible()
      await expect(page.getByText('0% completed', { exact: true })).toHaveCount(
        0,
      )
      await expect(
        page.locator('main article:not([data-node-status="not-started"])'),
      ).toHaveCount(0)
    })
  }
}

test('shows the product heading', async ({ page }) => {
  await page.goto('/')

  const header = page.getByRole('banner')

  await expect(header.getByText('DevRoadmap', { exact: true })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Sign in' })).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Know what to learn next.' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Browse roadmaps' }),
  ).toHaveAttribute('href', '/roadmaps')
})

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 320, height: 568 },
]) {
  test(`browses and opens both roadmaps at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport.width)
    await page.screenshot({ path: testInfo.outputPath('welcome.png') })
    await page.getByRole('link', { name: 'Browse roadmaps' }).click()
    await expect(page).toHaveURL('/roadmaps')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Roadmaps' }),
    ).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('catalog.png') })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport.width)

    for (const roadmap of roadmaps) {
      const card = page.locator(
        `a[href="/roadmaps/${roadmap.id}"][aria-labelledby]`,
      )
      await expect(card).toHaveAccessibleName(roadmap.title)
      await expect(card.locator('..')).toContainText(
        `${roadmap.nodes.length} topics`,
      )
      await card.click()
      await expect(page).toHaveURL(`/roadmaps/${roadmap.id}`)
      await page.reload()
      await expect(
        page.getByRole('heading', { level: 1, name: roadmap.title }),
      ).toBeVisible()
      await expect(page.locator('main article')).toHaveCount(
        roadmap.nodes.length,
      )
      const entry = roadmap.nodes.find(
        (node) => node.id === roadmap.entryNodeId,
      )!
      await page.getByRole('button', { name: entry.title, exact: true }).click()
      const dialog = page.getByRole('dialog', {
        name: entry.title,
        exact: true,
      })
      await expect(
        dialog.getByRole('heading', { name: 'Learning goals', exact: true }),
      ).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await page.screenshot({ path: testInfo.outputPath(`${roadmap.id}.png`) })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(viewport.width)
      await page.getByRole('link', { name: 'Roadmaps', exact: true }).click()
      await expect(page).toHaveURL('/roadmaps')
    }

    await page
      .getByRole('banner')
      .getByRole('link', { name: 'DevRoadmap' })
      .click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('region', { name: 'Features' })).toBeVisible()
  })
}

test('shows not found for an unknown roadmap', async ({ page }) => {
  await page.goto('/roadmaps/does-not-exist')
  await expect(
    page.getByRole('heading', { name: '404', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Roadmap canvas' }),
  ).toHaveCount(0)
})

test('resizes roadmap cards with the viewport while keeping labels readable', async ({
  page,
}) => {
  await page.goto('/roadmaps/frontend')

  for (const viewport of [
    { width: 1440, height: 900, nodeWidth: 256, nodeHeight: 64 },
    { width: 768, height: 1024, nodeWidth: 224, nodeHeight: 64 },
    { width: 390, height: 844, nodeWidth: 128, nodeHeight: 48 },
    { width: 320, height: 568, nodeWidth: 112, nodeHeight: 48 },
    { width: 1440, height: 900, nodeWidth: 256, nodeHeight: 64 },
  ]) {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    })
    const cards = await page.locator('main article').evaluateAll((articles) =>
      articles.map((article) => {
        const bounds = article.getBoundingClientRect()
        const trigger = article.querySelector('button')!
        const label = trigger.querySelector('span')!
        return {
          width: bounds.width,
          height: bounds.height,
          triggerHeight: trigger.getBoundingClientRect().height,
          labelFits:
            label.scrollWidth <= label.clientWidth &&
            label.scrollHeight <= label.clientHeight,
          fontSize: getComputedStyle(label).fontSize,
        }
      }),
    )

    expect(cards).toHaveLength(frontendRoadmap.nodes.length)
    for (const card of cards) {
      expect(card.width).toBe(viewport.nodeWidth)
      expect(card.height).toBe(viewport.nodeHeight)
      expect(card.triggerHeight).toBeGreaterThanOrEqual(44)
      expect(card.labelFits).toBe(true)
      expect(card.fontSize).toBe(
        viewport.width < 360 ? '13px' : viewport.width < 640 ? '14px' : '18px',
      )
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport.width)
  }
})

test('shows two columns at 100% with owner controls tucked away on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await signInAndFork(page, 'backend')
  await page.getByRole('button', { name: 'Start learning' }).click()
  await expect(
    page.getByRole('button', { name: 'Reset progress' }),
  ).toBeEnabled()
  const actions = page.getByRole('group', { name: 'Roadmap actions' })
  await expect(actions).toBeHidden()
  await expect(page.getByLabel('Zoom level')).toHaveText('100%')
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 667 })
    for (const name of [
      'Git & Tooling',
      'HTTP & Networking',
      'Node.js & TypeScript',
      'API Design',
      'Validation & Errors',
    ]) {
      await expect(
        page.getByRole('button', { name, exact: true }),
      ).toBeInViewport({ ratio: 1 })
    }
  }
  const details = page.getByRole('button', { name: 'Roadmap details' })
  await details.click()
  await expect(actions).toBeVisible()
  await expect(page.getByText(/topics completed/)).toBeVisible()
  await details.click()
  await expect(page.getByText(/topics completed/)).toBeHidden()
})

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]) {
  test(`zooms around the current view and keeps details unscaled at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(viewport)
    await page.goto('/roadmaps/frontend')

    const controls = page.getByRole('group', { name: 'Roadmap zoom controls' })
    const zoomIn = controls.getByRole('button', {
      name: 'Zoom in',
      exact: true,
    })
    const zoomOut = controls.getByRole('button', {
      name: 'Zoom out',
      exact: true,
    })
    const reset = controls.getByRole('button', { name: 'Reset zoom' })
    const level = controls.getByLabel('Zoom level')
    await expect(level).toHaveCSS('user-select', 'none')
    const scroller = page.getByRole('region', { name: 'Roadmap canvas' })
    const card = page.locator('main article').first()
    const initialCard = (await card.boundingBox())!
    const initialControls = (await controls.boundingBox())!

    await scroller.evaluate((element) => {
      element.scrollLeft = (element.scrollWidth - element.clientWidth) * 0.45
      element.scrollTop = (element.scrollHeight - element.clientHeight) * 0.45
    })
    const center = async () =>
      scroller.evaluate((element) => {
        const viewportBounds = element.getBoundingClientRect()
        const canvasBounds = element
          .querySelector('.roadmap-canvas')!
          .getBoundingClientRect()
        return {
          x:
            (viewportBounds.left +
              element.clientWidth / 2 -
              canvasBounds.left) /
            canvasBounds.width,
          y:
            (viewportBounds.top + element.clientHeight / 2 - canvasBounds.top) /
            canvasBounds.height,
        }
      })
    const before = await center()

    await zoomIn.click()
    await expect(level).toHaveText('125%')
    const zoomedCard = (await card.boundingBox())!
    expect(zoomedCard.width).toBeCloseTo(initialCard.width * 1.25, 1)
    expect(zoomedCard.height).toBeCloseTo(initialCard.height * 1.25, 1)
    const after = await center()
    expect(after.x).toBeCloseTo(before.x, 2)
    expect(after.y).toBeCloseTo(before.y, 2)
    const zoomedControls = (await controls.boundingBox())!
    expect(zoomedControls.height).toBe(initialControls.height)
    expect(zoomedControls.width).toBe(initialControls.width)

    await page.getByRole('button', { name: 'HTML', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'HTML', exact: true })
    await expect(dialog).toBeVisible()
    await expect
      .poll(async () => {
        const bounds = await dialog.boundingBox()
        return bounds && Math.round(bounds.width)
      })
      .toBe(viewport.width >= 1024 ? 448 : viewport.width)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await reset.click()
    await expect(level).toHaveText('100%')
    await expect(reset).toBeDisabled()
    await zoomOut.focus()
    await page.keyboard.press('Enter')
    await expect(level).toHaveText('75%')
    await zoomOut.click()
    await expect(level).toHaveText('50%')
    await expect(zoomOut).toBeDisabled()
    expect((await card.boundingBox())!.width).toBeCloseTo(
      initialCard.width / 2,
      1,
    )

    for (let step = 0; step < 6; step += 1) {
      await zoomIn.click()
    }
    await expect(level).toHaveText('200%')
    await expect(zoomIn).toBeDisabled()
    expect((await card.boundingBox())!.width).toBeCloseTo(
      initialCard.width * 2,
      1,
    )
    await expect(controls).toBeInViewport()
    await page.screenshot({ path: testInfo.outputPath('roadmap-zoomed.png') })
    await reset.click()
    await expect(level).toHaveText('100%')
    expect((await card.boundingBox())!.width).toBe(initialCard.width)
  })

  test(`keeps roadmap nodes and edges clear at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(viewport)
    await page.goto('/roadmaps/frontend')
    await expect(
      page.getByRole('button', { name: 'HTML', exact: true }),
    ).toBeVisible()

    let zoom = 100
    for (const level of [100, 125, 200, 50, 100]) {
      while (zoom !== level) {
        await page
          .getByRole('button', {
            name: zoom < level ? 'Zoom in' : 'Zoom out',
            exact: true,
          })
          .click()
        zoom += zoom < level ? 25 : -25
      }

      const { nodes, edges } = await page.getByRole('main').evaluate((main) => {
        const bounds = (selector: string) =>
          Array.from(main.querySelectorAll(selector), (element) => {
            const rectangle = element.getBoundingClientRect()
            return {
              left: rectangle.left,
              right: rectangle.right,
              top: rectangle.top,
              bottom: rectangle.bottom,
            }
          })
        return {
          nodes: bounds('article'),
          edges: bounds('.roadmap-canvas svg line'),
        }
      })

      expect(nodes).toHaveLength(frontendRoadmap.nodes.length)
      expect(edges).toHaveLength(nodes.length - 1)
      for (const [index, first] of nodes.entries()) {
        for (const second of nodes.slice(index + 1)) {
          expect(
            first.left < second.right &&
              first.right > second.left &&
              first.top < second.bottom &&
              first.bottom > second.top,
            `Nodes ${index} and ${nodes.indexOf(second)} overlap`,
          ).toBe(false)
        }
      }

      for (const [index, edge] of edges.entries()) {
        expect(edge.left === edge.right || edge.top === edge.bottom).toBe(true)
        const horizontal = edge.top === edge.bottom
        expect(
          nodes.filter((other) =>
            horizontal
              ? edge.left === other.right &&
                edge.top === (other.top + other.bottom) / 2
              : edge.top === other.bottom &&
                edge.left === (other.left + other.right) / 2,
          ),
          `Edge ${index} does not start at a card side center`,
        ).toHaveLength(1)
        expect(
          nodes.filter((other) =>
            horizontal
              ? edge.right === other.left &&
                edge.top === (other.top + other.bottom) / 2
              : edge.bottom === other.top &&
                edge.left === (other.left + other.right) / 2,
          ),
          `Edge ${index} does not end at a card side center`,
        ).toHaveLength(1)
        for (const other of nodes) {
          expect(
            edge.left < other.right &&
              edge.right > other.left &&
              edge.top < other.bottom &&
              edge.bottom > other.top,
            `Edge ${index} passes through node ${nodes.indexOf(other)}`,
          ).toBe(false)
        }
        for (const other of edges.slice(index + 1)) {
          expect(
            edge.left <= other.right &&
              edge.right >= other.left &&
              edge.top <= other.bottom &&
              edge.bottom >= other.top,
            `Edges ${index} and ${edges.indexOf(other)} intersect`,
          ).toBe(false)
        }
      }

      if (level === 125) {
        await page.screenshot({ path: testInfo.outputPath('roadmap-125.png') })
      }
    }
    await page.screenshot({ path: testInfo.outputPath('roadmap.png') })
  })

  test(`opens details for every roadmap node at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await page.goto('/roadmaps/frontend')

    for (const node of frontendRoadmap.nodes) {
      const trigger = page.getByRole('button', {
        name: node.title,
        exact: true,
      })
      await expect(trigger).toHaveCSS('user-select', 'none')
      await trigger.click()
      const dialog = page.getByRole('dialog', { name: node.title, exact: true })
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveAccessibleDescription(node.description)
      await expect(dialog.locator('.topic-content p').first()).not.toHaveCSS(
        'user-select',
        'none',
      )
      await expect(
        dialog.getByRole('heading', { name: 'Learning goals', exact: true }),
      ).toBeVisible()
      await expect(
        dialog.getByRole('heading', { name: 'Try it', exact: true }),
      ).toBeVisible()
      await expect(
        dialog.getByRole('heading', { name: 'Read next', exact: true }),
      ).toBeVisible()
      await expect(dialog.locator('[contenteditable="true"]')).toHaveCount(0)
      expect(
        await dialog.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      ).toBe(true)
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(trigger).toBeFocused()
    }
  })

  test(`confirms learning resources before navigation at ${viewport.width}px`, async ({
    page,
    context,
  }, testInfo) => {
    await page.setViewportSize(viewport)
    await context.route('https://developer.mozilla.org/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><title>Learning resource fixture</title>',
      }),
    )
    await page.goto('/roadmaps/frontend')
    await page.getByRole('button', { name: 'HTML', exact: true }).click()
    const sheet = page.getByRole('dialog', { name: 'HTML', exact: true })
    const resource = sheet.getByRole('button', {
      name: 'MDN: Structuring content with HTML',
    })
    await expect(sheet.getByRole('table')).toBeVisible()
    await expect(sheet.locator('pre code')).toContainText(
      '<h1>My first page</h1>',
    )
    await expect(sheet.locator('.topic-content h1')).toHaveCount(0)
    await expect(sheet.locator('.topic-content a[href]')).toHaveCount(0)
    await resource.scrollIntoViewIfNeeded()
    await page.screenshot({ path: testInfo.outputPath('topic-reading.png') })

    await resource.click({ modifiers: ['ControlOrMeta'] })
    const confirmation = page.getByRole('alertdialog', {
      name: 'Open external resource?',
    })
    await expect(confirmation).toBeVisible()
    await expect(
      confirmation.getByText(
        'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content',
        { exact: true },
      ),
    ).toBeVisible()
    expect(context.pages()).toHaveLength(1)
    expect(
      await confirmation.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true)
    await expect(confirmation).toHaveCSS('opacity', '1')
    await page.screenshot({
      path: testInfo.outputPath('resource-confirmation.png'),
      animations: 'disabled',
    })
    await confirmation
      .getByRole('button', { name: 'Cancel', exact: true })
      .click()
    await expect(confirmation).toBeHidden()
    await expect(sheet).toBeVisible()
    await expect(resource).toBeFocused()
    expect(context.pages()).toHaveLength(1)

    await resource.click({ button: 'middle' })
    expect(context.pages()).toHaveLength(1)
    await expect(confirmation).toBeHidden()

    await resource.press('Enter')
    await expect(confirmation).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(confirmation).toBeHidden()
    await expect(sheet).toBeVisible()

    await resource.click()
    const opened = context.waitForEvent('page')
    await confirmation
      .getByRole('button', { name: 'Continue', exact: true })
      .click()
    const destination = await opened
    await destination.waitForLoadState()
    expect(destination.url()).toBe(
      'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content',
    )
    expect(
      await destination.evaluate(
        () => window.opener === null && document.referrer === '',
      ),
    ).toBe(true)
    await destination.close()
    await expect(confirmation).toBeHidden()
    await expect(sheet).toBeVisible()
  })

  test(`shows and dismisses node details at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(viewport)
    await page.goto('/roadmaps/frontend')

    const trigger = page.getByRole('button', { name: 'HTML', exact: true })
    const dialog = page.getByRole('dialog', { name: 'HTML', exact: true })

    await trigger.click()
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAccessibleDescription(
      'Learn the basics of HTML, the standard markup language for creating web pages.',
    )
    await expect(dialog.getByRole('heading', { name: 'HTML' })).toBeVisible()

    await expect
      .poll(async () => {
        const bounds = await dialog.boundingBox()
        return (
          bounds && {
            x: Math.round(bounds.x),
            y: Math.round(bounds.y),
            width: Math.round(bounds.width),
            height: Math.round(bounds.height),
          }
        )
      })
      .toEqual({
        x: viewport.width >= 1024 ? viewport.width - 448 : 0,
        y: 0,
        width: viewport.width >= 1024 ? 448 : viewport.width,
        height: viewport.height,
      })

    const overlay = page.locator('[data-slot="sheet-overlay"]')
    await expect(overlay).toBeVisible()
    await expect(overlay).toHaveCSS('position', 'fixed')
    await page.screenshot({ path: testInfo.outputPath('node-details.png') })

    await dialog.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    await trigger.press('Enter')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    if (viewport.width >= 1024) {
      await trigger.click()
      await expect(dialog).toBeVisible()
      await overlay.click({ position: { x: 16, y: 200 } })
      await expect(dialog).toBeHidden()
      await expect(trigger).toBeFocused()
    }
  })
}
