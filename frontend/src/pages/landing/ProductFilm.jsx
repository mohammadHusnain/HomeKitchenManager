import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import mp4 from '../../film/film.mp4?url'
import mp4Small from '../../film/film-small.mp4?url'
import poster from '../../film/poster.webp?url'
import webm from '../../film/film.webm?url'
import { Headline } from '../../components/Reveal.jsx'

const moveFocusHere = (video) => video?.focus()

/** People who want less motion or less data press play themselves. */
function playsByItself() {
  return window.matchMedia('(prefers-reduced-motion: no-preference)').matches && !navigator.connection?.saveData
}

/** Thirty seconds without sound. Nothing but the poster is downloaded before the film is close to the screen. */
export function ProductFilm() {
  const box = useRef(null)
  const [mode, setMode] = useState('poster')
  useEffect(() => {
    if (!playsByItself()) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setMode('auto')
      observer.disconnect()
    }, { threshold: 0.35 })
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  return (
    <section aria-labelledby="film-title" className="overflow-clip px-4 pt-24 pb-16 md:px-6 lg:pt-32 lg:pb-24">
      <div className="mx-auto max-w-page">
        <Headline id="film-title" className="mx-auto max-w-menu text-center text-5xl">From the pan to the profit, in 30 seconds</Headline>
        <div ref={box} className="grow relative mt-12 aspect-video overflow-hidden rounded-dialog bg-night lg:mt-16">
          {mode === 'poster' ? (
            <button type="button" onClick={() => setMode('asked')} className="group absolute inset-0 size-full">
              <img src={poster} alt="" width="1280" height="720" loading="lazy" decoding="async" className="size-full object-cover" />
              <span className="absolute bottom-4 left-4 inline-flex min-h-control items-center gap-2 rounded-full bg-surface px-6 font-semibold text-ink transition-colors group-hover:bg-turmeric md:bottom-8 md:left-8">
                <Play aria-hidden="true" className="size-icon fill-current" />Play the film
              </span>
            </button>
          ) : (
            <video ref={mode === 'asked' ? moveFocusHere : undefined} className="absolute inset-0 size-full object-cover" controls autoPlay muted playsInline poster={poster} aria-label="Product film without sound" aria-describedby="film-text">
              <source src={mp4Small} type="video/mp4" media="(max-width: 48rem)" />
              <source src={webm} type="video/webm" />
              <source src={mp4} type="video/mp4" />
            </video>
          )}
        </div>
        <p id="film-text" className="mx-auto mt-6 max-w-text text-center text-muted">
          A cook prepares food at home. One portion sells for Rs 400, costs Rs 265 and earns Rs 135. The week fills with dishes, one link brings the orders, and the report shows the profit. The numbers are an example.
        </p>
      </div>
    </section>
  )
}
