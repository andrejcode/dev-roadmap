# DevRoadmap

DevRoadmap helps developers follow, customize, and share visual learning paths. The landing page introduces topic exercises, forking, and progress tracking, with links to browse roadmaps, preview Frontend Development, or create a roadmap.

## Setup

Use Node.js 22 or newer and pnpm. Install dependencies with `pnpm install`.

Configure the variables listed in `.env.example` in your local environment:

- `DATABASE_URL`: a reachable PostgreSQL 15+ database.
- `BETTER_AUTH_URL`: the exact application origin, such as `http://localhost:3000`. This is also the allowed origin for roadmap mutations.
- `BETTER_AUTH_SECRET`: a private random secret of at least 32 characters. Generate one locally with `openssl rand -base64 32`.

Run `pnpm db:migrate` and `pnpm db:seed` before starting the application. The seed can run repeatedly. It creates a dedicated Dev Roadmap author and the public Frontend and Backend roadmaps without creating a login password. Its reserved `.invalid` email address is not a real inbox. It does not create learner accounts or overwrite existing forks.

Prisma 8 owns all schema migrations, including Better Auth tables. Better Auth uses its supported PostgreSQL adapter against the same database, not the older Prisma Client adapter. Do not separately run Better Auth's migration command against this schema.

TypeScript models use PascalCase, while PostgreSQL tables use lowercase snake_case (`user`, `account`, `session`, `verification`, `rate_limit`, `roadmap`, `learning`, and `node_progress`). The initial migration creates these names directly. Development databases initialized with the earlier mixed-case baseline must be recreated before running `pnpm db:migrate` and `pnpm db:seed`. The baseline was replaced before release, not extended with a table-rename migration.

Authentication currently supports email and password only. Creating an account signs the user in immediately without email verification. Google sign-in, email delivery, and password recovery are not available. New passwords must contain 12 to 128 characters, including uppercase and lowercase letters, a number, and a symbol. Shared Zod schemas enforce the policy in the form and on the server. Sign-in remains compatible with existing passwords. Validation errors appear beside their fields using shadcn components instead of browser-native popups, and Enter submits from the password field. The header reads the session on the server, so its account controls render without a client-side loading placeholder. Authentication endpoints use database-backed rate limiting. Keep Better Auth's origin checks and secure production cookies enabled. Behind a reverse proxy, strip untrusted forwarding headers and set the trusted client IP correctly for rate limiting.

## Roadmap navigation

The welcome page links to `/roadmaps`, where cards list the available learning paths. Open `/roadmaps/frontend` or `/roadmaps/backend` to explore a roadmap. Each detail page links back to the catalog, and the header logo returns home. Unknown roadmap IDs display a not-found page.

Search matches public roadmap titles, descriptions, and tags case-insensitively. A tag filter narrows the results. The controlled vocabulary in `lib/roadmap/tags.ts` covers programming languages and development areas, rather than author-created tags or a long framework list. The editor can add and remove these tags.

Sign in to fork a roadmap. Choose public or private visibility before forking and change it later on your copy. A user can fork a given source only once. Repeating the operation opens the existing fork without resetting learning or changing visibility. Forks are independent snapshots, so later source edits never change an existing copy. Cards and detail pages say "Forked from" with the immediate source's author, not the root author. The attribution links to the source only when it is public or owned by the viewer. A private source keeps its author credit without exposing its content or a link to an inaccessible page. Original-author data remains stored internally. Public forks are searchable, but their learning progress is never public. Private forks are visible only to their owner. My roadmaps lists the signed-in user's copies without repeating their owner label.

My roadmaps cards show your learning status and the number and percentage of topics completed. Completing all required topics marks the roadmap complete even if optional topics remain. Explore never shows learning progress.

On phones, expand Roadmap details beside the title to see tags, the description, detailed progress, and owner actions. The viewer uses smaller cards and tighter spacing so two columns fit at 100% on a 320px screen.

