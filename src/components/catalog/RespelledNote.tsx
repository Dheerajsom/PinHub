import type { Respelled } from "@/lib/search-words";

/** Says when the list answers a corrected word, so it never passes for what was typed. */
export function RespelledNote({ changes }: Pick<Respelled, "changes">) {
  if (!changes.length) return null;
  return (
    <p role="status" className="ph-respelled">
      {changes.map(({ typed, read }) => (
        <span key={typed}>
          No board matches “{typed}”. Showing <strong>{read}</strong>.{" "}
        </span>
      ))}
    </p>
  );
}
