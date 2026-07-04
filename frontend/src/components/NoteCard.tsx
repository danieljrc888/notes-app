"use client";

import type { Note } from "@/lib/types";
import { fillFromColor } from "@/lib/categories";
import { friendlyDate } from "@/lib/dates";
import NoteBody from "./NoteBody";
import styles from "./NoteCard.module.css";

// Transparent 1x1 image so the native drag ghost is hidden — DragGhost draws its own.
let blankDragImage: HTMLImageElement | null = null;
function transparentDragImage() {
  if (!blankDragImage) {
    blankDragImage = new Image();
    blankDragImage.src =
      "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  }
  return blankDragImage;
}

interface Props {
  note: Note;
  onClick: () => void;
  draggable?: boolean;
  dragging?: boolean;
  setCardRef?: (el: HTMLElement | null) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onDragOverCard?: (before: boolean) => void;
  onDropCard?: () => void;
}

export default function NoteCard({
  note,
  onClick,
  draggable = false,
  dragging = false,
  setCardRef,
  onDragStart,
  onDragEnd,
  onDragOverCard,
  onDropCard,
}: Props) {
  const color = note.category_color;
  const className = [styles.card, dragging && styles.dragging].filter(Boolean).join(" ");

  return (
    <div
      ref={setCardRef}
      className={className}
      style={{
        background: fillFromColor(color),
        boxShadow: `inset 0 0 0 3px ${color}, 1px 1px 2px 0 rgba(0,0,0,0.25)`,
      }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={`Open note: ${note.title || "Untitled"}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setDragImage(transparentDragImage(), 0, 0);
        onDragStart?.();
      }}
      onDragEnd={() => onDragEnd?.()}
      onDragOver={(e) => {
        if (!onDragOverCard) return;
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        onDragOverCard(e.clientY < rect.top + rect.height / 2);
      }}
      onDrop={(e) => {
        if (!onDropCard) return;
        e.preventDefault();
        onDropCard();
      }}
    >
      <div className={styles.meta}>
        <span className={styles.date}>{friendlyDate(note.created_at)}</span>
        <span className={styles.category}>{note.category_name}</span>
      </div>
      <span className={styles.title}>{note.title || "Untitled"}</span>
      <div className={styles.body}>
        <NoteBody text={note.body} />
      </div>
    </div>
  );
}
