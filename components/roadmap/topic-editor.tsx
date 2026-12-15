'use client'

import { Extension, type JSONContent } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Code,
  CodeXml,
  Quote,
  Link,
  Unlink,
  Undo2,
  Redo2,
  Table,
  Rows3,
  Columns3,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  getSafeTopicUrl,
  TOPIC_CONTENT_LIMITS,
  topicExtensions,
  validateTopicContent,
} from '@/lib/roadmap/content'

export function TopicEditor({
  content,
  onChange,
}: {
  content?: JSONContent
  onChange: (content: JSONContent) => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [href, setHref] = useState('')
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      ...topicExtensions,
      Extension.create({
        name: 'topicLimits',
        addProseMirrorPlugins() {
          return [
            new Plugin({
              filterTransaction(transaction) {
                if (!transaction.docChanged) {
                  return true
                }
                try {
                  validateTopicContent(transaction.doc.toJSON())
                  setError(null)
                  return true
                } catch (cause) {
                  setError(
                    cause instanceof Error ? cause.message : 'Invalid content.',
                  )
                  return false
                }
              },
            }),
          ]
        },
      }),
    ],
    content: content ?? { type: 'doc', content: [{ type: 'paragraph' }] },
    editorProps: {
      attributes: {
        id: 'topic-content-editor',
        role: 'textbox',
        'aria-label': 'Topic content',
        'aria-multiline': 'true',
        'aria-describedby': 'topic-content-count',
        class:
          'topic-content min-h-56 px-3 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
  })
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      characters: editor?.state.doc.descendants
        ? editor.state.doc.textBetween(0, editor.state.doc.content.size, '', '')
            .length
        : 0,
      marks: [
        'bold',
        'italic',
        'code',
        'heading',
        'bulletList',
        'orderedList',
        'codeBlock',
        'blockquote',
      ].filter((name) => editor?.isActive(name)),
      undo: editor?.can().undo(),
      redo: editor?.can().redo(),
      table: editor?.isActive('table'),
    }),
  })
  const tools = editor
    ? [
        {
          label: 'Bold',
          icon: Bold,
          active: state?.marks.includes('bold'),
          run: () => editor.chain().focus().toggleBold().run(),
        },
        {
          label: 'Italic',
          icon: Italic,
          active: state?.marks.includes('italic'),
          run: () => editor.chain().focus().toggleItalic().run(),
        },
        {
          label: 'Heading 2',
          icon: Heading2,
          active: editor.isActive('heading', { level: 2 }),
          run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        },
        {
          label: 'Heading 3',
          icon: Heading3,
          active: editor.isActive('heading', { level: 3 }),
          run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
        },
        {
          label: 'Bullet list',
          icon: List,
          active: state?.marks.includes('bulletList'),
          run: () => editor.chain().focus().toggleBulletList().run(),
        },
        {
          label: 'Numbered list',
          icon: ListOrdered,
          active: state?.marks.includes('orderedList'),
          run: () => editor.chain().focus().toggleOrderedList().run(),
        },
        {
          label: 'Inline code',
          icon: Code,
          active: state?.marks.includes('code'),
          run: () => editor.chain().focus().toggleCode().run(),
        },
        {
          label: 'Code block',
          icon: CodeXml,
          active: state?.marks.includes('codeBlock'),
          run: () => editor.chain().focus().toggleCodeBlock().run(),
        },
        {
          label: 'Quote',
          icon: Quote,
          active: state?.marks.includes('blockquote'),
          run: () => editor.chain().focus().toggleBlockquote().run(),
        },
        {
          label: 'Add link',
          icon: Link,
          run: () => {
            setHref(editor.getAttributes('link').href ?? '')
            setLinkOpen(true)
          },
        },
        {
          label: 'Remove link',
          icon: Unlink,
          disabled: !editor.isActive('link'),
          run: () => editor.chain().focus().unsetLink().run(),
        },
        {
          label: 'Insert table',
          icon: Table,
          disabled: state?.table,
          run: () =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 2, withHeaderRow: true })
              .run(),
        },
        ...(state?.table
          ? [
              {
                label: 'Add table row',
                icon: Rows3,
                run: () => editor.chain().focus().addRowAfter().run(),
              },
              {
                label: 'Add table column',
                icon: Columns3,
                run: () => editor.chain().focus().addColumnAfter().run(),
              },
              {
                label: 'Delete table',
                icon: Trash2,
                run: () => editor.chain().focus().deleteTable().run(),
              },
            ]
          : []),
        {
          label: 'Undo',
          icon: Undo2,
          disabled: !state?.undo,
          run: () => editor.chain().focus().undo().run(),
        },
        {
          label: 'Redo',
          icon: Redo2,
          disabled: !state?.redo,
          run: () => editor.chain().focus().redo().run(),
        },
      ]
    : []

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor="topic-content-editor">Content</FieldLabel>
      <div className="min-w-0 overflow-hidden rounded-lg border">
        <div
          role="group"
          aria-label="Content formatting"
          className="flex flex-wrap gap-1 border-b p-1"
        >
          {tools.map(({ label, icon: Icon, run, active, disabled }) => (
            <Tooltip key={label}>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={label}
                    aria-pressed={active}
                    disabled={disabled}
                    onClick={run}
                  />
                }
              >
                <Icon />
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          ))}
        </div>
        <EditorContent editor={editor} className="min-w-0 overflow-x-auto" />
      </div>
      {linkOpen && (
        <Field>
          <FieldLabel htmlFor="topic-link">Link URL</FieldLabel>
          <Input
            id="topic-link"
            type="url"
            value={href}
            maxLength={2048}
            onChange={(event) => setHref(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={!getSafeTopicUrl(href)}
              onClick={() => {
                editor
                  ?.chain()
                  .focus()
                  .extendMarkRange('link')
                  .setLink({ href: getSafeTopicUrl(href)!.href })
                  .run()
                setLinkOpen(false)
              }}
            >
              Apply link
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setLinkOpen(false)}
            >
              Cancel
            </Button>
          </div>
          {href && !getSafeTopicUrl(href) && (
            <FieldError>
              Enter an absolute HTTPS URL without credentials.
            </FieldError>
          )}
        </Field>
      )}
      <FieldDescription id="topic-content-count">
        {state?.characters ?? 0} / {TOPIC_CONTENT_LIMITS.characters} characters
      </FieldDescription>
      {error && <FieldError>{error}</FieldError>}
    </Field>
  )
}
