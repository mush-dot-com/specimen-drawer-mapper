// An offline preview: never create a slot or assign a specimen to one.
const record = value => {
  if (value === null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};
const exactId = value => typeof value === "string" && value.trim().length > 0;
const key = s => JSON.stringify([s.boxId, s.row, s.column]);
const copy = s => ({ boxId: s.boxId, row: s.row, column: s.column });

function readSlot(value, report, path = "") {
  if (!record(value)) { report("INVALID_SLOT", path ? path.slice(0, -1) : "$"); return null; }
  let valid = true;
  for (const [field, predicate, code] of [
    ["boxId", exactId, "INVALID_BOX_ID"],
    ["row", Number.isSafeInteger, "INVALID_ROW"],
    ["column", Number.isSafeInteger, "INVALID_COLUMN"],
  ]) {
    if (!predicate(value[field])) { report(code, path + field); valid = false; }
  }
  return valid ? copy(value) : null;
}

/**
 * Inspect JSON-like input rows in source order. Invalid rows do not stop the batch.
 * All output values are detached from input. See index.d.ts for the public contract.
 */
export function mapDrawer(slots, items) {
  if (!Array.isArray(slots) || !Array.isArray(items)) throw new TypeError("slots and items must be arrays");
  const result = { occupied: [], free: [], conflicts: [], outside: [], unplaced: [], issues: [] };
  const cells = new Map(), boxes = new Set(), byId = new Map();
  const issue = (source, inputRow) => (code, field) => result.issues.push({ source, inputRow, field, code });

  for (let i = 0; i < slots.length; i++) {
    const report = issue("slots", i + 1), slot = readSlot(slots[i], report);
    if (!slot) continue;
    if (slot.row < 1 || slot.column < 1) {
      if (slot.row < 1) report("NONPOSITIVE_INDEX", "row");
      if (slot.column < 1) report("NONPOSITIVE_INDEX", "column");
      continue;
    }
    const k = key(slot), known = cells.get(k);
    if (known) {
      known.definitionRows.push(i + 1);
      report("DUPLICATE_SLOT", "$");
    } else {
      cells.set(k, { slot, definitionRows: [i + 1], items: [] });
      boxes.add(slot.boxId);
    }
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i], inputRow = i + 1, report = issue("items", inputRow);
    if (!record(item)) { report("INVALID_ITEM", "$"); continue; }
    const id = exactId(item.id) ? item.id : null;
    if (id === null) report("INVALID_ITEM_ID", "id");
    let ref;
    if (id !== null) {
      if (!byId.has(id)) byId.set(id, []);
      ref = { inputRow, position: null, state: "invalid" };
      byId.get(id).push(ref);
    }
    if (item.position === null) {
      if (ref) { ref.state = "unplaced"; result.unplaced.push({ id, inputRow }); }
      continue;
    }
    const slot = readSlot(item.position, report, "position.");
    if (!slot) continue;
    if (ref) ref.position = copy(slot);
    const cell = cells.get(key(slot));
    if (!cell) {
      const reason = slot.row < 1 || slot.column < 1 ? "NONPOSITIVE_INDEX"
        : !boxes.has(slot.boxId) ? "UNKNOWN_BOX" : "UNAVAILABLE_SLOT";
      result.outside.push({ id, inputRow, position: slot, reason });
      report(reason, reason === "UNKNOWN_BOX" ? "position.boxId" : "position");
      if (ref) ref.state = "outside";
    } else {
      // Even without a valid identity, this explicit placement is not a free cell.
      cell.items.push({ id, inputRow });
      if (ref) ref.state = "occupied";
    }
  }

  for (const { slot, definitionRows, items: at } of cells.values()) {
    if (definitionRows.length > 1) {
      result.conflicts.push({ code: "DUPLICATE_SLOT", position: copy(slot), inputRows: definitionRows });
    }
    if (at.length) {
      result.occupied.push({ position: copy(slot), items: at });
      if (at.length > 1) {
        result.conflicts.push({ code: "SLOT_COLLISION", position: copy(slot), items: at.map(x => ({ ...x })) });
      }
    } else {
      result.free.push(copy(slot));
    }
  }
  for (const [id, refs] of byId) {
    if (refs.length < 2) continue;
    const positions = new Set(refs.filter(r => r.position !== null).map(r => key(r.position)));
    result.conflicts.push({ code: positions.size > 1 ? "ID_MULTIPLE_POSITIONS" : "DUPLICATE_ITEM_ID", id, entries: refs });
  }
  return result;
}