Use the toolbar to zoom from 50% to 200% in 25% steps or reset to 100%. Zoom preserves the center of the current view where scrolling allows. Cards adapt to the screen size independently of zoom, while the toolbar and node detail sheets stay at their normal size.

Maximize roadmap expands the canvas to fill the page below the site header, hiding the back link, title, description, and progress controls. Minimize roadmap or Escape restores the normal view without resetting zoom or scroll position. Topic sheets and confirmation dialogs remain above the canvas. Escape is handled by an open sheet, dialog, or menu before it can minimize the roadmap.

## Creating and editing

Read and edit views share a header with the title, tags, attribution, and right-aligned actions. On narrow screens the actions move below the metadata. To change an existing roadmap's visibility, choose **Edit roadmap → Details** and select **Public** or **Private**. Confirm the switch or cancel to keep the current selection. The change takes effect only after **Apply details** and **Save roadmap**.

Select Create roadmap in the catalog to open `/roadmaps/new`. Sign in, enter a name and visibility, and optionally add a description and controlled tags. The next sheet creates the starting topic. A new roadmap stays in a local draft until Save roadmap succeeds. Cancel discards the draft without creating a database record.

Only owners can open Edit roadmap on their originals or forks. Select a topic to edit its title, description, content, and incoming connection type. Hover or focus a topic to reveal Add topic controls on its free sides. Touch devices show these controls without hovering. Each topic allows at most one required next topic and three optional next topics, with incoming connections also occupying a side. The entry is always required and has no incoming connection.

Titles are required and limited to 100 characters. Descriptions are optional and limited to 500 characters. Live counters show these limits and the 30,000-character content limit. Tiptap provides bold, italic, headings, lists, quotes, code, simple tables, safe HTTPS links, undo, and redo. Both the UI and API validate drafts. Roadmaps are limited to 200 topics and write requests to 8 MB. Deleting a topic removes its entire descendant branch after confirmation. The starting topic cannot be deleted.

Apply topic and Apply details update only the draft. Save roadmap persists it, and Cancel preserves the saved version. Reloading or closing the page with a changed draft triggers the browser's unsaved-changes warning. Editing a started roadmap requires confirmation that saving changes will reset all progress on that copy. The actual reset and definition update happen together in one transaction, only after a valid save. Unchanged saves and visibility-only changes preserve progress. Other forks remain independent. Saves from stale editor tabs are rejected rather than overwriting newer changes.

## Learning progress

Public previews are read-only. Sign in, create or fork a roadmap, and select Start learning on your copy. New originals and forks begin as Not started. After starting, opening a not-started topic marks it In progress. Its sheet provides actions to complete, skip, resume, or reset it. Reopening completed or skipped topics preserves their status. Node badges display each topic's state.

The percentage counts completed topics out of all topics. Skipped topics do not increase it. A roadmap is Completed once every topic on the required path from its entry is completed, even when the percentage is below 100%. A required connection within an optional branch does not make that branch required for roadmap completion. For example, frontend's Next.js and Security & Auth topics are both optional for completing the roadmap.

Undoing a finished topic's status or resetting any topic requires confirmation. Reset progress also requires confirmation and returns that roadmap and all its topics to Not started. Resetting a required topic can return a completed roadmap to In progress.

Progress is stored in PostgreSQL for each owned roadmap and follows the account across browsers and devices. Only the owner can read or change it, even for public roadmaps. Updates are shown after the server confirms the save, and failed saves show an error. Reloading retrieves the latest progress. Browser-local learning storage has been removed and old browser progress is not imported.

## Topic learning material

Example roadmap definitions live in `lib/roadmap/fixtures/`. Each definition includes its `authorId` and controlled `tags` alongside the topic graph. The seed reads this metadata directly from the roadmap object and stores the definitions in PostgreSQL, which supplies the catalog and detail pages at runtime. Fork snapshots use their new owner's `authorId` while retaining their source's tags and original-author attribution. The frontend roadmap contains 18 topics, from web foundations to deployment. The backend roadmap contains 16 topics covering Node.js, TypeScript, APIs, PostgreSQL, security, testing, and production operations. Each topic includes an explanation, learning goals, a practical exercise, and two references. Some lessons also include code examples or tables.

