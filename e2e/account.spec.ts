import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

import { createLearner } from './auth'

async function selectProfileItem(page: Page, name: 'My roadmaps' | 'Sign out') {
  await page
    .getByRole('banner')
    .getByRole('button', { name: 'Profile menu' })
    .click()
  await page.getByRole('menuitem', { name, exact: true }).click()
}

async function changeVisibility(
  page: Page,
  visibility: 'Public' | 'Private',
  started = false,
) {
  const url = page.url()
  await expect(
    page.getByRole('combobox', { name: 'Visibility', exact: true }),
  ).toHaveCount(0)
  const actions = page.getByRole('group', { name: 'Roadmap actions' })
  if (page.viewportSize()!.width < 640) {
    await page
      .getByRole('button', { name: 'Roadmap details', expanded: false })
      .click()
  }
  const readBounds = (await actions.boundingBox())!
  await actions.getByRole('link', { name: 'Edit roadmap' }).click()
  if (started) {
    await page.getByRole('button', { name: 'Continue editing' }).click()
  }
  const details = actions.getByRole('button', { name: 'Details' })
  await expect(details).toBeVisible()
  const editBounds = (await actions.boundingBox())!
  expect(editBounds.x + editBounds.width).toBeCloseTo(
    readBounds.x + readBounds.width,
  )
  expect(editBounds.height).toEqual(readBounds.height)
  await details.click()
  const option = page.getByRole('button', { name: visibility, exact: true })
  await option.click()
  const dialog = page.getByRole('alertdialog', {
    name: `Make roadmap ${visibility.toLowerCase()}?`,
  })
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(option).toHaveAttribute('aria-pressed', 'false')
  await option.click()
  await dialog
    .getByRole('button', { name: `Make ${visibility.toLowerCase()}` })
    .click()
  await expect(option).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Apply details' }).click()
  await actions.getByRole('button', { name: 'Save roadmap' }).click()
  await expect(page).toHaveURL(url)
  if (started) {
    await expect(
      page.getByRole('button', { name: 'Reset progress' }),
    ).toBeVisible()
  }
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 320, height: 568 },
]) {
  test(`searches, signs in, forks, and changes visibility at ${viewport.width}px`, async ({
    page,
    browser,
  }, testInfo) => {
    await page.setViewportSize(viewport)
    const expectCompactHeader = async (target: typeof page) => {
      const titleRow = target
        .getByRole('heading', {
          level: 1,
          name: 'Frontend Development',
          exact: true,
        })
        .locator('..')
      const tags = titleRow.locator('[data-slot="badge"]')
      const toggle = target.getByRole('button', { name: 'Roadmap details' })
      if (viewport.width < 640) {
        await expect(tags.getByText('frontend', { exact: true })).toBeHidden()
        await toggle.click()
      }
      await expect(tags.getByText('frontend', { exact: true })).toBeVisible()
      await expect(
        target.locator('[data-roadmap-chrome] p').first(),
      ).toBeVisible()
      const titleBounds = (await titleRow.boundingBox())!
      const tagBounds = (await tags
        .getByText('frontend', { exact: true })
        .boundingBox())!
      expect(tagBounds.x).toBeGreaterThanOrEqual(titleBounds.x)
      expect(tagBounds.x + tagBounds.width).toBeLessThanOrEqual(
        titleBounds.x + titleBounds.width,
      )
      if (viewport.width >= 1024) {
        const headingBounds = (await titleRow
          .getByRole('heading')
          .boundingBox())!
        expect(tagBounds.y).toBeGreaterThanOrEqual(headingBounds.y)
        expect(tagBounds.y + tagBounds.height).toBeLessThanOrEqual(
          headingBounds.y + headingBounds.height,
        )
      }
      expect(
        await target.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(viewport.width)
      const actions = target.getByRole('group', { name: 'Roadmap actions' })
      const bounds = (await actions.boundingBox())!
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width)
      expect(bounds.height).toBeLessThanOrEqual(44)
      if (viewport.width < 640) {
        await toggle.click()
      }
    }
    await page.goto('/roadmaps')
    const search = page.getByLabel('Search roadmaps')
    const tag = page.getByRole('combobox', { name: 'Tag', exact: true })
    const searchBounds = (await search.boundingBox())!
    const tagBounds = (await tag.boundingBox())!
    const searchButtonBounds = (await page
      .getByRole('button', { name: 'Search', exact: true })
      .boundingBox())!
    expect(searchButtonBounds.height).toBe(tagBounds.height)
    expect(searchButtonBounds.height).toBe(searchBounds.height)
    expect(searchButtonBounds.y + searchButtonBounds.height / 2).toBeCloseTo(
      tagBounds.y + tagBounds.height / 2,
      1,
    )
    if (viewport.width >= 640) {
      expect(searchButtonBounds.y + searchButtonBounds.height / 2).toBeCloseTo(
        searchBounds.y + searchBounds.height / 2,
        1,
      )
    }
    await expect(
      page
        .getByRole('navigation', { name: 'Roadmap views' })
        .getByRole('link', { name: 'Explore' }),
    ).toHaveAttribute('aria-current', 'page')
    await search.focus()
    await expect(search).toHaveCSS('box-shadow', /0px 0px 0px 1px/)
    expect(await search.boundingBox()).toEqual(searchBounds)
    await search.press('Tab')
    await expect(tag).toBeFocused()
    await expect(tag).toHaveCSS('box-shadow', /0px 0px 0px 1px/)
    expect(await tag.boundingBox()).toEqual(tagBounds)
    await tag.press('ArrowDown')
    await expect(
      page.getByRole('option', { name: 'All tags', exact: true }),
    ).toBeVisible()
    await page.screenshot({
      path: testInfo.outputPath('tag-select.png'),
      animations: 'disabled',
    })
    await page.getByRole('option', { name: 'backend', exact: true }).click()
    await expect(tag).toContainText('backend')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(page).toHaveURL(/tag=backend/)
    await expect(
      page.locator('a[href="/roadmaps/backend"][aria-labelledby]'),
    ).toBeVisible()
    await expect(
      page.locator('a[href="/roadmaps/frontend"][aria-labelledby]'),
    ).toHaveCount(0)
    await page.reload()
    await expect(tag).toContainText('backend')
    await tag.click()
    await page.getByRole('option', { name: 'All tags', exact: true }).click()
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(tag).toContainText('All tags')
    await expect(
      page.locator('a[href="/roadmaps/frontend"][aria-labelledby]'),
    ).toBeVisible()
    await page.getByLabel('Search roadmaps').fill('HTML')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(
      page.locator('a[href="/roadmaps/frontend"][aria-labelledby]'),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Backend Development', exact: true }),
    ).toHaveCount(0)
    await page.locator('a[href="/roadmaps/frontend"][aria-labelledby]').click()
    await expectCompactHeader(page)
    await expect(page.getByText('public', { exact: true })).toHaveCount(0)
    await page.screenshot({
      path: testInfo.outputPath('compact-public-header.png'),
      animations: 'disabled',
    })
    await page.getByRole('link', { name: 'Sign in to learn' }).click()
    const credentials = await createLearner(page)
    await page.getByLabel('Email', { exact: true }).fill(credentials.email)
    await page
      .getByLabel('Password', { exact: true })
      .fill(credentials.password)
    await page.screenshot({
      path: testInfo.outputPath('sign-in.png'),
      animations: 'disabled',
    })
    await page.getByLabel('Password', { exact: true }).press('Enter')
    await expect(page).toHaveURL('/roadmaps/frontend')
    const profile = page
      .getByRole('banner')
      .getByRole('button', { name: 'Profile menu' })
    await expect(profile).toBeVisible()
    await expect(page.getByRole('menuitem')).toHaveCount(0)
    await expect(
      page.getByRole('banner').getByRole('link', { name: 'My roadmaps' }),
    ).toHaveCount(0)
    await profile.click()
    const profileMenu = page.getByRole('menu')
    await expect(profileMenu.getByRole('menuitem')).toHaveCount(2)
    await expect(profileMenu.getByRole('menuitemradio')).toHaveCount(3)
    for (const name of ['Dark', 'Light', 'System']) {
      const option = profileMenu.getByRole('menuitemradio', { name })
      await option.click()
      await expect(option).toBeChecked()
    }
    await expect(
      profileMenu.getByText('Test Learner', { exact: true }),
    ).toBeVisible()
    await expect(profileMenu).toHaveCSS('opacity', '1')
    const profileMenuBounds = (await profileMenu.boundingBox())!
    expect(profileMenuBounds.x).toBeGreaterThanOrEqual(0)
    expect(profileMenuBounds.x + profileMenuBounds.width).toBeLessThanOrEqual(
      viewport.width,
    )
    expect(profileMenuBounds.y + profileMenuBounds.height).toBeLessThanOrEqual(
      viewport.height,
    )
    await page.screenshot({
      path: testInfo.outputPath('profile-menu.png'),
      animations: 'disabled',
    })
    await page.keyboard.press('Escape')
    await expect(profileMenu).toBeHidden()
    await expect(profile).toBeFocused()
    await profile.click()
    await page.mouse.click(8, 100)
    await expect(profileMenu).toBeHidden()
    await profile.focus()
    await profile.press('ArrowDown')
    await expect(
      profileMenu.getByRole('menuitem', { name: 'My roadmaps', exact: true }),
    ).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(
      profileMenu.getByRole('menuitem', { name: 'Sign out', exact: true }),
    ).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(profile).toBeFocused()
    const headerBounds = await page.getByRole('banner').boundingBox()
    await page.route('**/api/auth/sign-out', (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 'UNAVAILABLE',
          message: 'Unable to sign out.',
        }),
      }),
    )
    await selectProfileItem(page, 'Sign out')
    const accountAlert = page.getByRole('banner').getByRole('alert')
    await expect(accountAlert).toContainText('Unable to sign out.')
    await expect(accountAlert).toHaveAttribute('data-slot', 'alert')
    const accountAlertBounds = (await accountAlert.boundingBox())!
    expect(accountAlertBounds.x).toBeGreaterThanOrEqual(0)
    expect(accountAlertBounds.x + accountAlertBounds.width).toBeLessThanOrEqual(
      viewport.width,
    )
    expect(await page.getByRole('banner').boundingBox()).toEqual(headerBounds)
    await page.screenshot({
      path: testInfo.outputPath('sign-out-error.png'),
      animations: 'disabled',
    })
    await page.getByRole('button', { name: 'Dismiss sign-out error' }).click()
    await expect(accountAlert).toHaveCount(0)
    await page.unroute('**/api/auth/sign-out')
    await page.route('**/api/roadmaps/frontend', (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unable to save roadmap.' }),
      }),
    )
    await page.getByRole('button', { name: 'Fork roadmap' }).click()
    const forkAlert = page.locator('main').getByRole('alert')
    await expect(forkAlert).toContainText('Unable to save roadmap.')
    await expect(forkAlert).toHaveAttribute('data-slot', 'alert')
    await page.screenshot({
      path: testInfo.outputPath('fork-error.png'),
      animations: 'disabled',
    })
    await page.unroute('**/api/roadmaps/frontend')
    await page.getByRole('button', { name: 'Fork roadmap' }).click()
    await expect(
      page.getByRole('button', { name: 'Start learning' }),
    ).toBeVisible()
    const forkUrl = page.url()
    await expectCompactHeader(page)
    await expect(
      page.locator('[data-roadmap-chrome]').getByText(/^By /),
    ).toHaveCount(0)
    const forkId = new URL(forkUrl).pathname.split('/').at(-1)!
    await page.route(`**/api/roadmaps/${forkId}`, (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unable to save progress.' }),
      }),
    )
    await page.getByRole('button', { name: 'Start learning' }).click()
    const progressAlert = page.locator('main').getByRole('alert')
    await expect(progressAlert).toContainText('Unable to save progress.')
    await expect(progressAlert).toHaveAttribute('data-slot', 'alert')
    await page.screenshot({
      path: testInfo.outputPath('progress-error.png'),
      animations: 'disabled',
    })
    await page.unroute(`**/api/roadmaps/${forkId}`)
    expect(new URL(forkUrl).pathname).not.toBe('/roadmaps/frontend')
    await expect(
      page.getByRole('link', { name: 'Forked from Dev Roadmap', exact: true }),
    ).toBeVisible()
    await expect(page.getByText('private', { exact: true })).toBeVisible()
    await page.screenshot({
      path: testInfo.outputPath('compact-owned-header.png'),
      animations: 'disabled',
    })
    const guest = await browser.newContext({ viewport })
    const preview = await guest.newPage()
    expect((await preview.goto(forkUrl))?.status()).toBe(404)
    await changeVisibility(page, 'Public')
    await expect(page.getByText('public', { exact: true })).toBeVisible()
    await preview.goto(forkUrl)
    await expectCompactHeader(preview)
    await expect(preview.getByText('public', { exact: true })).toHaveCount(0)
    const attributionRow = preview
      .getByRole('link', { name: 'Forked from Dev Roadmap', exact: true })
      .locator('..')
      .locator('..')
    await expect(attributionRow.locator('p')).toBeVisible({
      visible: viewport.width >= 640,
    })
    await expect(
      attributionRow.getByText('By Test Learner', { exact: true }),
    ).toBeVisible()
    await preview.screenshot({
      path: testInfo.outputPath('compact-attribution-header.png'),
      animations: 'disabled',
    })
    await expect(
      preview
        .locator('[data-roadmap-chrome]')
        .getByText('By Test Learner', { exact: true }),
    ).toBeVisible()
    await expect(
      preview.getByRole('heading', { level: 1, name: 'Frontend Development' }),
    ).toBeVisible()
    await expect(
      preview.getByRole('button', { name: 'Start learning' }),
    ).toHaveCount(0)
    await page.getByRole('button', { name: 'Start learning' }).click()
    await expect(
      page.getByRole('button', { name: 'Reset progress' }),
    ).toBeEnabled()
    await page.getByRole('button', { name: 'HTML', exact: true }).click()
    const sheet = page.getByRole('dialog', { name: 'HTML', exact: true })
    await sheet.getByRole('button', { name: 'Mark completed' }).click()
    await expect(sheet.getByText('Completed', { exact: true })).toBeVisible()
    await sheet.getByRole('button', { name: 'Close', exact: true }).click()
    await page.reload()
    await expect(page.getByText('6% completed', { exact: true })).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport.width)
    await page.screenshot({
      path: testInfo.outputPath('public-fork.png'),
      animations: 'disabled',
    })
    await selectProfileItem(page, 'My roadmaps')
    await expect(page).toHaveURL('/roadmaps?view=mine')
    const views = page.getByRole('navigation', { name: 'Roadmap views' })
    await expect(
      views.getByRole('link', { name: 'My roadmaps' }),
    ).toHaveAttribute('aria-current', 'page')
    const ownLink = page.locator(`a[href="/roadmaps/${forkId}"]`)
    const ownCard = ownLink.locator('..')
    await expect(ownCard).toBeVisible()
    await expect(ownCard.getByText('In progress')).toBeVisible()
    await expect(ownCard.getByText('1/18 topics · 6%')).toBeVisible()
    await expect(
      ownCard.getByRole('progressbar', {
        name: 'Frontend Development completion',
      }),
    ).toHaveAttribute('aria-valuenow', '6')
    await expect(ownCard.getByText(/^By /)).toHaveCount(0)
    await expect(
      ownCard.getByText('Forked from Dev Roadmap', { exact: true }),
    ).toBeVisible()
    const sourceLink = ownCard.getByRole('link', {
      name: 'Forked from Dev Roadmap',
      exact: true,
    })
    await expect(sourceLink).toHaveAttribute('href', '/roadmaps/frontend')
    await ownLink.focus()
    await ownLink.press('Tab')
    await expect(sourceLink).toBeFocused()
    await sourceLink.press('Enter')
    await expect(page).toHaveURL('/roadmaps/frontend')
    await page.getByRole('link', { name: 'Open your fork' }).click()
    await expect(page).toHaveURL(forkUrl)
    await selectProfileItem(page, 'My roadmaps')
    await ownLink.click({ position: { x: 8, y: 8 } })
    await expect(page).toHaveURL(forkUrl)
    await selectProfileItem(page, 'My roadmaps')
    await views.getByRole('link', { name: 'Explore' }).click()
    await expect(page).toHaveURL('/roadmaps')
    await expect(page.getByRole('progressbar')).toHaveCount(0)
    await expect(views.getByRole('link', { name: 'Explore' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await page.goto('/roadmaps/frontend')
    await page.getByRole('link', { name: 'Open your fork' }).click()
    await expect(page).toHaveURL(forkUrl)
    await changeVisibility(page, 'Private', true)
    await expect(page.getByText('private', { exact: true })).toBeVisible()
    await selectProfileItem(page, 'Sign out')
    await expect(
      page
        .getByRole('banner')
        .getByRole('link', { name: 'Sign in', exact: true }),
    ).toBeVisible()
    await guest.close()
  })

  test(`attributes forks to immediate sources at ${viewport.width}px`, async ({
    page,
    browser,
  }, testInfo) => {
    await page.setViewportSize(viewport)
    const origin = process.env.BETTER_AUTH_URL!
    const sourceName = 'Alexandra Morgan, Backend Learning Group'
    const sourceCredentials = await createLearner(page, sourceName)
    const sourceLogin = await page.request.post('/api/auth/sign-in/email', {
      data: sourceCredentials,
      headers: { origin },
    })
    expect(sourceLogin.ok(), await sourceLogin.text()).toBe(true)
    const sourceResponse = await page.request.post('/api/roadmaps/backend', {
      data: { visibility: 'public' },
      headers: { origin },
    })
    expect(sourceResponse.ok(), await sourceResponse.text()).toBe(true)
    const { id: sourceId } = (await sourceResponse.json()) as { id: string }

    const descendantContext = await browser.newContext({ viewport })
    const visitorContext = await browser.newContext({ viewport })
    try {
      const descendantPage = await descendantContext.newPage()
      const descendantCredentials = await createLearner(
        descendantPage,
        'Second Learner',
      )
      const descendantLogin = await descendantPage.request.post(
        '/api/auth/sign-in/email',
        {
          data: descendantCredentials,
          headers: { origin },
        },
      )
      expect(descendantLogin.ok(), await descendantLogin.text()).toBe(true)
      const descendantResponse = await descendantPage.request.post(
        `/api/roadmaps/${sourceId}`,
        {
          data: { visibility: 'public' },
          headers: { origin },
        },
      )
      expect(descendantResponse.ok(), await descendantResponse.text()).toBe(
        true,
      )
      const { id: descendantId } = (await descendantResponse.json()) as {
        id: string
      }
      await descendantPage.goto(`/roadmaps/${descendantId}`)
      const attribution = `Forked from ${sourceName}`
      const detailSource = descendantPage.getByRole('link', {
        name: attribution,
        exact: true,
      })
      await expect(detailSource).toHaveAttribute(
        'href',
        `/roadmaps/${sourceId}`,
      )
      await detailSource.click()
      await expect(descendantPage).toHaveURL(`/roadmaps/${sourceId}`)
      const rootSource = descendantPage.getByRole('link', {
        name: 'Forked from Dev Roadmap',
        exact: true,
      })
      await expect(rootSource).toHaveAttribute('href', '/roadmaps/backend')
      await rootSource.click()
      await expect(descendantPage).toHaveURL('/roadmaps/backend')

      await descendantPage.goto('/roadmaps?view=mine')
      const descendantCard = descendantPage
        .locator(`a[href="/roadmaps/${descendantId}"]`)
        .locator('..')
      const cardSource = descendantCard.getByRole('link', {
        name: attribution,
        exact: true,
      })
      await expect(cardSource).toHaveAttribute('href', `/roadmaps/${sourceId}`)
      await expect(descendantCard.getByText(/^By /)).toHaveCount(0)
      expect(
        await descendantPage.evaluate(
          () => document.documentElement.scrollWidth,
        ),
      ).toBeLessThanOrEqual(viewport.width)
      const textFits = await cardSource.evaluate((element) => {
        const card = element
          .closest('[data-slot="card"]')!
          .getBoundingClientRect()
        return Array.from(element.getClientRects()).every(
          (rect) => rect.left >= card.left && rect.right <= card.right,
        )
      })
      expect(textFits).toBe(true)
      await descendantPage.screenshot({
        path: testInfo.outputPath('fork-attribution.png'),
        animations: 'disabled',
      })
      await cardSource.click()
      await expect(descendantPage).toHaveURL(`/roadmaps/${sourceId}`)

      await page.goto(`/roadmaps/${sourceId}`)
      await changeVisibility(page, 'Private')
      await expect(page.getByText('private', { exact: true })).toBeVisible()
      await descendantPage.goto(`/roadmaps/${descendantId}`)
      await expect(
        descendantPage.getByText(attribution, { exact: true }),
      ).toBeVisible()
      await expect(
        descendantPage.locator(`a[href="/roadmaps/${sourceId}"]`),
      ).toHaveCount(0)
      await descendantPage.goto('/roadmaps?view=mine')
      await expect(
        descendantCard.getByText(attribution, { exact: true }),
      ).toBeVisible()
      await expect(cardSource).toHaveCount(0)
      await descendantPage.screenshot({
        path: testInfo.outputPath('private-source-attribution.png'),
        animations: 'disabled',
      })

      const visitorPage = await visitorContext.newPage()
      expect((await visitorPage.goto(`/roadmaps/${sourceId}`))?.status()).toBe(
        404,
      )
      await visitorPage.goto(`/roadmaps/${descendantId}`)
      await expect(
        visitorPage.getByText(attribution, { exact: true }),
      ).toBeVisible()
      await expect(
        visitorPage.locator(`a[href="/roadmaps/${sourceId}"]`),
      ).toHaveCount(0)
      await page.goto(`/roadmaps/${descendantId}`)
      await expect(
        page.getByRole('link', { name: attribution, exact: true }),
      ).toHaveAttribute('href', `/roadmaps/${sourceId}`)
    } finally {
      await descendantContext.close()
      await visitorContext.close()
    }
  })

  test(`shows inline auth validation at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    let submissions = 0
    page.on('request', (request) => {
      if (
        request.method() === 'POST' &&
        /\/api\/auth\/sign-(in|up)\/email/.test(request.url())
      ) {
        submissions += 1
      }
    })
    await page.setViewportSize(viewport)
    await page.goto('/sign-in')
    const email = page.getByLabel('Email', { exact: true })
    const password = page.getByLabel('Password', { exact: true })
    await expect(page.locator('main form')).toHaveAttribute('novalidate', '')
    await password.press('Enter')
    await expect(page.locator('#email-error')).toHaveText(
      'Enter your email address.',
    )
    await expect(page.locator('#password-error')).toHaveText(
      'Enter your password.',
    )
    await expect(email).toBeFocused()
    await expect(email).toHaveAttribute('aria-invalid', 'true')
    await expect(email).toHaveAttribute('aria-describedby', 'email-error')
    await email.fill('not-an-email')
    await password.fill('legacy-password')
    await password.press('Enter')
    await expect(page.locator('#email-error')).toHaveText(
      'Enter a valid email address.',
    )
    await expect(page.locator('#password-error')).toHaveCount(0)
    await page
      .getByRole('link', { name: 'Create an account', exact: true })
      .click()
    await page.getByLabel('Name', { exact: true }).fill('   ')
    await password.fill('short')
    await password.press('Enter')
    await expect(page.locator('#name-error')).toHaveText('Enter your name.')
    await expect(page.locator('#password-error')).toHaveText(
      'Use at least 12 characters.',
    )
    await page.getByLabel('Name', { exact: true }).fill('Learner')
    await email.fill('learner@example.com')
    await password.fill('lowercase-password-123!')
    await password.press('Enter')
    await expect(page.locator('#password-error')).toHaveText(
      'Add at least one uppercase letter.',
    )
    await expect(password).toBeFocused()
    await expect(page.locator('#name-error')).toHaveCount(0)
    await expect(page.locator('#email-error')).toHaveCount(0)
    expect(submissions).toBe(0)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport.width)
    await page.screenshot({
      path: testInfo.outputPath('sign-up-validation.png'),
      fullPage: true,
      animations: 'disabled',
    })
  })
}

test('signs up and signs in with email/password without email or Google flows', async ({
  page,
}) => {
  const email = `${randomUUID()}@example.com`
  const password = 'Browser-signup-password-12345!'
  await page.goto('/sign-up?next=%2Froadmaps%2Ffrontend')
  await expect(
    page.getByRole('heading', { name: 'Create an account' }),
  ).toBeVisible()
  await expect(page.getByLabel('Name', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Password')).toHaveAttribute('minlength', '12')
  await expect(
    page.getByRole('button', { name: 'Continue with Google' }),
  ).toHaveCount(0)
  await page.getByLabel('Name', { exact: true }).fill('New Learner')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Password', { exact: true }).press('Enter')
  await expect(page).toHaveURL('/roadmaps/frontend')
  await expect(
    page.getByRole('banner').getByRole('button', { name: 'Profile menu' }),
  ).toBeVisible()
  await selectProfileItem(page, 'Sign out')
  await page.getByRole('banner').getByRole('link', { name: 'Sign in' }).click()
  await expect(
    page.getByRole('link', { name: 'Forgot password?' }),
  ).toHaveCount(0)
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Password', { exact: true }).press('Enter')
  await expect(
    page.getByRole('banner').getByRole('button', { name: 'Profile menu' }),
  ).toBeVisible()
  for (const path of ['/verify-email', '/forgot-password', '/reset-password']) {
    expect((await page.goto(path))?.status()).toBe(404)
  }
})

test('server-renders guest and signed-in account controls without a loading placeholder', async ({
  page,
}) => {
  const guest = await page.request.get('/roadmaps')
  const guestHeader = (await guest.text()).match(
    /<header\b[^]*?<\/header>/,
  )?.[0]
  expect(guestHeader).toContain('Sign in')
  expect(guestHeader).not.toContain('Loading...')
  const credentials = await createLearner(page)
  const login = await page.request.post('/api/auth/sign-in/email', {
    data: credentials,
    headers: { origin: process.env.BETTER_AUTH_URL! },
  })
  expect(login.ok()).toBe(true)
  const signedIn = await page.request.get('/roadmaps')
  const signedInHeader = (await signedIn.text()).match(
    /<header\b[^]*?<\/header>/,
  )?.[0]
  expect(signedInHeader).toContain('aria-label="Profile menu"')
  expect(signedInHeader).not.toContain('My roadmaps')
  expect(signedInHeader).not.toContain('Sign out')
  expect(signedInHeader).not.toContain('Loading...')
})
