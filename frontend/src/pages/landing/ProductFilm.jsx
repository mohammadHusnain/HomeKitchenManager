import { useState } from 'react'
import { Play } from 'lucide-react'
import mp4 from '../../film/film.mp4?url'
import poster from '../../film/poster.webp?url'
import webm from '../../film/film.webm?url'

const steps = [
  ['Add a dish', 'Type what goes into one pot. The cost of a portion appears while you type.'],
  ['See the profit', 'One portion of haleem costs Rs 180. Sold for Rs 300, it earns Rs 120.'],
  ['A customer orders', 'The customer opens the kitchen link, picks two portions and fills in an address.'],
  ['The order arrives', 'It appears in the list by itself, ready to accept.'],
]
const size = 'aspect-400/720 w-full rounded-card border border-line bg-surface'
const moveFocusHere = (video) => video?.focus()

/** A silent recording of the real website. Nothing of the film is downloaded before someone presses play. */
export function ProductFilm() {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <div className="grid gap-8 md:grid-cols-2 md:items-center lg:grid-cols-12 lg:gap-12">
      <div className="mx-auto w-full max-w-film lg:col-span-5">
        {isOpen ? (
          <video ref={moveFocusHere} className={size} controls autoPlay muted playsInline poster={poster} aria-label="Product film without sound" aria-describedby="film-steps">
            <source src={webm} type="video/webm" />
            <source src={mp4} type="video/mp4" />
          </video>
        ) : (
          <button type="button" onClick={() => setIsOpen(true)} className="group relative block w-full rounded-card">
            <img src={poster} alt="" width="400" height="720" loading="lazy" decoding="async" className={size} />
            <span className="absolute inset-x-0 bottom-0 flex justify-center rounded-b-card border border-line bg-surface p-4">
              <span className="flex min-h-control items-center gap-2 rounded-control bg-primary px-6 text-lg font-semibold text-surface transition-colors group-hover:bg-primary-strong">
                <Play aria-hidden="true" className="size-icon" />Play the film
              </span>
            </span>
          </button>
        )}
      </div>
      <div className="lg:col-span-7">
        <h3 className="text-2xl">From a new dish to its first order</h3>
        <p className="mt-2 text-muted">A recording of this website with example data. It has no sound.</p>
        <ol id="film-steps" className="mt-6 border-t border-line">
          {steps.map(([name, text], index) => (
            <li key={name} className="flex gap-4 border-b border-line py-4">
              <span aria-hidden="true" className="font-heading text-xl font-bold text-primary">{index + 1}</span>
              <span><strong className="font-semibold">{name}</strong><br /><span className="text-muted">{text}</span></span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
