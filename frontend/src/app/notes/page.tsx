"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import { filterNotes, type Filter } from "@/lib/filtering";
import { dropTarget, moveNote } from "@/lib/ordering";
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

interface LayoutBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  tx: number;
  ty: number;
}

// Bounding box with any in-flight transform (FLIP/entrance) cancelled, so geometry
// always reflects the card's settled layout position, never a mid-animation one.
function layoutBox(el: HTMLElement): LayoutBox {
  const r = el.getBoundingClientRect();
  const t = getComputedStyle(el).transform;
  const m = t && t !== "none" ? new DOMMatrixReadOnly(t) : null;
  const tx = m ? m.m41 : 0;
  const ty = m ? m.m42 : 0;
  return { left: r.left - tx, right: r.right - tx, top: r.top - ty, bottom: r.bottom - ty, tx, ty };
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
  const prevRects = useRef(new Map<number, LayoutBox>());
  // Last cursor Y and travel direction, used to pick the insertion edge.
  const lastPointerY = useRef<number | null>(null);
  const lastDir = useRef(0);

  // FLIP: when the order changes, animate each card from its old box to the new one.
  useIsoLayoutEffect(() => {
    const next = new Map<number, LayoutBox>();
    cardEls.current.forEach((el, id) => next.set(id, layoutBox(el)));
    const prev = prevRects.current;
    const sameSet =
      next.size === prev.size && [...next.keys()].every((id) => prev.has(id));
    if (sameSet) {
      next.forEach((box, id) => {
        const old = prev.get(id);
        const el = cardEls.current.get(id);
        if (!old || !el) return;
        if (old.left === box.left && old.top === box.top) return;
        // Offset by the in-flight transform so an interrupted FLIP continues from where it looks now.
        const dx = old.left - box.left + box.tx;
        const dy = old.top - box.top + box.ty;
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
    lastPointerY.current = null;
    lastDir.current = 0;
  }

  // Project the reordered grid from the pointer as it moves anywhere over the
  // masonry. Targeting is pure geometry against the *other* cards, so the dragged
  // card's own footprint never blocks a move (the old dead zone), and it's immune
  // to which element the browser hit-tests mid-animation.
  function dragOverGrid(e: React.DragEvent) {
    if (draggingId === null || !notes) return;
    e.preventDefault();
    const y = e.clientY;
    const prevY = lastPointerY.current;
    if (prevY === null || Math.abs(y - prevY) > 4) {
      if (prevY !== null) lastDir.current = y - prevY;
      lastPointerY.current = y;
    }
    const base = previewNotes ?? notes;
    const boxes = filterNotes(base, filter)
      .filter((n) => n.id !== draggingId)
      .map((n) => {
        const el = cardEls.current.get(n.id);
        if (!el) return null;
        const b = layoutBox(el);
        return { id: n.id, left: b.left, right: b.right, top: b.top, bottom: b.bottom };
      })
      .filter((b): b is NonNullable<typeof b> => b !== null);
    const t = dropTarget(boxes, { x: e.clientX, y }, lastDir.current);
    if (!t) return;
    const next = moveNote(base, draggingId, t.targetId, t.before);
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
            <div className={styles.masonry} onDragOver={dragOverGrid} onDrop={dropReorder}>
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
