import { Button } from '../../components/Button.jsx'
import { Money } from '../../components/Money.jsx'
import { Photo } from '../../components/Photo.jsx'
import { PriceBar } from '../../components/PriceBar.jsx'
import { TextLink } from '../../components/TextLink.jsx'

export function Hero() {
  return (
    <section className="mx-auto max-w-page px-4 pt-8 pb-16 md:px-6 lg:pt-12 lg:pb-24">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <h1 className="text-4xl lg:text-5xl">Know what every dish earns you</h1>
          <p className="mt-4 max-w-text text-lg text-muted">Plan your week, take orders from one link, and see the real profit on each dish.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button size="large" to="/signup">Start free</Button>
            <TextLink to="/how-it-works">See how it works</TextLink>
          </div>
        </div>
        <Photo priority name="biryani" sizes="(min-width: 80rem) 552px, (min-width: 64rem) 46vw, 94vw" alt="Chicken biryani with boiled eggs in a large steel pot" className="aspect-3/2 lg:aspect-4/3" />
      </div>
      <div className="mt-8 lg:mt-12">
        <p className="mb-3 text-lg"><strong className="font-semibold">Where <Money paisa={40000} /> goes</strong> when you sell one portion of chicken biryani</p>
        <PriceBar large price={40000} ingredients={23000} packaging={2000} other={1500} />
      </div>
    </section>
  )
}
