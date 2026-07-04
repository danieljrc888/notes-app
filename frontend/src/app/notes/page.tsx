"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import { filterNotes, type Filter } from "@/lib/filtering";
import { moveNote } from "@/lib/ordering";
import type { Category, Note } from "@/lib/types";
import NoteCard from "@/components/NoteCard";
import Sidebar from "@/components/Sidebar";
import DragGhost from "@/components/DragGhost";
import { PlusIcon } from "@/components/icons";
import styles from "./page.module.css";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function sameOrder(a: Note[], b: Note[]) {
  if (a.length !== b.length) return false;
  return a.every((note, i) => note.id === b[i].id);
}

export default function NotesPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filter, setFilter] = useState<Filter>("All");
  const [draggingId, setDraggingId] = useState<number | null>(null);
  // While dragging, the reordered projection of `notes` shown live in the grid.
  const [previewNotes, setPreviewNotes] = useState<Note[] | null>(null);

  const cardEls = useRef(new Map<number, HTMLElement>());
  const prevRects = useRef(new Map<number, DOMRect>());

  // FLIP: when the order changes, animate each card from its old box to the new one.
  useIsoLayoutEffect(() => {
    const next = new Map<number, DOMRect>();
    cardEls.current.forEach((el, id) => next.set(id, el.getBoundingClientRect()));
    const prev = prevRects.current;
    const sameSet =
      next.size === prev.size && [...next.keys()].every((id) => prev.has(id));
    if (sameSet) {
      next.forEach((rect, id) => {
        const old = prev.get(id);
        const el = cardEls.current.get(id);
        if (!old || !el) return;
        const dx = old.left - rect.left;
        const dy = old.top - rect.top;
        if (dx === 0 && dy === 0) return;
        el.style.transition = "none";
        el.style.transform = `translate(${dx}px, ${dy}px)`;
        requestAnimationFrame(() => {
          el.style.transition = "transform 180ms ease";
          el.style.transform = "";
        });
      });
    }
    prevRects.current = next;
  });

  async function reload() {
    const [n, c] = await Promise.all([api.listNotes(), api.listCategories()]);
    setNotes(n);
    setCategories(c);
  }

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    reload().catch(() => setNotes([]));
  }, [router]);

  async function logout() {
    try {
      await api.logout();
    } catch {
      // token is cleared locally regardless
    }
    clearToken();
    router.replace("/");
  }

  async function createCategory(name: string, color: string) {
    await api.createCategory({ name, color });
    await reload();
  }

  async function updateCategory(id: number, name: string, color: string) {
    await api.updateCategory(id, { name, color });
    await reload();
  }

  async function deleteCategory(id: number) {
    try {
      await api.deleteCategory(id);
      if (filter === id) setFilter("All");
      await reload();
    } catch {
      // leave the category in place if the delete fails
    }
  }

  function endDrag() {
    setDraggingId(null);
    setPreviewNotes(null);
  }

  // Recompute the projected order from the committed notes as the cursor moves.
  function dragOverCard(targetId: number, before: boolean) {
    if (draggingId === null || draggingId === targetId || !notes) return;
    const next = moveNote(notes, draggingId, targetId, before);
    setPreviewNotes((prev) => (prev && sameOrder(prev, next) ? prev : next));
  }

  async function dropReorder() {
    const next = previewNotes;
    endDrag();
    if (!next || !notes || sameOrder(next, notes)) return;
    setNotes(next);
    try {
      await api.reorderNotes(next.map((n) => n.id));
    } catch {
      reload().catch(() => {});
    }
  }

  async function moveNoteToCategory(categoryId: number) {
    const id = draggingId;
    endDrag();
    if (id === null || !notes) return;
    const note = notes.find((n) => n.id === id);
    if (!note || note.category === categoryId) return;
    const category = categories.find((c) => c.id === categoryId);
    setNotes(
      notes.map((n) =>
        n.id === id
          ? {
              ...n,
              category: categoryId,
              category_name: category?.name ?? n.category_name,
              category_color: category?.color ?? n.category_color,
            }
          : n,
      ),
    );
    try {
      await api.updateNote(id, { category: categoryId });
    } catch {
      reload().catch(() => {});
    }
  }

  const source = previewNotes ?? notes;
  const visible = source ? filterNotes(source, filter) : [];
  const draggedNote =
    draggingId !== null ? (notes?.find((n) => n.id === draggingId) ?? null) : null;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button type="button" className={styles.logout} onClick={logout}>
          Log out
        </button>
        <button className={styles.newNote} onClick={() => router.push("/notes/new")}>
          <PlusIcon />
          <span className={styles.newNoteLabel}>New Note</span>
        </button>
      </div>
      <div className={styles.body}>
        <Sidebar
          categories={categories}
          notes={notes ?? []}
          filter={filter}
          onFilterChange={setFilter}
          onCreate={createCategory}
          onUpdate={updateCategory}
          onDelete={deleteCategory}
          dragActive={draggingId !== null}
          onDropNote={moveNoteToCategory}
        />
        <div className={styles.gridArea}>
          {notes !== null && visible.length === 0 && (
            <div className={styles.empty}>
              <Image src="/assets/note-art.png" alt="" width={500} height={499} className={styles.emptyArt} />
              <span className={styles.emptyText}>
                I&apos;m just here waiting for your charming notes...
              </span>
            </div>
          )}
          {visible.length > 0 && (
            <div className={styles.masonry}>
              {visible.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onClick={() => router.push(`/notes/${note.id}`)}
                  draggable
                  dragging={draggingId === note.id}
                  setCardRef={(el) => {
                    if (el) cardEls.current.set(note.id, el);
                    else cardEls.current.delete(note.id);
                  }}
                  onDragStart={() => setDraggingId(note.id)}
                  onDragEnd={endDrag}
                  onDragOverCard={(before) => dragOverCard(note.id, before)}
                  onDropCard={dropReorder}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      {draggedNote && <DragGhost note={draggedNote} />}
    </div>
  );
}
