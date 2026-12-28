import { Check, ImageOff } from 'lucide-react'
import { dishPhotos } from '@shared/photos.js'
import { Photo } from '../../components/Photo.jsx'
import { cx } from '../../lib/cx.js'

const choices = [{ name: '', label: 'No photo' }, ...dishPhotos]

/** The photo library. Real radio buttons, so arrow keys work. */
export function PhotoPicker({ value, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 font-semibold">Photo</legend>
      <p className="mb-3 text-sm text-muted">Customers see it on your menu. Without a photo they see a drawing of the category.</p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {choices.map(({ name, label }) => {
          const selected = value === name
          return (
            <label key={name} title={label} className={cx('relative block aspect-square cursor-pointer overflow-hidden rounded-control border-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary', selected ? 'border-primary' : 'border-surface hover:border-control')}>
              <input type="radio" name="photo" value={name} checked={selected} aria-label={label} onChange={() => onChange(name)} className="sr-only" />
              {name ? <Photo name={name} sizes="90px" /> : <span className="flex size-full items-center justify-center bg-page text-muted"><ImageOff aria-hidden="true" className="size-icon" /></span>}
              {selected && <span aria-hidden="true" className="absolute right-1 bottom-1 flex size-6 items-center justify-center rounded-full bg-primary text-surface"><Check className="size-4" /></span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
