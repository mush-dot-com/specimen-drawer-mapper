import test from "node:test";
import assert from "node:assert/strict";
import { mapDrawer } from "specimen-drawer-mapper";

const at = (boxId, row, column) => ({ boxId, row, column });
const item = (id, position) => ({ id, position });
const A = at("A", 1, 1), B = at("B", 1, 1);
const grid = [A, at("A", 1, 2), at("A", 2, 1), at("A", 2, 2), B];

test("two specimens share one cell; the same coordinates in box B are independent", () => {
  const r = mapDrawer(grid, [item("DEMO-001", A), item("DEMO-002", A), item("DEMO-003", B)]);
  assert.deepEqual(r.occupied, [
    { position: A, items: [{ id: "DEMO-001", inputRow: 1 }, { id: "DEMO-002", inputRow: 2 }] },
    { position: B, items: [{ id: "DEMO-003", inputRow: 3 }] },
  ]);
  assert.deepEqual(r.free, grid.slice(1, 4));
  assert.deepEqual(r.conflicts, [{ code: "SLOT_COLLISION", position: A, items: r.occupied[0].items }]);
});
test("zero row, third column and unknown box are outside, never assigned", () => {
  const p = [at("A", 0, 1), at("A", 1, 3), at("C", 1, 1)];
  const r = mapDrawer(grid, p.map((s,i) => item("S"+i,s)));
  assert.deepEqual(r.outside, p.map((position,i) => ({
    position, inputRow:i+1,id:"S"+i, reason:["NONPOSITIVE_INDEX","UNAVAILABLE_SLOT","UNKNOWN_BOX"][i] })));
  assert.deepEqual(r.free,grid);
  assert.equal(r.occupied.length,0);
});
test("holes stay unavailable; the largest safe integer does not imply a large grid", () => {
  const slots = [A, at("A",1,3), at("A",Number.MAX_SAFE_INTEGER,1)];
  const r = mapDrawer(slots,[item("01", at("A",1,2))]);
  assert.deepEqual(r.free,slots);
  assert.equal(r.outside[0].reason,"UNAVAILABLE_SLOT");
});
test("duplicate slot declaration is diagnosed and contributes capacity once", () => {
  const r=mapDrawer([A,B,{...A},A],[]);
  assert.deepEqual(r.free,[A,B]);
  assert.deepEqual(r.conflicts,[{code:"DUPLICATE_SLOT",position:A,inputRows:[1,3,4]}]);
  assert.deepEqual(r.issues.map(i => i.inputRow), [3,4]);
});
test("duplicate individual on different slots does not silently select or free one", () => {
  const r=mapDrawer([B,A], [item("01",A),item("01",B)]);
  assert.deepEqual(r.free,[]);
  assert.deepEqual(r.occupied.map(c=>c.position),[B,A]);
  assert.deepEqual(r.conflicts,[{code:"ID_MULTIPLE_POSITIONS",id:"01",entries:[
    {state:"occupied",inputRow:1,position:A},{state:"occupied",inputRow:2,position:B}]}]);
});
test("duplicate records in one cell are distinct from different locations", () => {
  const r=mapDrawer([A],[item("01",A),item("01",A),item("01",null)]);
  assert.deepEqual(r.conflicts.map(c=>c.code),["SLOT_COLLISION","DUPLICATE_ITEM_ID"]);
  assert.deepEqual(r.conflicts[1].entries.map(e=>e.state),["occupied","occupied","unplaced"]);
});
test("explicitly unplaced differs from missing, malformed or outside", () => {
  const r = mapDrawer([A],[item("ID",null),{id:"ID"},item("ID",{}),item("ID",at("A",-1,1))]);
  assert.deepEqual(r.unplaced,[{id:"ID",inputRow:1}]);
  assert.deepEqual(r.conflicts[0].entries.map(e=>e.state),["unplaced","invalid","invalid","outside"]);
  assert.deepEqual(r.outside.map(i=>i.inputRow),[4]);
  assert.deepEqual(r.free,[A]);
});
test("invalid slot rows have source, field and one-based row; later rows survive", () => {
  const r=mapDrawer([undefined,at(" ",1,1),at("A",0,-1),at("A",1.5,1),at("A",1,2**53),B],[]);
  assert.deepEqual(r.free,[B]);
  assert.deepEqual(r.issues.map(i=>[i.source,i.inputRow,i.field,i.code]),[
    ["slots",1,"$","INVALID_SLOT"],["slots",2,"boxId","INVALID_BOX_ID"],
    ["slots",3,"row","NONPOSITIVE_INDEX"],["slots",3,"column","NONPOSITIVE_INDEX"],
    ["slots",4,"row","INVALID_ROW"],["slots",5,"column","INVALID_COLUMN"]]);
});
test("bad IDs cannot match but known occupied position is never called free", () => {
  const r=mapDrawer([A,B],[item(7,A),item("　",B),null]);
  assert.deepEqual(r.free,[]);
  assert.deepEqual(r.occupied.map(c=>c.items[0].id),[null,null]);
  assert.deepEqual(r.issues.map(i=>i.code),["INVALID_ITEM_ID","INVALID_ITEM_ID","INVALID_ITEM"]);
});
test("coordinates must be safe integers; labels, float values and NaN are invalid", () => {
  const invalid = [NaN, Infinity,1.25,"1",null,2**53];
  const r=mapDrawer([A],invalid.map((v,i)=>item("I"+i,at("A",v,1))));
  assert.equal(r.outside.length,0);
  assert.deepEqual(r.issues.map(i=>i.code),invalid.map(()=>"INVALID_ROW"));
  assert.deepEqual(r.free,[A]);
});
test("image rectangles are not physical coordinates; nothing is inferred", () => {
  const r=mapDrawer([A],[{id:"test",rectangle:{x:1,y:1,width:1,height:1}}]);
  assert.deepEqual(r.occupied,[]); assert.deepEqual(r.free,[A]); assert.equal(r.issues[0].code,"INVALID_SLOT");
});
test("IDs retain case, spaces, Unicode composition and leading zeroes", () => {
  const ids=["01","1"," I ","I","i","é","e\u0301","標本","__proto__"];
  const slots=ids.map(box=>at(box,1,1));
  const r=mapDrawer(slots,ids.map((id,i)=>item(id,slots[i])));
  assert.deepEqual(r.occupied.map(c=>c.items[0].id),ids);
  assert.deepEqual(r.conflicts,[]); assert.deepEqual(r.free,[]);
});
test("box IDs with punctuation/control characters are not altered or special keys", () => {
  const boxes=['A,1,1','["A",1,1]','__proto__','a\u0000b','箱－２'];
  const slots=boxes.map(s=>at(s,2,3));
  const r=mapDrawer(slots,slots.map((s,i)=>item("t"+i,s)));
  assert.deepEqual(r.occupied.map(c=>c.position),slots); assert.deepEqual(r.conflicts,[]);
});
test("empty inputs and empty slot list do not invent boxes", () => {
  const r=mapDrawer([],[]);
  assert.ok(Object.values(r).every(a=>Array.isArray(a)&&a.length===0));
  assert.equal(mapDrawer([],[item("x",A)]).outside[0].reason,"UNKNOWN_BOX");
});
test("argument shape errors are TypeError", () => {
  for(const bad of [null,{},new Set(),2,"",undefined]) {
    assert.throws(()=>mapDrawer(bad,[]),TypeError);
    assert.throws(()=>mapDrawer([],bad),TypeError);
  }
});
test("results are reproducible and detached from original input", () => {
  const frozen=Object.freeze(at("BOX",1,1));
  const slots=Object.freeze([frozen]); const items=Object.freeze([Object.freeze(item("demo",frozen))]);
  const r=mapDrawer(slots,items);
  assert.deepEqual(r,mapDrawer(slots,items));
  r.occupied[0].position.boxId="other";
  r.occupied[0].items[0].id="new";
  assert.equal(items[0].id,"demo"); assert.equal(frozen.boxId,"BOX");
});
test("combined gap-slot, cross-box duplicate, explicit unplaced, and missing position", () => {
  const slots = [at("A",1,1), at("A",1,3), at("B",1,1)]; // A(1,2) is an intentional gap
  const r = mapDrawer(slots, [
    item("DEMO-001", at("A",1,1)),
    item("DEMO-001", at("B",1,1)),
    item("DEMO-002", at("A",1,2)),
    item("DEMO-003", null),
    { id: "DEMO-004" },
  ]);
  assert.deepEqual(r.free, [at("A",1,3)]);
  assert.deepEqual(r.unplaced, [{ id: "DEMO-003", inputRow: 4 }]);
  assert.deepEqual(r.outside, [{ id: "DEMO-002", inputRow: 3, position: at("A",1,2), reason: "UNAVAILABLE_SLOT" }]);
  assert.deepEqual(r.conflicts.map(c => c.code), ["ID_MULTIPLE_POSITIONS"]);
  assert.deepEqual(r.issues.map(i => [i.inputRow, i.code]), [[3,"UNAVAILABLE_SLOT"],[5,"INVALID_SLOT"]]);
});
test("sparse array holes, non-plain objects, and leading-zero box IDs", () => {
  const slots = [at("01",1,1), , at("1",1,1)];
  const items = [item("DEMO-001", at("01",1,1)), , new Date()];
  const r = mapDrawer(slots, items);
  assert.deepEqual(r.free, [at("1",1,1)]);
  assert.deepEqual(r.occupied.map(c => c.position), [at("01",1,1)]);
  assert.deepEqual(r.issues.map(i => [i.source, i.inputRow, i.code]), [
    ["slots",2,"INVALID_SLOT"],
    ["items",2,"INVALID_ITEM"],
    ["items",3,"INVALID_ITEM"],
  ]);
});
test("scale sanity: 2,000 slots and 2,000 items map cleanly", () => {
  const slots = Array.from({length:2000},(_,i)=>at("BOX",Math.floor(i/40)+1,(i%40)+1));
  const items = slots.map((s,i)=>item(`DEMO-${String(i+1).padStart(4,"0")}`,s));
  const r = mapDrawer(slots, items);
  assert.equal(r.occupied.length,2000);
  assert.equal(r.free.length,0);
  assert.equal(r.conflicts.length,0);
  assert.equal(r.outside.length,0);
  assert.equal(r.issues.length,0);
});
