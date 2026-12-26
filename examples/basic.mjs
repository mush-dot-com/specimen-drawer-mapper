import assert from "node:assert/strict";
import { mapDrawer } from "specimen-drawer-mapper";

const at = (boxId, row, column) => ({ boxId, row, column });
const slots = [at("A", 1, 1), at("A", 1, 2), at("A", 2, 1), at("A", 2, 2), at("B", 1, 1)];
const items = [
  { id: "DEMO-001", position: at("A", 1, 1) },
  { id: "DEMO-002", position: at("A", 1, 1) },
  { id: "DEMO-001", position: at("B", 1, 1) }, // Conflicting location; neither wins.
  { id: "DEMO-003", position: null },          // Declared unplaced, not assigned.
  { id: "DEMO-004", position: at("B", 1, 2) }, // No such slot in B.
];
const report = mapDrawer(slots, items);
assert.equal(report.free.length, 3);
assert.deepEqual(report.conflicts.map(c => c.code), ["SLOT_COLLISION", "ID_MULTIPLE_POSITIONS"]);
assert.deepEqual(report.unplaced, [{ id: "DEMO-003", inputRow: 4 }]);
assert.equal(report.outside[0].reason, "UNAVAILABLE_SLOT");
console.log(JSON.stringify(report, null, 2));
