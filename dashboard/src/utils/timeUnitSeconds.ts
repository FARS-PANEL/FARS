 
export const toWholeSeconds = (amount: number, unitSeconds: number): number => Math.round(amount * unitSeconds)

 
export const toPositiveWholeSeconds = (amount: number, unitSeconds: number): number | undefined => {
  const seconds = toWholeSeconds(amount, unitSeconds)
  return seconds >= 1 ? seconds : undefined
}
