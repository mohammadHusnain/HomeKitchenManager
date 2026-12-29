import { Button } from '../../components/Button.jsx'
import { Lid } from '../../components/Lid.jsx'
import { Plate } from '../../components/Photo.jsx'
import { Headline, Reveal } from '../../components/Reveal.jsx'
import { Steam } from '../../components/Steam.jsx'

/** The last picture: the lid slides off the pan while the visitor scrolls. */
export function Closing() {
  return (
    <section aria-labelledby="closing-title" className="relative overflow-clip bg-night text-surface">
      <div className="relative z-10 mx-auto max-w-page px-4 pt-24 pb-24 md:px-6 lg:pt-40 lg:pb-40">
        <Headline id="closing-title" className="max-w-text text-6xl">Start with the dish you sell most</Headline>
        <p className="mt-6 max-w-form text-lg">Add its recipe and see if the price is right.</p>
        <Button size="large" look="accent" to="/signup" className="mt-8">Start free</Button>
      </div>
      <Reveal aria-hidden="true" className="closing-plate">
        <Plate name="karahi" sizes="(min-width: 64rem) 45vw, 80vw" className="turn-in" />
        <Steam />
        <Lid className="lid-off" />
      </Reveal>
    </section>
  )
}
