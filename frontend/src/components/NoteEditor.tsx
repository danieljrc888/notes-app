"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { CATEGORIES, colorOf, fillOf, DEFAULT_CATEGORY, type CategoryName } from "@/lib/categories";
import { friendlyDate, friendlyTime } from "@/lib/dates";
import type { Note } from "@/lib/types";
import CategoryDot from "./CategoryDot";
import { ChevronDownIcon, CloseIcon, TrashIcon } from "./icons";
import styles from "./NoteEditor.module.css";

export default function NoteEditor({ noteId }: { noteId?: string }) {
  const router = useRouter();
  const isNew = noteId === undefined;
  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<CategoryName>(DEFAULT_CATEGORY);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [ready, setReady] = useState(isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    if (noteId === undefined) return;
    api
      .getNote(noteId)
      .then((n) => {
        setNote(n);
        setTitle(n.title);
        setBody(n.body);
        setCategory(n.category);
        setReady(true);
      })
      .catch(() => router.replace("/notes"));
  }, [noteId, router]);

  // X saves and closes; new notes are only created when title or body is non-blank.
  async function closeEditor() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (isNew) {
        if (title.trim() || body.trim()) {
          await api.createNote({ title: title.trim() ? title : "Untitled", body, category });
        }
      } else {
        await api.updateNote(noteId, { title, body, category });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save your note. Try again.");
      setBusy(false);
      return;
    }
    router.push("/notes");
  }

  async function deleteNote() {
    if (busy || noteId === undefined) return;
    setBusy(true);
    setError("");
    try {
      await api.deleteNote(noteId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete your note. Try again.");
      setBusy(false);
      return;
    }
    router.push("/notes");
  }

  if (!ready) return <div className={styles.page} />;

  const metaText = isNew
    ? "New Note"
    : note
      ? `Last Edited: ${friendlyDate(note.updated_at)} at ${friendlyTime(note.updated_at)}`
      : "";

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <div className={styles.dropdownWrap}>
          <button
            type="button"
            className={styles.dropdownButton}
            onClick={() => setDropdownOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={dropdownOpen}
          >
            <CategoryDot color={colorOf(category)} />
            <span className={styles.dropdownLabel}>{category}</span>
            <ChevronDownIcon />
          </button>
          {dropdownOpen && (
            <div className={styles.menu} role="menu">
              {CATEGORIES.map((cat) => (
                <button
                  type="button"
                  role="menuitem"
                  key={cat.name}
                  className={styles.menuRow}
                  onClick={() => {
                    setCategory(cat.name);
                    setDropdownOpen(false);
                  }}
                >
                  <CategoryDot color={cat.color} />
                  <span className={styles.menuName}>{cat.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={styles.actions}>
          {!isNew && (
            <button className={styles.iconButton} onClick={deleteNote} aria-label="Delete note">
              <TrashIcon />
            </button>
          )}
          <button className={styles.iconButton} onClick={closeEditor} aria-label="Save and close">
            <CloseIcon />
          </button>
        </div>
      </div>
      <div
        className={styles.card}
        style={{
          background: fillOf(category),
          boxShadow: `inset 0 0 0 3px ${colorOf(category)}, 1px 1px 2px 0 rgba(0,0,0,0.25)`,
        }}
      >
        <span className={styles.metaLine}>
          {error ? <span className={styles.error}>{error}</span> : metaText}
        </span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note Title"
          className={styles.titleInput}
          maxLength={255}
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Pour your heart out..."
          className={styles.bodyInput}
        />
      </div>
    </div>
  );
}
