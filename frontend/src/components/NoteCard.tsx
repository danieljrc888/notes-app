"use client";

import type { Note } from "@/lib/types";
import { fillFromColor } from "@/lib/categories";
import { friendlyDate } from "@/lib/dates";
import NoteBody from "./NoteBody";
import styles from "./NoteCard.module.css";

export default function NoteCard({ note, onClick }: { note: Note; onClick: () => void }) {
  const color = note.category_color;
  return (
    <div
      className={styles.card}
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
