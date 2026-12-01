"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import type { ReactNode } from "react";

import {
  BulletListIcon,
  OrderedListIcon,
  RedoIcon,
  UndoIcon,
} from "@/components/icons";
import { cn } from "@/lib/cx";

function ToolButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
  className,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm transition",
        active
          ? "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200"
          : "text-slate-600 hover:bg-slate-200/70",
        disabled && "cursor-not-allowed opacity-40 hover:bg-transparent",
        className,
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-slate-200" />;
}

export function EditorToolbar({ editor }: { editor: Editor | null }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current
        ? {
            bold: current.isActive("bold"),
            italic: current.isActive("italic"),
            underline: current.isActive("underline"),
            h1: current.isActive("heading", { level: 1 }),
            h2: current.isActive("heading", { level: 2 }),
            h3: current.isActive("heading", { level: 3 }),
            bulletList: current.isActive("bulletList"),
            orderedList: current.isActive("orderedList"),
            canUndo: current.can().undo(),
            canRedo: current.can().redo(),
          }
        : null,
  });

  const disabled = editor === null;
  const active = state ?? {
    bold: false,
    italic: false,
    underline: false,
    h1: false,
    h2: false,
    h3: false,
    bulletList: false,
    orderedList: false,
    canUndo: false,
    canRedo: false,
  };

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50/80 px-4 py-2 sm:px-6">
      <ToolButton
        label="Bold"
        active={active.bold}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleBold().run()}
        className="font-bold"
      >
        B
      </ToolButton>
      <ToolButton
        label="Italic"
        active={active.italic}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleItalic().run()}
        className="italic"
      >
        I
      </ToolButton>
      <ToolButton
        label="Underline"
        active={active.underline}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleUnderline().run()}
        className="underline"
      >
        U
      </ToolButton>

      <Divider />

      {([1, 2, 3] as const).map((level) => (
        <ToolButton
          key={level}
          label={`Heading ${level}`}
          active={active[`h${level}`]}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleHeading({ level }).run()}
          className={level === 1 ? "font-semibold" : undefined}
        >
          <span className="flex items-baseline gap-0.5">
            <span className="text-[13px] font-semibold">H</span>
            <span className="text-[9px] font-medium">{level}</span>
          </span>
        </ToolButton>
      ))}

      <Divider />

      <ToolButton
        label="Bulleted list"
        active={active.bulletList}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleBulletList().run()}
      >
        <BulletListIcon className="h-4 w-4" />
      </ToolButton>
      <ToolButton
        label="Numbered list"
        active={active.orderedList}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleOrderedList().run()}
      >
        <OrderedListIcon className="h-4 w-4" />
      </ToolButton>

      <Divider />

      <ToolButton
        label="Undo"
        disabled={disabled || !active.canUndo}
        onClick={() => editor?.chain().focus().undo().run()}
      >
        <UndoIcon className="h-4 w-4" />
      </ToolButton>
      <ToolButton
        label="Redo"
        disabled={disabled || !active.canRedo}
        onClick={() => editor?.chain().focus().redo().run()}
      >
        <RedoIcon className="h-4 w-4" />
      </ToolButton>
    </div>
  );
}
