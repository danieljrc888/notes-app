"use client";

import { useState } from "react";
import type { Category, Note } from "@/lib/types";
import { sidebarCategories, type Filter } from "@/lib/filtering";
import CategoryDot from "./CategoryDot";
import CategoryDialog from "./CategoryDialog";
import ConfirmDialog from "./ConfirmDialog";
import { PencilIcon, PlusIcon, TrashIcon } from "./icons";
import styles from "./Sidebar.module.css";

interface Props {
  categories: Category[];
  notes: Note[];
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
  onCreate: (name: string, color: string) => Promise<void>;
  onUpdate: (id: number, name: string, color: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

type Dialog =
  | { mode: "new" }
  | { mode: "edit"; category: Category }
  | { mode: "delete"; category: Category };

export default function Sidebar({
  categories,
  notes,
  filter,
  onFilterChange,
  onCreate,
  onUpdate,
  onDelete,
}: Props) {
  const [dialog, setDialog] = useState<Dialog | null>(null);

  return (
    <div className={styles.sidebar}>
      <button type="button" className={styles.row} onClick={() => onFilterChange("All")}>
        <span className={filter === "All" ? styles.nameActive : styles.name}>All Categories</span>
      </button>

      {sidebarCategories(categories, notes).map((cat) => (
        <div key={cat.id} className={styles.catRow}>
          <button
            type="button"
            className={styles.filterButton}
            onClick={() => onFilterChange(cat.id)}
          >
            <CategoryDot color={cat.color} />
            <span className={filter === cat.id ? styles.nameActive : styles.name}>{cat.name}</span>
          </button>
          <span className={styles.count}>{cat.count}</span>
          <div className={styles.rowActions}>
            <button
              type="button"
              className={styles.actionButton}
              aria-label={`Edit ${cat.name}`}
              onClick={() => setDialog({ mode: "edit", category: cat })}
            >
              <PencilIcon />
            </button>
            {!cat.is_default && (
              <button
                type="button"
                className={styles.actionButton}
                aria-label={`Delete ${cat.name}`}
                onClick={() => setDialog({ mode: "delete", category: cat })}
              >
                <TrashIcon />
              </button>
            )}
          </div>
        </div>
      ))}

      <button type="button" className={styles.newRow} onClick={() => setDialog({ mode: "new" })}>
        <PlusIcon />
        <span className={styles.name}>New category</span>
      </button>

      {dialog?.mode === "new" && (
        <CategoryDialog
          title="New category"
          submitLabel="Create"
          onSubmit={onCreate}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.mode === "edit" && (
        <CategoryDialog
          title="Edit category"
          submitLabel="Save"
          initialName={dialog.category.name}
          initialColor={dialog.category.color}
          onSubmit={(name, color) => onUpdate(dialog.category.id, name, color)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.mode === "delete" && (
        <ConfirmDialog
          title={`Delete "${dialog.category.name}"?`}
          message="Its notes will move to your default category."
          confirmLabel="Delete"
          onConfirm={() => {
            const id = dialog.category.id;
            setDialog(null);
            void onDelete(id);
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
