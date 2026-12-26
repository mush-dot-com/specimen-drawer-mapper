import { mapDrawer, type Item, type Slot, type DrawerReport } from "specimen-drawer-mapper";
const slots = [{ boxId: "A", row: 1, column: 1 }] as const satisfies readonly Slot[];
const items = [{ id: "DEMO-001", position: slots[0] }, { id: "DEMO-002", position: null }] as const satisfies readonly Item[];
const report: DrawerReport = mapDrawer(slots, items);
for (const conflict of report.conflicts) {
  if (conflict.code === "SLOT_COLLISION") { const first = conflict.items[0]; if (first) { const id: string | null = first.id; void id; } }
  else if (conflict.code === "DUPLICATE_SLOT") { const first = conflict.inputRows[0]; if (first !== undefined) { const row: number = first; void row; } }
  else { const first = conflict.entries[0]; if (first) { const state: "occupied" | "outside" | "unplaced" | "invalid" = first.state; void state; } }
}
// @ts-expect-error exact string identifier required
mapDrawer(slots, [{ id: 1, position: null }]);
// @ts-expect-error coordinate is numeric, not an OCR string
mapDrawer([{ boxId: "A", row: "1", column: 1 }], []);
