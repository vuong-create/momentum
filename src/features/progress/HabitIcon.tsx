import { findHabitIcon } from "./habitIconCatalog";

export default function HabitIcon({ id, size = 20 }: { id?: string | null; size?: number }) {
  const Glyph = findHabitIcon(id)?.glyph;
  return Glyph ? <Glyph size={size} strokeWidth={1.8} aria-hidden="true" focusable="false" /> : null;
}
