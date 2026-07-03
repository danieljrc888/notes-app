"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import { filterNotes, type Filter } from "@/lib/filtering";
import type { Category, Note } from "@/lib/types";
import NoteCard from "@/components/NoteCard";
import Sidebar from "@/components/Sidebar";
import { PlusIcon } from "@/components/icons";
import styles from "./page.module.css";

export default function NotesPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filter, setFilter] = useState<Filter>("All");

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

  const visible = notes ? filterNotes(notes, filter) : [];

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
                <NoteCard key={note.id} note={note} onClick={() => router.push(`/notes/${note.id}`)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
