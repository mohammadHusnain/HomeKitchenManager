// The backend sends whole paisa. Only this file turns them into rupees and back.

/** 1300 becomes "1,300" */
const withCommas = (digits) => String(digits).replace(/\B(?=(\d{3})+$)/g, ',')

/** 130000 becomes "Rs 1,300". Paisa are shown only when there are some. */
export function formatRupees(paisa) {
  const amount = Math.abs(paisa)
  const rest = amount % 100
  return `${paisa < 0 ? '−' : ''}Rs ${withCommas(Math.floor(amount / 100))}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`
}

/** 33.75 becomes "33.75%". There is no margin when nothing was sold. */
export const formatPercent = (value) => (value === null ? 'None' : `${value < 0 ? '−' : ''}${Math.abs(value)}%`)

/** What a person typed, such as "1,300.50", becomes paisa. Anything else becomes NaN. */
export function rupeesToPaisa(text) {
  const clean = String(text ?? '').replace(/[,\s]/g, '')
  if (!/^-?\d+(\.\d{1,2})?$/.test(clean)) return NaN
  return Math.round(Number(clean) * 100)
}

/** 130050 becomes "1300.5", ready for an input. */
export const paisaToInput = (paisa) => (paisa === undefined || paisa === null ? '' : String(paisa / 100))