Topic `content` uses Tiptap JSON. Both fixtures share the lesson builder in `lib/roadmap/fixtures/lesson.ts` to keep the seed data readable. The reader's topic sheet uses Tiptap's static React renderer with no editor instance or raw HTML insertion. Authoring sheets use Tiptap's React editor with the same extensions and validator. Content is persisted in roadmap snapshots.

`validateTopicContent` restricts the document to the supported schema, with H2/H3 headings, paragraphs, lists, quotes, basic formatting, code blocks, and simple tables. Limits are 30,000 text characters, 200,000 UTF-8 bytes of JSON, 500 document nodes, eight nesting levels, and tables up to 20 rows by six columns. Code and table text count toward the same character limit. Invalid documents show a fallback instead of rendering. Editor transactions reject invalid changes, and write endpoints enforce the same content validator, request size limits, graph validation, and ownership on the server.

Only absolute HTTPS resource URLs without embedded credentials are accepted. Resource actions always show the hostname and full URL for confirmation before opening a new tab with `noopener,noreferrer`. There is no direct link to bypass confirmation with a modifier click or context menu. HTTPS does not verify a destination's trustworthiness, and the app does not fetch link previews.

## Roadmap rules

Roadmaps form a tree rooted at `entryNodeId`. The entry has no incoming connection, and every other node has exactly one. All nodes must be reachable from the entry, with unique IDs and existing connection targets.

Each node may define one required and up to three optional next connections. Each side (`up`, `right`, `down`, `left`) can hold only one connection, including incoming connections. For example, a downward connection occupies the target's top side, leaving at most three outgoing connections at that target.

Connections are single straight horizontal or vertical segments. The layout builds branches from the leaves upward and reserves space for each branch's nodes and edges. When branches would conflict, it extends an earlier connection and moves the entire child branch together, preserving every declared direction. Nodes never overlap, and edges neither intersect each other nor pass through other nodes. Invalid definitions throw an error from `layoutRoadmap`.

## Development and testing

Run `pnpm dev` for the development server at http://localhost:3000.

Run `pnpm test:roadmap` for the core layout tests and coverage gate. The suite checks invalid graphs, node and edge clearance, edge attachment points, canvas bounds, deterministic placement, input immutability, and a 1,000-node path. Property-based tests exercise 300 irregular trees using fixed seeds, so failures are reproducible and automatically reduced to a small example.

Layout coverage must remain at or above 98% for statements and lines, 95% for branches, and 100% for functions. The command writes reports to `coverage/`, including an HTML report at `coverage/index.html`.

Run `pnpm trinity` for lint, type checking, and unit tests. Run `pnpm test:integration` for real-database auth, search, visibility, fork concurrency, learning authorization, roadmap creation, request limits, stale edits, and atomic progress resets. It starts an isolated temporary PostgreSQL cluster, applies the migration, seeds twice to check repeatability, and deletes the cluster afterward. No production credentials are used.

Run `pnpm test:e2e` for browser tests against another isolated database. Playwright builds the app and starts its own production server at http://127.0.0.1:3100, leaving the development server on port 3000 running. Port 3100 must be free. The test server and temporary database stop automatically when the tests finish. The embedded PostgreSQL test harness downloads platform-specific binaries as a development dependency, recreates required symlinks at runtime, and must run as a non-root user.

Browser tests verify rendered geometry and edge attachments at multiple zoom levels, zoom limits and viewport anchoring, and every topic's learning material across desktop, tablet, and mobile sizes. Resource tests cover confirmation, cancellation, keyboard and modifier activation, and opener/referrer isolation. External destinations are intercepted with local fixtures.

Run `pnpm test:e2e e2e/editor.spec.ts` for focused authoring workflows at 1440px and 320px. These cover creation, inline validation, rich-text persistence, required/optional connections, branch deletion, canceling drafts, and resetting progress only after saving edits. Screenshots of the topic sheets and editor canvas are written to the test output folders.
