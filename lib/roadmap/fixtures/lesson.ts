import type { JSONContent } from '@tiptap/core'

function paragraph(text: string): JSONContent {
  return { type: 'paragraph', content: [{ type: 'text', text }] }
}

function heading(text: string): JSONContent {
  return {
    type: 'heading',
    attrs: { level: 3 },
    content: [{ type: 'text', text }],
  }
}

export function lesson({
  title,
  introduction,
  goals,
  practice,
  resources,
  example,
  table,
}: {
  title: string
  introduction: string
  goals: string[]
  practice: string
  resources: [label: string, href: string][]
  example?: { language: string; code: string }
  table?: string[][]
}): JSONContent {
  const content: JSONContent[] = [
    heading(title),
    paragraph(introduction),
    heading('Learning goals'),
    {
      type: 'bulletList',
      content: goals.map((goal) => ({
        type: 'listItem',
        content: [paragraph(goal)],
      })),
    },
  ]
  if (example) {
    content.push({
      type: 'codeBlock',
      attrs: { language: example.language },
      content: [{ type: 'text', text: example.code }],
    })
  }
  if (table) {
    content.push({
      type: 'table',
      content: table.map((row, index) => ({
        type: 'tableRow',
        content: row.map((cell) => ({
          type: index === 0 ? 'tableHeader' : 'tableCell',
          content: [paragraph(cell)],
        })),
      })),
    })
  }
  content.push(heading('Try it'), paragraph(practice), heading('Read next'), {
    type: 'bulletList',
    content: resources.map(([label, href]) => ({
      type: 'listItem',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: label,
              marks: [{ type: 'link', attrs: { href } }],
            },
          ],
        },
      ],
    })),
  })
  return { type: 'doc', content }
}
