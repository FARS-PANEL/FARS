 
export function remapIndexAfterArrayMove(sel: number, from: number, to: number): number {
  if (sel === from) return to
  if (from < to && sel > from && sel <= to) return sel - 1
  if (from > to && sel >= to && sel < from) return sel + 1
  return sel
}
