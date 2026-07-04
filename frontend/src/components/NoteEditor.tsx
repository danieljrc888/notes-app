"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { DEFAULT_CATEGORY_COLOR, fillFromColor } from "@/lib/categories";
import { friendlyDate, friendlyTime } from "@/lib/dates";
import type { Category, Note } from "@/lib/types";
import CategoryDot from "./CategoryDot";
import CategoryDialog from "./CategoryDialog";
import ConfirmDialog from "./ConfirmDialog";
import { ChevronDownIcon, CloseIcon, PlusIcon, TrashIcon } from "./icons";
import styles from "./NoteEditor.module.css";

const AUTOSAVE_DELAY = 700;

export default function NoteEditor({ noteId }: { noteId?: string }) {
  const router = useRouter();
  const [note, setNote] = useState<Note | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // The save loop runs outside render, so it reads the latest values through refs.
  const noteRef = useRef<Note | null>(null);
  // What we last sent to the server — NOT the echoed response. The server may
  // normalize a field (e.g. trim whitespace), so comparing the live form against
  // the echo could report "dirty" forever and spin the save loop. Comparing
  // against what we actually sent settles as soon as the user stops editing.
  const savedRef = useRef<{ title: string; body: string; category: number } | null>(null);
  const valuesRef = useRef({ title, body, category });
  valuesRef.current = { title, body, category };
  const loopRef = useRef<Promise<void> | null>(null);
  const mountedRef = useRef(true);
  // Reset to true on every mount. A bare `() => () => (mountedRef.current = false)`
  // leaves the ref stuck false after React (StrictMode / client-nav) remounts the
  // component: the cleanup fires but the second setup never restores true, so the
  // post-save setState calls get skipped and the UI freezes on "Saving…".
  useEffect(() => {
    mountedRef.current = true;
    return () => void (mountedRef.current = false);
  }, []);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const cats = await api.listCategories();
        if (cancelled) return;
        setCategories(cats);
        if (noteId === undefined) {
          const def = cats.find((c) => c.is_default) ?? cats[0];
          setCategory(def ? def.id : 0);
        } else {
          const n = await api.getNote(noteId);
          if (cancelled) return;
          setNote(n);
          noteRef.current = n;
          savedRef.current = { title: n.title, body: n.body, category: n.category };
          setTitle(n.title);
          setBody(n.body);
          setCategory(n.category);
        }
        setReady(true);
      } catch {
        if (!cancelled) router.replace("/notes");
      }
    })();
    return () => void (cancelled = true);
  }, [noteId, router]);

  const isDirty = useCallback(() => {
    const { title: t, body: b, category: c } = valuesRef.current;
    const saved = savedRef.current;
    if (noteRef.current === null) return Boolean(t.trim() || b.trim());
    return !saved || saved.title !== t || saved.body !== b || saved.category !== c;
  }, []);

  const saveOnce = useCallback(async (): Promise<boolean> => {
    const { title: t, body: b, category: c } = valuesRef.current;
    const current = noteRef.current;
    if (mountedRef.current) {
      setSaving(true);
      setError("");
    }
    try {
      const saved =
        current === null
          ? await api.createNote({ title: t, body: b, category: c })
          : await api.updateNote(current.id, { title: t, body: b, category: c });
      noteRef.current = saved;
      // Record what we sent, so a server-normalized echo can't keep isDirty() true.
      savedRef.current = { title: t, body: b, category: c };
      if (mountedRef.current) setNote(saved);
      return true;
    } catch (err) {
      if (mountedRef.current) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Couldn't save your note. We'll keep trying as you type.",
        );
      }
      return false;
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  }, []);

  // Coalesces overlapping saves into one loop that drains every edit made while it runs.
  const flushSave = useCallback((): Promise<void> => {
    if (loopRef.current) return loopRef.current;
    const loop = (async () => {
      while (isDirty()) {
        const ok = await saveOnce();
        if (!ok) break; // stop until the next edit; keeps a failing request from spinning
      }
    })();
    loopRef.current = loop;
    void loop.finally(() => {
      if (loopRef.current === loop) loopRef.current = null;
    });
    return loop;
  }, [isDirty, saveOnce]);

  // Debounced autosave: fires once typing/category changes settle.
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => void flushSave(), AUTOSAVE_DELAY);
    return () => clearTimeout(timer);
  }, [title, body, category, ready, flushSave]);

  async function close() {
    await flushSave();
    if (isDirty()) return; // a save failed; stay open with the error shown
    router.push("/notes");
  }

  async function deleteNote() {
    const id = noteRef.current?.id ?? noteId;
    if (id === undefined) {
      router.push("/notes");
      return;
    }
    setError("");
    try {
      await api.deleteNote(id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't delete your note. Try again.");
      return;
    }
    router.push("/notes");
  }

  async function createCategory(name: string, color: string) {
    const created = await api.createCategory({ name, color });
    setCategories((prev) => [...prev, created]);
    setCategory(created.id);
  }

  if (!ready) return <div className={styles.page} />;

  const current = categories.find((c) => c.id === category);
  const color = current?.color ?? DEFAULT_CATEGORY_COLOR;
  const persisted = note !== null;

  // Show "Saving…" from the first unsaved keystroke through the actual request,
  // not just the in-flight moment — otherwise a fast save flickers by unseen.
  // isDirty() is already false for a pristine new note, so this stays "New Note".
  const unsaved = saving || isDirty();

  let metaText: string;
  if (unsaved) metaText = "Saving…";
  else if (note)
    metaText = `Last Edited: ${friendlyDate(note.updated_at)} at ${friendlyTime(note.updated_at)}`;
  else metaText = "New Note";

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
            <CategoryDot color={color} />
            <span className={styles.dropdownLabel}>{current?.name ?? "Category"}</span>
            <ChevronDownIcon />
          </button>
          {dropdownOpen && (
            <div className={styles.menu} role="menu">
              {categories.map((cat) => (
                <button
                  type="button"
                  role="menuitem"
                  key={cat.id}
                  className={styles.menuRow}
                  onClick={() => {
                    setCategory(cat.id);
                    setDropdownOpen(false);
                  }}
                >
                  <CategoryDot color={cat.color} />
                  <span className={styles.menuName}>{cat.name}</span>
                </button>
              ))}
              <button
                type="button"
                className={styles.newCatRow}
                onClick={() => {
                  setDropdownOpen(false);
                  setNewCatOpen(true);
                }}
              >
                <PlusIcon />
                <span className={styles.menuName}>New category</span>
              </button>
            </div>
          )}
        </div>
        <div className={styles.actions}>
          {persisted && (
            <button
              className={styles.iconButton}
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete note"
            >
              <TrashIcon />
            </button>
          )}
          <button className={styles.iconButton} onClick={close} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
      </div>
      <div
        className={styles.card}
        style={{
          background: fillFromColor(color),
          boxShadow: `inset 0 0 0 3px ${color}, 1px 1px 2px 0 rgba(0,0,0,0.25)`,
        }}
      >
        <span className={styles.metaLine}>
          {error ? (
            <span className={styles.error}>{error}</span>
          ) : (
            <span className={unsaved ? styles.saving : undefined}>{metaText}</span>
          )}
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
      {newCatOpen && (
        <CategoryDialog
          title="New category"
          submitLabel="Create"
          onSubmit={createCategory}
          onClose={() => setNewCatOpen(false)}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          title="Delete this note?"
          message="This can't be undone."
          confirmLabel="Delete"
          onConfirm={() => {
            setConfirmDelete(false);
            void deleteNote();
          }}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}
