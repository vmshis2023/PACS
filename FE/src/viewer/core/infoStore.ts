import type { StackInfo } from './ViewerEngine';

// Thông tin lát/W-L của từng ô nằm NGOÀI React: cine đổi lát mỗi khung hình,
// nếu setState ở trang chính thì render lại cả trang (~100ms) làm cine chậm.
const infos = new Map<number, StackInfo>();
const subs = new Map<number, Set<() => void>>();

export function setCellInfoStore(idx: number, info: StackInfo) {
  infos.set(idx, info);
  subs.get(idx)?.forEach((f) => f());
}
export function getCellInfoStore(idx: number): StackInfo | undefined {
  return infos.get(idx);
}
export function clearCellInfoStore() {
  const keys = [...infos.keys()];
  infos.clear();
  keys.forEach((k) => subs.get(k)?.forEach((f) => f()));
}
export function subscribeCellInfo(idx: number, cb: () => void) {
  let s = subs.get(idx);
  if (!s) subs.set(idx, (s = new Set()));
  s.add(cb);
  return () => {
    s!.delete(cb);
  };
}
