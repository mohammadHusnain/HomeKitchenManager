import { Check } from 'lucide-react'
import { cx } from '../lib/cx.js'
import { themes } from '../lib/themes.js'

/** Six safe colors for the public menu. Real radio buttons, so arrow keys work. */
export function ThemePicker({ value, onChange, legend = 'Menu color' }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 font-semibold">{legend}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {themes.map((theme) => {
          const selected = theme.value === value
          return (
            <label key={theme.value} className={cx('flex min-h-control cursor-pointer items-center gap-2 rounded-control border px-2 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary', selected ? 'border-ink bg-page font-semibold' : 'border-line bg-surface hover:border-control')}>
              <input type="radio" name="menu_theme" value={theme.value} checked={selected} onChange={() => onChange(theme.value)} className="sr-only" />
              <span aria-hidden="true" className={cx('flex size-6 shrink-0 items-center justify-center rounded-full text-surface', theme.swatch)}>{selected && <Check className="size-4" />}</span>
              {theme.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
