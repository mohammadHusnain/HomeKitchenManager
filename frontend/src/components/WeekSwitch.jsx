import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, weekRange } from '../lib/dates.js'
import { IconButton } from './IconButton.jsx'

/** Moves between weeks. `start` is a Monday. */
export function WeekSwitch({ start, onChange }) {
  return (
    <div className="-ml-3 flex items-center gap-1 print:ml-0">
      <span className="print:hidden"><IconButton label="Week before" icon={ChevronLeft} onClick={() => onChange(addDays(start, -7))} /></span>
      <p aria-live="polite" className="font-semibold">{weekRange(start, addDays(start, 6))}</p>
      <span className="print:hidden"><IconButton label="Week after" icon={ChevronRight} onClick={() => onChange(addDays(start, 7))} /></span>
    </div>
  )
}
