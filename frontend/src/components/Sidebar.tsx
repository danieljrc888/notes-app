"use client";

import type { Note } from "@/lib/types";
import { sidebarCategories, type Filter } from "@/lib/filtering";
import CategoryDot from "./CategoryDot";
import styles from "./Sidebar.module.css";

interface Props {
  notes: Note[];
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
}

export default function Sidebar({ notes, filter, onFilterChange }: Props) {
  return (
    <div className={styles.sidebar}>
      <button type="button" className={styles.row} onClick={() => onFilterChange("All")}>
        <span className={filter === "All" ? styles.nameActive : styles.name}>All Categories</span>
      </button>
      {sidebarCategories(notes).map((cat) => (
        <button
          type="button"
          key={cat.name}
          className={styles.catRow}
          onClick={() => onFilterChange(cat.name)}
        >
          <CategoryDot color={cat.color} />
          <span className={filter === cat.name ? styles.nameActive : styles.name}>{cat.name}</span>
          <span className={styles.count}>{cat.count}</span>
        </button>
      ))}
    </div>
  );
}
