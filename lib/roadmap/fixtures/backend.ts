import type { RoadmapDefinition } from '../types'
import { lesson } from './lesson'

export const backendRoadmap = {
  id: 'backend',
  authorId: 'dev-roadmap',
  tags: ['backend', 'javascript', 'typescript', 'sql', 'devops'],
  title: 'Backend Development',
  description:
    'Learn to build secure, reliable APIs with Node.js, TypeScript, PostgreSQL, and production-ready practices.',
  entryNodeId: 'http-networking',
  nodes: [
    {
      id: 'http-networking',
      title: 'HTTP & Networking',
      description:
        'Understand how clients, servers, and intermediaries exchange requests and responses.',
      content: lesson({
        title: 'Understand the protocol before the framework',
        introduction:
          'A backend accepts requests, applies application rules, and returns responses. HTTP defines the meaning of methods, status codes, and headers. DNS, TLS, proxies, and timeouts explain what can happen before a request ever reaches your application.',
        goals: [
          'Explain URLs, DNS, TCP connections, TLS, and the purpose of HTTPS.',
          'Distinguish HTTP methods, status codes, headers, cookies, and request bodies.',
          'Understand reverse proxies, connection limits, request timeouts, and retry behavior.',
        ],
        example: {
          language: 'bash',
          code: 'curl --include https://example.com\ncurl --head https://example.com',
        },
        practice:
          'Inspect a request with curl and browser DevTools. Identify its method, status, content type, and cache headers. Describe how a DNS failure differs from a connection timeout or an HTTP 500 response.',
        resources: [
          [
            'MDN: Overview of HTTP',
            'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview',
          ],
          [
            'MDN: HTTP response status codes',
            'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status',
          ],
        ],
      }),
      next: {
        required: { id: 'nodejs-typescript', orientation: 'down' },
        optional: { id: 'git-tooling', orientation: 'left' },
      },
    },
    {
      id: 'git-tooling',
      title: 'Git & Tooling',
      description:
        'Create reproducible projects with version control, lockfiles, and automated checks.',
      content: lesson({
        title: 'Make a fresh checkout predictable',
        introduction:
          'A reliable backend starts with a reproducible development environment. Version control records deliberate changes, while a package manifest, lockfile, and documented scripts let teammates and continuous integration run the same application checks.',
        goals: [
          'Use focused commits, branches, diffs, and pull requests to review changes.',
          'Understand runtime versions, package scripts, dependencies, and lockfiles.',
          'Keep credentials out of Git and document required configuration without secret values.',
        ],
        practice:
          'Create a TypeScript service repository with lint, type-check, test, and build scripts. Add setup instructions and an example environment file containing placeholders. Verify setup from a fresh checkout.',
        resources: [
          [
            'Git: Getting started',
            'https://git-scm.com/book/en/v2/Getting-Started-About-Version-Control',
          ],
          ['pnpm: Installation and usage', 'https://pnpm.io/motivation'],
        ],
      }),
    },
    {
      id: 'nodejs-typescript',
      title: 'Node.js & TypeScript',
      description:
        'Build server-side JavaScript with explicit types and clear runtime boundaries.',
      content: lesson({
        title: 'Separate application logic from transport code',
        introduction:
          'Node.js runs JavaScript outside the browser and provides networking, filesystem, and process APIs. TypeScript helps define contracts, but types disappear at runtime. Keep business rules independent of request handlers so they can be reused and tested without a running server.',
        goals: [
          'Use modules, strict TypeScript, promises, and explicit error handling.',
          'Distinguish browser APIs from Node.js APIs and understand process configuration.',
          'Treat network payloads and environment variables as untrusted runtime input.',
        ],
        example: {
          language: 'typescript',
          code: 'type Task = { id: string; title: string; completed: boolean }\n\nfunction completeTask(task: Task): Task {\n  return { ...task, completed: true }\n}',
        },
        practice:
          'Implement task creation and completion as pure functions with typed inputs and outputs. Add tests before connecting them to HTTP handlers. Run a production build rather than relying only on a development runner.',
        resources: [
          [
            'Node.js: Introduction',
            'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs',
          ],
          [
            'TypeScript: The Handbook',
            'https://www.typescriptlang.org/docs/handbook/intro.html',
          ],
        ],
      }),
      next: {
        required: { id: 'api-design', orientation: 'down' },
        optional: { id: 'async-io', orientation: 'right' },
      },
    },
    {
      id: 'async-io',
      title: 'Async & Concurrency',
      description:
        'Handle asynchronous work without blocking the event loop or exhausting resources.',
      content: lesson({
        title: 'Bound the work your server accepts',
        introduction:
          'Asynchronous I/O lets a Node.js process serve other requests while waiting for a database or network response. It does not make CPU-heavy JavaScript parallel. Unbounded concurrency can still exhaust connections and memory, even when every operation uses await.',
        goals: [
          'Explain the event loop, promises, and the difference between I/O-bound and CPU-bound work.',
          'Use timeouts, cancellation, bounded concurrency, and connection pools.',
          'Recognize race conditions and decide when to use workers or background jobs.',
        ],
        practice:
          'Call a deliberately slow test service and cancel the request after a deadline. Compare sequential calls with a bounded batch. Ensure one failure does not leave work running indefinitely or leak a connection.',
        resources: [
          [
            'Node.js: The event loop',
            'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick',
          ],
          [
            'Node.js: Do not block the event loop',
            'https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop',
          ],
        ],
      }),
    },
    {
      id: 'api-design',
      title: 'API Design',
      description:
        'Design consistent resource-oriented APIs with predictable contracts and errors.',
      content: lesson({
        title: 'Make the contract understandable to its callers',
        introduction:
          'A useful API gives callers predictable behavior rather than exposing database implementation details. Start with a small REST API, document its request and response shapes, and choose meaningful methods and status codes. Use an established framework for routing and protocol handling.',
        goals: [
          'Define resources, routes, request schemas, response schemas, and consistent errors.',
          'Understand safe methods, idempotency, pagination, and backward-compatible changes.',
          'Describe the API with OpenAPI and handle unsupported methods and content types deliberately.',
        ],
        table: [
          ['Request', 'Expected behavior'],
          ['GET /tasks', 'Return a bounded, paginated collection'],
          ['POST /tasks', 'Create a task and return 201 with its location'],
          ['PATCH /tasks/:id', 'Apply a validated partial update'],
          ['DELETE /tasks/:id', 'Remove a permitted resource'],
        ],
        practice:
          'Design a task API before implementing it. Write example requests, success responses, validation failures, and not-found responses. Define pagination and a stable error shape, then implement a single resource with Fastify or another established framework.',
        resources: [
          [
            'Fastify: Getting started',
            'https://fastify.dev/docs/latest/Guides/Getting-Started/',
          ],
          [
            'OpenAPI: Specification',
            'https://spec.openapis.org/oas/latest.html',
          ],
        ],
      }),
      next: {
        required: { id: 'postgresql', orientation: 'down' },
        optional: [
          { id: 'validation-errors', orientation: 'left' },
          { id: 'application-security', orientation: 'right' },
        ],
      },
    },
    {
      id: 'validation-errors',
      title: 'Validation & Errors',
      description:
        'Validate runtime input and return useful errors without exposing internal details.',
      content: lesson({
        title: 'Validate at the boundary and enforce rules in the application',
        introduction:
          'Type annotations do not protect a running service from malformed input. Validate request bodies, route parameters, query strings, and configuration before using them. Distinguish invalid syntax, rejected business operations, and unexpected failures so callers can respond appropriately.',
        goals: [
          'Use a schema validator for types, allowed fields, lengths, formats, and nesting limits.',
          'Separate input validation from business rules and database constraints.',
          'Return stable error codes and request identifiers without stack traces or sensitive data.',
        ],
        practice:
          'Add schemas to task creation and filtering. Test missing fields, excessive text, unknown properties, invalid identifiers, and oversized request bodies. Verify that unexpected errors are logged internally while clients receive a safe response.',
        resources: [
          [
            'Fastify: Validation and serialization',
            'https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/',
          ],
          [
            'OWASP: Input Validation Cheat Sheet',
            'https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html',
          ],
        ],
      }),
    },
    {
      id: 'application-security',
      title: 'Application Security',
      description:
        'Protect service boundaries against injection, abuse, unsafe requests, and secret exposure.',
      content: lesson({
        title: 'Assume every external boundary can be misused',
        introduction:
          'Security is a collection of controls around data and behavior. Parameterized queries, request limits, least-privilege credentials, and explicit access checks address different threats. HTTPS protects transport, but does not validate payloads, authorize users, or make remote destinations trustworthy.',
        goals: [
          'Understand injection, broken access control, SSRF, and accidental sensitive-data exposure.',
          'Use parameterized queries, request-size limits, timeouts, and appropriate rate limits.',
          'Keep secrets server-side, update dependencies, and distinguish CORS from authorization.',
        ],
        practice:
          "Review the task API against an explicit threat checklist. Try malformed identifiers, oversized payloads, and unauthorized access to another user's tasks. If the service fetches URLs, define and enforce a destination policy rather than accepting arbitrary addresses.",
        resources: [
          ['OWASP: API Security Top 10', 'https://owasp.org/API-Security/'],
          [
            'OWASP: REST Security Cheat Sheet',
            'https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html',
          ],
        ],
      }),
    },
    {
      id: 'postgresql',
      title: 'PostgreSQL & SQL',
      description:
        'Model relational data and preserve correctness with constraints, indexes, and transactions.',
      content: lesson({
        title: 'Let the database help enforce correctness',
        introduction:
          'Relational databases organize data into tables with explicit relationships and constraints. SQL is the foundation even when using an ORM. Understand keys, transactions, and query plans so data remains correct under concurrent requests and common queries stay efficient.',
        goals: [
          'Model users and tasks with primary keys, foreign keys, unique constraints, and suitable types.',
          'Write parameterized queries, joins, filters, and bounded pagination.',
          'Use transactions for related writes and inspect query plans before adding indexes.',
        ],
        example: {
          language: 'sql',
          code: 'CREATE TABLE tasks (\n  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  owner_id bigint NOT NULL REFERENCES users(id),\n  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),\n  completed boolean NOT NULL DEFAULT false\n);\n\nCREATE INDEX tasks_owner_id_idx ON tasks(owner_id);',
        },
        practice:
          "Persist the task API in PostgreSQL. Add ownership and title constraints, then test that invalid writes fail. Implement a transaction for an operation that changes multiple rows and inspect the plan for listing one user's tasks.",
        resources: [
          [
            'PostgreSQL: SQL tutorial',
            'https://www.postgresql.org/docs/current/tutorial-sql.html',
          ],
          [
            'PostgreSQL: Transactions',
            'https://www.postgresql.org/docs/current/tutorial-transactions.html',
          ],
        ],
      }),
      next: {
        required: { id: 'authentication', orientation: 'down' },
        optional: [
          { id: 'schema-migrations', orientation: 'left' },
          { id: 'caching', orientation: 'right' },
        ],
      },
    },
    {
      id: 'schema-migrations',
      title: 'Schema & Migrations',
      description:
        'Evolve database schemas through reviewed, repeatable changes without losing data.',
      content: lesson({
        title: 'Treat schema changes as releases',
        introduction:
          'A migration records a deliberate database change. Production data and overlapping application versions make schema evolution different from recreating a local database. Review generated SQL and plan changes so existing reads and writes continue working during deployment.',
        goals: [
          'Use an ORM or query builder without losing visibility into the SQL it executes.',
          'Separate schema changes, data backfills, and test seed data.',
          'Plan expand-and-contract changes, backups, and recovery before destructive operations.',
        ],
        practice:
          'Add a nullable due date to tasks with a committed migration. Apply it to a clean database and a populated test database. Plan how to backfill an additional required field before enforcing its constraint.',
        resources: [
          [
            'Prisma: Database migrations',
            'https://www.prisma.io/docs/orm/prisma-migrate',
          ],
          [
            'PostgreSQL: Modifying tables',
            'https://www.postgresql.org/docs/current/ddl-alter.html',
          ],
        ],
      }),
    },
    {
      id: 'caching',
      title: 'Caching',
      description:
        'Reduce repeated work with explicit freshness, invalidation, and failure policies.',
      content: lesson({
        title: 'Cache measured bottlenecks, not assumptions',
        introduction:
          'A cache trades freshness and complexity for less repeated work. Decide what may be stale, who may read each value, and how entries expire before introducing Redis or application caching. Incorrectly shared keys can leak data between users even when the original endpoint is authorized.',
        goals: [
          'Distinguish HTTP caching, process-local caching, and shared caches.',
          'Design cache keys, time-to-live values, invalidation, and fallback behavior.',
          'Understand cache stampedes and avoid using a cache as the sole source of durable data.',
        ],
        practice:
          "Measure an expensive read before adding a cache. Define a user-scoped key and an expiration policy, then invalidate it after relevant writes. Test behavior with the cache unavailable and verify that one user cannot receive another user's cached result.",
        resources: [
          ['Redis: Documentation', 'https://redis.io/docs/latest/'],
          [
            'MDN: HTTP caching',
            'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching',
          ],
        ],
      }),
    },
    {
      id: 'authentication',
      title: 'Authentication & Access',
      description:
        'Identify users and enforce permissions on every protected operation.',
      content: lesson({
        title: 'Identity and permission are separate checks',
        introduction:
          'Authentication establishes identity, while authorization decides which actions that identity may perform. Use an established authentication library or provider rather than designing password storage or token formats yourself. Every protected read and write must enforce permissions on the server.',
        goals: [
          'Understand session lifecycles, secure cookies, expiration, logout, and revocation.',
          'Apply least privilege and enforce resource ownership or role-based access policies.',
          'Understand CSRF protection, OAuth/OIDC boundaries, and why a signed token still needs validation.',
        ],
        practice:
          "Protect task endpoints with a maintained authentication solution. Create two test users and verify that neither can read, update, or delete the other's tasks by changing an identifier. Test expired sessions and direct requests independently of the UI.",
        resources: [
          [
            'OWASP: Authentication Cheat Sheet',
            'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
          ],
          [
            'OWASP: Authorization Cheat Sheet',
            'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html',
          ],
        ],
      }),
      next: {
        required: { id: 'backend-testing', orientation: 'down' },
        optional: { id: 'background-jobs', orientation: 'right' },
      },
    },
    {
      id: 'background-jobs',
      title: 'Background Jobs',
      description:
        'Run slow or retryable work outside the request lifecycle with explicit delivery guarantees.',
      content: lesson({
        title: 'Assume a job can run more than once',
        introduction:
          'Queues let a service acknowledge a request before slow work completes. Retries are normal when workers crash or dependencies fail. Many queue systems provide at-least-once delivery, so handlers need idempotency rather than an assumption that each job will execute exactly once.',
        goals: [
          'Separate request handling from background processing and track job status.',
          'Use bounded retries, backoff, idempotency keys, and failed-job handling.',
          'Understand durable enqueueing and the transactional outbox when writes and messages must stay consistent.',
        ],
        practice:
          'Queue a task reminder using a test delivery adapter. Simulate a worker crash and repeated delivery. Verify that duplicate execution does not send the same reminder twice and that persistent failures remain visible for investigation.',
        resources: [
          ['BullMQ: Introduction', 'https://docs.bullmq.io/'],
          [
            'BullMQ: Idempotent jobs',
            'https://docs.bullmq.io/patterns/idempotent-jobs',
          ],
        ],
      }),
    },
    {
      id: 'backend-testing',
      title: 'Backend Testing',
      description:
        'Test business rules, database behavior, API contracts, and important failure paths.',
      content: lesson({
        title: 'Test the boundaries your service depends on',
        introduction:
          'Pure logic tests are fast, but they cannot prove that SQL constraints, authentication, and HTTP handlers work together. Add integration tests against an isolated database and focused API tests. Make each test independent so execution order and old data cannot hide failures.',
        goals: [
          'Use unit tests for business rules and integration tests for real persistence behavior.',
          'Test validation, authorization, transactions, duplicate requests, and dependency failures.',
          'Create deterministic fixtures, isolate test data, and run checks in continuous integration.',
        ],
        table: [
          ['Scope', 'Example assertion'],
          ['Unit', 'Completing a task does not mutate its input'],
          [
            'Database',
            'A transaction rolls back every related write on failure',
          ],
          ['API', "An authenticated user cannot update another user's task"],
        ],
        practice:
          'Test creating, listing, and completing tasks through HTTP. Add unauthorized, invalid-input, duplicate-request, and database-failure cases. Use an isolated database with the same migrations as production and clean up data between tests.',
        resources: [
          ['Vitest: Getting started', 'https://vitest.dev/guide/'],
          [
            'Fastify: Testing',
            'https://fastify.dev/docs/latest/Guides/Testing/',
          ],
        ],
      }),
      next: {
        required: { id: 'backend-deployment', orientation: 'down' },
        optional: { id: 'observability', orientation: 'left' },
      },
    },
    {
      id: 'observability',
      title: 'Observability',
      description:
        'Understand production behavior through structured logs, metrics, and traces.',
      content: lesson({
        title: 'Make failures explainable without exposing private data',
        introduction:
          'Production failures often involve several services or dependencies. Structured logs record events, metrics reveal trends, and traces connect work across boundaries. Collect enough context to diagnose a request without logging credentials, tokens, or full sensitive payloads.',
        goals: [
          'Propagate request identifiers and record meaningful, redacted structured logs.',
          'Measure latency, traffic, errors, and resource saturation with useful labels.',
          'Trace database and outbound calls and alert on user-visible symptoms.',
        ],
        practice:
          'Follow a task creation request from its HTTP handler to its database write using a request identifier. Introduce a slow query in a test environment and detect it with latency measurements. Verify that logs contain no session tokens or secrets.',
        resources: [
          [
            'OpenTelemetry: Observability concepts',
            'https://opentelemetry.io/docs/concepts/observability-primer/',
          ],
          [
            'OpenTelemetry: JavaScript',
            'https://opentelemetry.io/docs/languages/js/',
          ],
        ],
      }),
    },
    {
      id: 'backend-deployment',
      title: 'Deployment & Reliability',
      description:
        'Ship repeatable releases with health checks, graceful shutdown, backups, and recovery.',
      content: lesson({
        title: 'Plan for restarts and partial failure',
        introduction:
          'A backend must survive more than a successful local request. Releases should be repeatable, configuration should be validated, and the service should stop accepting new work before closing its resources. Backups are useful only when recovery has been tested.',
        goals: [
          'Build and deploy immutable artifacts with server-side secret configuration and HTTPS.',
          'Implement readiness, liveness, graceful shutdown, and dependency timeouts.',
          'Coordinate migrations with releases and test backup restoration and rollback plans.',
        ],
        practice:
          'Deploy a production build of the task API to a staging environment. Run migrations as a controlled release step, verify readiness, and stop the service during a request. Test database recovery and document how to roll back a failed application release.',
        resources: [
          [
            'Node.js: Security best practices',
            'https://nodejs.org/en/learn/getting-started/security-best-practices',
          ],
          [
            'PostgreSQL: Backup and restore',
            'https://www.postgresql.org/docs/current/backup.html',
          ],
        ],
      }),
      next: { optional: { id: 'containers', orientation: 'right' } },
    },
    {
      id: 'containers',
      title: 'Containers & CI',
      description:
        'Package services consistently and automate the checks required before a release.',
      content: lesson({
        title: 'Build once and promote the same artifact',
        introduction:
          'Containers package an application and its runtime so environments differ less. They do not replace secure configuration, durable storage, or database backups. A CI workflow should build and test changes before producing a reviewed, traceable release artifact.',
        goals: [
          'Understand image layers, multi-stage builds, ports, volumes, and container networks.',
          'Run as a non-root user and keep build-time and runtime secrets out of images.',
          'Automate lockfile installs, lint, type checks, tests, image builds, and controlled deployment.',
        ],
        practice:
          'Containerize the API and run it with a separate PostgreSQL service locally. Ensure the database uses durable storage and the API receives configuration at runtime. Add CI checks and confirm that the image contains neither repository credentials nor local environment files.',
        resources: [
          ['Docker: Get started', 'https://docs.docker.com/get-started/'],
          [
            'GitHub Actions: Understanding workflows',
            'https://docs.github.com/en/actions/get-started/understand-github-actions',
          ],
        ],
      }),
    },
  ],
} satisfies RoadmapDefinition
