import { Button } from '../../components/Button.jsx'
import { Photo } from '../../components/Photo.jsx'
import { Reveal } from '../../components/Reveal.jsx'

export function Closing() {
  return (
    <section aria-labelledby="closing-title" className="border-t border-line bg-surface">
      <Reveal className="mx-auto grid max-w-page items-center gap-8 px-4 py-16 md:grid-cols-2 md:gap-12 md:px-6 lg:py-24">
        <Photo name="dal" sizes="(min-width: 80rem) 552px, (min-width: 48rem) 46vw, 94vw" alt="Dal with fresh coriander, chapati, sliced onion and lemon pickle on patterned plates" className="aspect-4/3" />
        <div>
          <h2 id="closing-title" className="text-3xl lg:text-4xl">Start with the dish you sell most</h2>
          <p className="mt-4 mb-6 text-lg text-muted">Add its recipe and see if the price is right.</p>
          <Button size="large" to="/signup">Start free</Button>
        </div>
      </Reveal>
    </section>
  )
}
