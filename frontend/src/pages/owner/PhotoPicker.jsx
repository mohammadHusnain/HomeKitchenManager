import { useState } from 'react'
import { Check, ImageOff, Upload } from 'lucide-react'
import { dishPhotos } from '@shared/photos.js'
import { DishPhoto } from '../../components/Photo.jsx'
import { api } from '../../lib/api.js'
import { cx } from '../../lib/cx.js'
import { shrinkPhoto } from '../../lib/shrink-photo.js'

const library = [{ name: '', label: 'No photo' }, ...dishPhotos]

/** An own photo, or one from the library. The choices are real radio buttons, so arrow keys work. */
export function PhotoPicker({ value, error, onChange }) {
  const [state, setState] = useState('')
  const [problem, setProblem] = useState('')
  const choose = async ({ target }) => {
    const [file] = target.files
    // The same file can be chosen again.
    target.value = ''
    if (!file) return
    setState('sending')
    setProblem('')
    try {
      onChange((await api.upload('/dishes/photo', await shrinkPhoto(file))).photo)
      setState('ready')
    } catch (failure) {
      setProblem(failure.message)
      setState('')
    }
  }
  const choices = value.startsWith('upload-') ? [{ name: value, label: 'Your photo' }, ...library] : library
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 font-semibold">Photo</legend>
      <p className="mb-3 text-sm text-muted">Customers see it on your menu. Upload your own photo, or choose one that looks like your dish.</p>
      <label className={cx('mb-3 inline-flex min-h-control cursor-pointer items-center gap-2 rounded-full border border-control bg-surface px-4 font-semibold transition-colors hover:border-primary hover:bg-primary-tint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary', state === 'sending' && 'pointer-events-none opacity-50')}>
        <Upload aria-hidden="true" className="size-icon" />
        {state === 'sending' ? 'Uploading…' : 'Upload a photo'}
        <input type="file" accept="image/*" disabled={state === 'sending'} onChange={choose} className="sr-only" />
      </label>
      {(problem || error) && <p role="alert" className="mb-3 text-danger">{problem || error}</p>}
      <p role="status" className={cx(state === 'ready' && 'mb-3 text-coriander')}>{state === 'ready' && 'Your photo is ready. Save the dish to use it.'}</p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {choices.map(({ name, label }) => {
          const selected = value === name
          return (
            <label key={name} title={label} className={cx('relative block aspect-square cursor-pointer overflow-hidden rounded-control border-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary', selected ? 'border-primary' : 'border-surface hover:border-control')}>
              <input type="radio" name="photo" value={name} checked={selected} aria-label={label} onChange={() => onChange(name)} className="sr-only" />
              {name ? <DishPhoto dish={{ photo: name }} sizes="90px" /> : <span className="flex size-full items-center justify-center bg-page text-muted"><ImageOff aria-hidden="true" className="size-icon" /></span>}
              {selected && <span aria-hidden="true" className="absolute right-1 bottom-1 flex size-6 items-center justify-center rounded-full bg-primary text-surface"><Check className="size-4" /></span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
