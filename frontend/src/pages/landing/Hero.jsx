import { Button } from '../../components/Button.jsx'
import { Plate } from '../../components/Photo.jsx'
import { useTilt } from '../../lib/useTilt.js'
import { OrderRail } from './OrderRail.jsx'

/** Two bowls are the letters of "cook". Screen readers get the plain sentence. */
export function Hero() {
  const scene = useTilt()
  return (
    <section ref={scene} className="hero hero-scene relative flex flex-col overflow-clip">
      <div className="mx-auto flex w-full max-w-page flex-1 flex-col justify-between gap-8 px-4 pt-8 pb-12 md:px-6 md:pt-12">
        <h1 className="relative z-10 text-display">
          <span className="sr-only">Sell what you cook</span>
          <span aria-hidden="true">
            <span className="hero-line block"><span>Sell what</span></span>
            <span className="block whitespace-nowrap">
              you c
              <span className="bowl"><Plate priority name="chana" sizes="(min-width: 64rem) 130px, 10vw" /></span>
              <span className="bowl"><Plate priority name="dal" sizes="(min-width: 64rem) 130px, 10vw" /></span>
              k
            </span>
          </span>
        </h1>
        <div className="arrive relative z-10 max-w-form">
          <p className="text-lg md:text-xl">Plan your week, take orders from one link, and see what every dish earns you.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="large" to="/signup">Start free</Button>
            <Button size="large" look="quiet" href="#dishes">See the dishes</Button>
          </div>
        </div>
      </div>
      <OrderRail />
      <div aria-hidden="true" className="pointer-events-none">
        <div className="plate-far"><div className="drift" style={{ '--depth': 10 }}><Plate name="palak" priority sizes="(min-width: 64rem) 20vw, 34vw" className="roll" /></div></div>
        <div className="plate-near"><div className="drift" style={{ '--depth': 30 }}><Plate name="biryani" priority sizes="(min-width: 64rem) 40vw, 70vw" className="roll" /></div></div>
      </div>
    </section>
  )
}
