"use client";

import { useEffect, useRef } from "react";
import type { Note } from "@/lib/types";
import { fillFromColor } from "@/lib/categories";
import styles from "./DragGhost.module.css";

// Distance (px) from the sidebar's right edge where the ghost starts shrinking.
const SHRINK_START = 260;
const MIN_SCALE = 0.45;

// A custom drag preview that follows the cursor and shrinks as it nears the
// sidebar categories — the native HTML5 drag image can't be resized mid-drag.
export default function DragGhost({ note }: { note: Note }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sidebar = document.querySelector("[data-sidebar]");
    function onDragOver(e: DragEvent) {
      const el = ref.current;
      if (!el) return;
      el.style.opacity = "1";
      el.style.left = `${e.clientX}px`;
      el.style.top = `${e.clientY}px`;
      let scale = 1;
      if (sidebar) {
        const distance = e.clientX - sidebar.getBoundingClientRect().right;
        scale =
          distance >= SHRINK_START
            ? 1
            : distance <= 0
              ? MIN_SCALE
              : MIN_SCALE + (1 - MIN_SCALE) * (distance / SHRINK_START);
      }
      el.style.transform = `translate(8px, 8px) scale(${scale})`;
    }
    document.addEventListener("dragover", onDragOver);
    return () => document.removeEventListener("dragover", onDragOver);
  }, []);

  const color = note.category_color;
  return (
    <div
      ref={ref}
      className={styles.ghost}
      style={{
        background: fillFromColor(color),
        boxShadow: `inset 0 0 0 3px ${color}, 1px 2px 8px rgba(0,0,0,0.3)`,
      }}
    >
      <span className={styles.meta}>{note.category_name}</span>
      <span className={styles.title}>{note.title || "Untitled"}</span>
    </div>
  );
}
