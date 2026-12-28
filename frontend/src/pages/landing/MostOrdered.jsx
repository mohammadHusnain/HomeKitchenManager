import { Button } from '../../components/Button.jsx'
import { Money } from '../../components/Money.jsx'
import { DishPhoto } from '../../components/Photo.jsx'
import { Headline, Reveal } from '../../components/Reveal.jsx'
import { cx } from '../../lib/cx.js'
import { orderLink } from '../../lib/order-link.js'
import { useTilt } from '../../lib/useTilt.js'

// The winner stands in the middle on computers. Phones and screen readers keep the order 1, 2, 3.
const places = ['lg:order-2', 'lg:order-1 lg:mt-24', 'lg:order-3 lg:mt-32']

/** The three dishes with the most ordered portions of the last four weeks. Without three such dishes, the section is left out. */
export function MostOrdered({ forSale }) {
  const top = forSale.dishes.filter((dish) => dish.popularity !== null && dish.portions_left > 0).toSorted((a, b) => a.popularity - b.popularity).slice(0, 3)
  if (forSale.status !== 'loading' && top.length < 3) return null
  return (
    <section aria-labelledby="popular-title" className="overflow-clip bg-aubergine text-surface">
      <div className="mx-auto max-w-page px-4 py-24 md:px-6 lg:py-32">
        <Headline id="popular-title" className="max-w-text text-5xl">Ordered most in the last four weeks</Headline>
        {top.length === 3 ? (
          <Reveal as="ol" stagger className="mt-12 grid gap-12 md:grid-cols-3 md:gap-6 lg:mt-0 lg:gap-8">
            {top.map((dish, index) => <Place key={dish.dish_id} dish={dish} index={index} />)}
          </Reveal>
        ) : <div className="mt-12 h-column" />}
      </div>
    </section>
  )
}

function Place({ dish, index }) {
  const card = useTilt()
  return (
    <li className={cx('space', places[index])}>
      <article ref={card} className="tilt">
        <p aria-hidden="true" className="near mb-2 text-6xl font-medium text-turmeric">{index + 1}</p>
        <div className="curtain shine relative aspect-4/5 overflow-hidden rounded-card bg-aubergine-soft">
          <DishPhoto dish={dish} sizes="(min-width: 82rem) 420px, (min-width: 48rem) 32vw, 94vw" />
        </div>
        <div className="near mt-4 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h3 dir="auto" className="text-2xl">{dish.dish_name}</h3>
            <p className="mt-1"><Money paisa={dish.price_paisa} className="font-semibold" /> <span dir="auto">from {dish.kitchen.name}</span></p>
          </div>
          <Button look="accent" to={orderLink(dish)} aria-label={`Order ${dish.dish_name}, number ${index + 1}`}>Order</Button>
        </div>
      </article>
    </li>
  )
}
