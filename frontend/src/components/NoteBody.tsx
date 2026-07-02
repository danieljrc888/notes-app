import styles from "./NoteBody.module.css";

type Block = { kind: "bullets"; items: string[] } | { kind: "line"; text: string };

// Consecutive "- " lines group into a <ul>; other non-empty lines are plain divs.
export function bodyBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const line of String(text ?? "").split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("- ")) {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "bullets") last.items.push(trimmed.slice(2));
      else blocks.push({ kind: "bullets", items: [trimmed.slice(2)] });
    } else if (trimmed) {
      blocks.push({ kind: "line", text: line });
    } else if (blocks[blocks.length - 1]?.kind === "bullets") {
      blocks.push({ kind: "line", text: "" });
    }
  }
  return blocks.filter((b) => b.kind === "bullets" || b.text);
}

export default function NoteBody({ text }: { text: string }) {
  return (
    <div className={styles.blocks}>
      {bodyBlocks(text).map((block, i) =>
        block.kind === "bullets" ? (
          <ul key={i} className={styles.bullets}>
            {block.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ) : (
          <div key={i}>{block.text}</div>
        ),
      )}
    </div>
  );
}
