"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import { filterNotes, type Filter } from "@/lib/filtering";
import type { Note } from "@/lib/types";
import NoteCard from "@/components/NoteCard";
import Sidebar from "@/components/Sidebar";
import { PlusIcon } from "@/components/icons";
import styles from "./page.module.css";

export default function NotesPage() {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [filter, setFilter] = useState<Filter>("All");

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    api
      .listNotes()
      .then(setNotes)
      .catch(() => setNotes([]));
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
        <Sidebar notes={notes ?? []} filter={filter} onFilterChange={setFilter} />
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
