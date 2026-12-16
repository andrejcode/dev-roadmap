import { expect, test, type Page } from '@playwright/test'

import { createLearner, signInAndFork } from './auth'

for (const width of [1440, 320]) {
  async function showOwnerActions(page: Page) {
    if (width < 640) {
      await page.getByRole('button', { name: 'Roadmap details' }).click()
    }
  }

  test(`deletes only owned roadmaps and preserves forks at ${width}px`, async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width, height: 1000 })
    const id = await signInAndFork(page, 'frontend')
    const headers = { origin: process.env.BETTER_AUTH_URL! }
    expect(
      (
        await page.request.patch(`/api/roadmaps/${id}`, {
          headers,
          data: { action: 'visibility', visibility: 'public' },
        })
      ).ok(),
    ).toBe(true)
    const otherContext = await browser.newContext({
      baseURL: process.env.BETTER_AUTH_URL!,
    })
    try {
      const other = await otherContext.newPage()
      const descendantId = await signInAndFork(other, id)
      expect(
        (
          await other.request.patch(`/api/roadmaps/${descendantId}`, {
            headers,
            data: { action: 'start' },
          })
        ).ok(),
      ).toBe(true)
      await other.goto(`/roadmaps/${id}`)
      await expect(
        other.getByRole('button', { name: 'Delete roadmap', exact: true }),
      ).toHaveCount(0)
      expect(
        (
          await other.request.delete(`/api/roadmaps/${id}`, { headers })
        ).status(),
      ).toBe(404)
      await page.reload()
      await showOwnerActions(page)
      await page.getByRole('button', { name: 'Delete roadmap' }).click()
      let confirmation = page.getByRole('alertdialog')
      await expect(confirmation).toContainText(
        'Existing forks will not be affected.',
      )
      await confirmation.getByRole('button', { name: 'Cancel' }).click()
      await expect(confirmation).toHaveCount(0)
      await expect(
        page.getByRole('heading', { name: 'Frontend Development' }),
      ).toBeVisible()
      await page.getByRole('button', { name: 'Delete roadmap' }).click()
      confirmation = page.getByRole('alertdialog')
      await confirmation
        .getByRole('button', { name: 'Delete roadmap', exact: true })
        .click()
      await expect(page).toHaveURL('/roadmaps?view=mine')
      await expect(page.locator(`a[href="/roadmaps/${id}"]`)).toHaveCount(0)
      for (const path of [`/roadmaps/${id}`, `/roadmaps/${id}/edit`]) {
        await page.goto(path)
        await expect(
          page.getByRole('heading', { name: 'Roadmap not found' }),
        ).toBeVisible()
      }
      await other.goto(`/roadmaps/${descendantId}`)
      await expect(other.getByText('Forked from Test Learner')).toBeVisible()
      await expect(
        other.getByRole('link', { name: 'Forked from Test Learner' }),
      ).toHaveCount(0)
      await expect(
        other.getByRole('button', { name: 'HTML', exact: true }),
      ).toBeVisible()
      expect(
        await (await other.request.get(`/api/roadmaps/${descendantId}`)).json(),
      ).toMatchObject({ started: true })
      await other.goto('/roadmaps?view=mine')
      await expect(other.getByText('Forked from Test Learner')).toBeVisible()
      await expect(
        other.getByRole('link', { name: 'Forked from Test Learner' }),
      ).toHaveCount(0)
    } finally {
      await otherContext.close()
    }
  })

  test(`creates and edits a roadmap at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 })
    const credentials = await createLearner(page)
    const login = await page.request.post('/api/auth/sign-in/email', {
      data: credentials,
      headers: { origin: process.env.BETTER_AUTH_URL! },
    })
    expect(login.ok()).toBe(true)
    await page.goto('/roadmaps?view=mine')
    await page.getByRole('link', { name: 'Create roadmap' }).click()
    const details = page.getByRole('dialog', { name: 'New roadmap' })
    await details.getByRole('button', { name: 'Create roadmap' }).click()
    await expect(details.getByText('Enter a title.')).toBeVisible()
    await details.getByLabel('Roadmap name').fill('x'.repeat(101))
    await expect(details.getByText('100 / 100 characters')).toBeVisible()
    await details.getByLabel('Roadmap name').fill('Browser-created roadmap')
    await details
      .getByLabel('Description')
      .fill('A roadmap authored in the editor.')
    await details.getByRole('button', { name: 'Public', exact: true }).click()
    await page.getByRole('button', { name: 'Make public' }).click()
    await details.getByLabel('Tags').click()
    await page.getByRole('option', { name: 'typescript', exact: true }).click()
    await details.getByRole('button', { name: 'Create roadmap' }).click()
    let topic = page.getByRole('dialog', { name: 'Add topic', exact: true })
    await topic.getByRole('button', { name: 'Add topic', exact: true }).click()
    await expect(topic.getByText('Enter a title.')).toBeVisible()
    await topic.getByLabel('Title', { exact: true }).fill('Starting topic')
    await expect(topic.getByText('Enter a title.')).toHaveCount(0)
    await topic
      .getByLabel('Description', { exact: true })
      .fill('The first lesson.')
    const content = topic.getByRole('textbox', { name: 'Topic content' })
    await content.fill('Read this first.')
    await content.press('Meta+a')
    await topic.getByRole('button', { name: 'Bold', exact: true }).click()
    await expect(topic.getByText('16 / 30000 characters')).toBeVisible()
    await page.screenshot({
      path: testInfo.outputPath('topic-sheet.png'),
      animations: 'disabled',
    })
    await topic.getByRole('button', { name: 'Add topic', exact: true }).click()
    const entry = page.locator('[data-editor-node]').first()
    await entry.hover()
    await expect(entry.getByRole('button', { name: /^Add topic/ })).toHaveCount(
      4,
    )
    await entry
      .getByRole('button', { name: 'Add topic down of Starting topic' })
      .click()
    topic = page.getByRole('dialog', { name: 'Add topic', exact: true })
    await topic.getByLabel('Title', { exact: true }).fill('Required next topic')
    await expect(
      topic.getByRole('button', { name: 'Required', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await topic.getByRole('button', { name: 'Add topic', exact: true }).click()
    await entry.hover()
    await page.screenshot({
      path: testInfo.outputPath('two-topics.png'),
      animations: 'disabled',
    })
    await page
      .getByRole('button', { name: 'Add topic right of Starting topic' })
      .click()
    topic = page.getByRole('dialog', { name: 'Add topic', exact: true })
    await expect(
      topic.getByRole('button', { name: 'Required', exact: true }),
    ).toBeDisabled()
    await topic.getByLabel('Title', { exact: true }).fill('Optional branch')
    await topic.getByRole('button', { name: 'Add topic', exact: true }).click()
    await page
      .getByRole('button', { name: 'Add topic down of Optional branch' })
      .click()
    topic = page.getByRole('dialog', { name: 'Add topic', exact: true })
    await topic.getByLabel('Title', { exact: true }).fill('Branch descendant')
    await topic.getByRole('button', { name: 'Add topic', exact: true }).click()
    await expect(page.locator('[data-editor-node]')).toHaveCount(4)
    await page.screenshot({
      path: testInfo.outputPath('editor-canvas.png'),
      animations: 'disabled',
    })
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
    await page.getByRole('button', { name: 'Save roadmap' }).click()
    await expect(page).toHaveURL(/\/roadmaps\/[a-f\d-]+$/)
    const id = page.url().split('/').at(-1)!
    await expect(
      page.getByRole('heading', { name: 'Browser-created roadmap' }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Start learning', exact: true }),
    ).toBeVisible()
    await page
      .getByRole('button', { name: 'Starting topic', exact: true })
      .click()
    const reader = page.getByRole('dialog', {
      name: 'Starting topic',
      exact: true,
    })
    await expect(reader.locator('strong')).toHaveText('Read this first.')
    await reader.getByRole('button', { name: 'Close', exact: true }).click()
    await showOwnerActions(page)
    await page.getByRole('link', { name: 'Edit roadmap', exact: true }).click()
    await page
      .getByRole('button', { name: 'Edit topic: Optional branch', exact: true })
      .click()
    const edit = page.getByRole('dialog', { name: 'Edit topic', exact: true })
    await expect(
      edit.getByRole('button', { name: 'Required', exact: true }),
    ).toBeDisabled()
    await edit
      .getByRole('button', { name: 'Delete branch', exact: true })
      .click()
    const confirmation = page.getByRole('alertdialog')
    await confirmation
      .getByRole('button', { name: 'Delete branch', exact: true })
      .click()
    await expect(page.locator('[data-editor-node]')).toHaveCount(2)
    await page.getByRole('button', { name: 'Save roadmap' }).click()
    await expect(page).toHaveURL(`/roadmaps/${id}`)
    await page.reload()
    await expect(
      page.getByRole('button', { name: 'Optional branch', exact: true }),
    ).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: 'Required next topic', exact: true }),
    ).toBeVisible()
  })

  test(`confirms edits and preserves progress on cancel at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 })
    const id = await signInAndFork(page, 'frontend')
    const headers = { origin: process.env.BETTER_AUTH_URL! }
    await page.request.patch(`/api/roadmaps/${id}`, {
      headers,
      data: { action: 'start' },
    })
    await page.request.patch(`/api/roadmaps/${id}`, {
      headers,
      data: { action: 'node', nodeId: 'html', status: 'completed' },
    })
    await page.reload()
    await showOwnerActions(page)
    await page.getByRole('link', { name: 'Edit roadmap', exact: true }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Cancel', exact: true })
      .click()
    await expect(page).toHaveURL(`/roadmaps/${id}`)
    expect(
      await (await page.request.get(`/api/roadmaps/${id}`)).json(),
    ).toMatchObject({ started: true, nodes: { html: 'completed' } })
    await showOwnerActions(page)
    await page.getByRole('link', { name: 'Edit roadmap', exact: true }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Continue editing' })
      .click()
    await expect(
      page.getByRole('button', { name: 'Save roadmap' }),
    ).toBeDisabled()
    await page
      .getByRole('button', { name: 'Edit topic: HTML', exact: true })
      .click()
    const sheet = page.getByRole('dialog', { name: 'Edit topic', exact: true })
    await sheet.getByLabel('Title', { exact: true }).fill('HTML updated')
    await sheet.getByRole('button', { name: 'Apply topic' }).click()
    await page.getByRole('button', { name: 'Cancel', exact: true }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Discard changes' })
      .click()
    await expect(page).toHaveURL(`/roadmaps/${id}`)
    expect(
      await (await page.request.get(`/api/roadmaps/${id}`)).json(),
    ).toMatchObject({ started: true, nodes: { html: 'completed' } })
    await showOwnerActions(page)
    await page.getByRole('link', { name: 'Edit roadmap', exact: true }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Continue editing' })
      .click()
    await page
      .getByRole('button', { name: 'Edit topic: HTML', exact: true })
      .click()
    await page
      .getByRole('dialog', { name: 'Edit topic', exact: true })
      .getByLabel('Title', { exact: true })
      .fill('HTML updated')
    await page
      .getByRole('dialog', { name: 'Edit topic', exact: true })
      .getByRole('button', { name: 'Apply topic' })
      .click()
    await page.getByRole('button', { name: 'Save roadmap' }).click()
    await expect(page).toHaveURL(`/roadmaps/${id}`)
    expect(
      await (await page.request.get(`/api/roadmaps/${id}`)).json(),
    ).toEqual({ started: false, nodes: {} })
    await expect(
      page.getByRole('button', { name: 'HTML updated', exact: true }),
    ).toBeVisible()
  })
}
