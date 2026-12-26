/** Physical slot address. IDs are literal; row and column are safe integers starting at one. */
export interface Slot { readonly boxId: string; readonly row: number; readonly column: number; }
export interface Item { readonly id: string; readonly position: Slot | null; }
export interface Occupant { id: string | null; inputRow: number; }
export interface AssignedCell { position: Slot; items: Occupant[]; }
export type OutsideReason = "NONPOSITIVE_INDEX" | "UNKNOWN_BOX" | "UNAVAILABLE_SLOT";
export interface Outside extends Occupant { position: Slot; reason: OutsideReason; }
export interface Entry { inputRow: number; position: Slot | null; state: "occupied" | "outside" | "unplaced" | "invalid"; }
export type Conflict =
  | { code: "DUPLICATE_SLOT"; position: Slot; inputRows: number[] }
  | { code: "SLOT_COLLISION"; position: Slot; items: Occupant[] }
  | { code: "ID_MULTIPLE_POSITIONS" | "DUPLICATE_ITEM_ID"; id: string; entries: Entry[] };
export type IssueCode = OutsideReason | "INVALID_SLOT" | "INVALID_BOX_ID" | "INVALID_ROW" | "INVALID_COLUMN" | "INVALID_ITEM" | "INVALID_ITEM_ID" | "DUPLICATE_SLOT";
export interface Issue { source: "slots" | "items"; inputRow: number; field: string; code: IssueCode; }
export interface DrawerReport {
  occupied: AssignedCell[];
  free: Slot[];
  conflicts: Conflict[];
  outside: Outside[];
  unplaced: { id: string; inputRow: number }[];
  issues: Issue[];
}
/** Throws TypeError if either top-level argument is not an array. Invalid individual rows are diagnosed. */
export declare function mapDrawer(slots: readonly Slot[], items: readonly Item[]): DrawerReport;
