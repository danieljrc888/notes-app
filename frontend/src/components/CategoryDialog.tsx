"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api";
import { CATEGORY_PALETTE, DEFAULT_CATEGORY_COLOR } from "@/lib/categories";
import styles from "./CategoryDialog.module.css";

interface Props {
  title: string;
  submitLabel: string;
  initialName?: string;
  initialColor?: string;
  onSubmit: (name: string, color: string) => Promise<void>;
  onClose: () => void;
}

export default function CategoryDialog({
  title,
  submitLabel,
  initialName = "",
  initialColor = DEFAULT_CATEGORY_COLOR,
  onSubmit,
  onClose,
}: Props) {
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) {
      setError("Give your category a name.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSubmit(name.trim(), color);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <form className={styles.card} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2 className={styles.title}>{title}</h2>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category name"
          className={styles.input}
          maxLength={50}
        />
        <div className={styles.swatches} role="radiogroup" aria-label="Category color">
          {CATEGORY_PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === color}
              aria-label={`Color ${c}`}
              className={c === color ? styles.swatchActive : styles.swatch}
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
        {error && <span className={styles.error}>{error}</span>}
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={styles.submit} disabled={busy}>
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
