"use strict";
// Permanent engine slots. Never renumber these when changing display order.
const legacyIds = Object.freeze(
  "founders charter payment election register expansion board-notice board-vote notice meeting minutes amendment lease preferred impairment corporate-director purchase evidence control conflict representation duties judgment liability standing demand waiting trial damages defects issue reserve merger guarantee public".split(
    " ",
  ),
);
const slots = [...legacyIds];
const order = [...slots];
if (
  slots.length !== T.length ||
  new Set(slots).size !== T.length ||
  new Set(order).size !== order.length ||
  order.length !== slots.length ||
  order.some((id) => !slots.includes(id))
)
  throw Error("任務 ID 或順序錯誤");
const slot = (id) => slots.indexOf(id);
const isDone = (i) => s.progress.done.includes(slots[i]);
const completed = () =>
  order.filter((id) => s.progress.done.includes(id)).map(slot);
function resolveProgress(progress, sequence) {
  const done = new Set(progress.done);
  if (
    progress.current &&
    sequence.includes(progress.current) &&
    !done.has(progress.current)
  )
    return progress.current;
  return sequence.find((id) => !done.has(id)) ?? null;
}
function migrate(x) {
  if (!x || x.version !== 3) throw Error("無法辨識存檔");
  if (x.progress == null) {
    if (!Number.isInteger(x.step) || x.step < 0 || x.step > legacyIds.length)
      throw Error("舊版進度錯誤");
    x.progress = {
      schema: 1,
      current: legacyIds[x.step] ?? null,
      done: legacyIds.slice(0, x.step),
    };
  }
  const p = x.progress;
  if (
    p.schema !== 1 ||
    !Array.isArray(p.done) ||
    !p.done.every((id) => slots.includes(id)) ||
    new Set(p.done).size !== p.done.length ||
    !(p.current === null || slots.includes(p.current)) ||
    p.done.includes(p.current)
  )
    throw Error("不支援此進度版本，請保留原檔");
  p.current = resolveProgress(p, order);
  x.step = p.current === null ? T.length : slot(p.current);
  if (x.checkpoint) migrate(x.checkpoint);
  return x;
}
function advanceTask() {
  const p = s.progress;
  p.done.push(slots[s.step]);
  const next = order.indexOf(p.current) + 1;
  p.current = resolveProgress(
    p,
    order.slice(next).concat(order.slice(0, next)),
  );
  s.step = p.current === null ? T.length : slot(p.current);
}
