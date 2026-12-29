import { useEffect, useRef, useState } from 'react'
import { placeName } from '@shared/places.js'
import { MapPin, Plus } from 'lucide-react'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { DishDialog } from '../../components/DishDialog.jsx'
import { Money } from '../../components/Money.jsx'
import { DishPhoto } from '../../components/Photo.jsx'
import { Headline, Reveal } from '../../components/Reveal.jsx'
import { EmptyState, ErrorState } from '../../components/States.jsx'
import { categories } from '../../lib/categories.js'
import { cx } from '../../lib/cx.js'
import { dayName } from '../../lib/dates.js'
import { morph } from '../../lib/morph.js'
import { choosePlace } from '../../lib/place.js'
import { orderLink } from '../../lib/order-link.js'
import { useTilt } from '../../lib/useTilt.js'

// Ten cards with two large ones fill four rows. A few more than that are shown at once.
const FIRST = 10
const ALMOST_ALL = 13

/** So many cards are large that every row of the grid is full, with two columns and with four. Up to three dishes share one row. */
function largeCards(count, start = 0) {
  if (count <= 3) return new Set()
  const wanted = count % 4 || (count >= 12 ? 4 : 0)
  const step = Math.floor(count / (wanted || 1))
  return new Set(Array.from({ length: wanted }, (_, index) => start + index * step))
}

export function Catalog({ forSale }) {
  const [category, setCategory] = useState('all')
  const [open, setOpen] = useState(null)
  const [showsAll, setShowsAll] = useState(false)
  const list = useRef(null)
  const { status, dishes, place } = forSale
  const used = categories.filter((item) => dishes.some((dish) => dish.category === item.value))
  // The chosen category may be missing in another place.
  const wanted = category === 'all' || !used.some((item) => item.value === category) ? dishes : dishes.filter((dish) => dish.category === category)
  const isCut = !showsAll && wanted.length > ALMOST_ALL
  const shown = isCut ? wanted.slice(0, FIRST) : wanted
  // The first ten keep their places when the others join them.
  const large = wanted.length > ALMOST_ALL ? new Set([...largeCards(FIRST), ...largeCards(wanted.length - FIRST, FIRST)]) : largeCards(wanted.length)
  // The button is gone after the click, so the focus goes on to the first new dish.
  useEffect(() => { if (showsAll) list.current?.children[FIRST]?.querySelector('button')?.focus({ preventScroll: true }) }, [showsAll])
  const hasDemo = dishes.some((dish) => dish.kitchen.is_demo)

  return (
    <section id="dishes" aria-labelledby="dishes-title" className="mx-auto max-w-page px-4 py-16 md:px-6 lg:py-24">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-text">
          <Headline id="dishes-title" className="text-5xl">On the menu this week</Headline>
          <p className="mt-4 text-lg text-muted">
            Menus from the kitchens on this website. Pick a dish and order it from the cook.
            {hasDemo && <> <strong className="font-semibold text-ink">These are demo kitchens, so the prices are examples.</strong></>}
          </p>
        </div>
        {place && <Button look="quiet" icon={MapPin} onClick={() => choosePlace('')}>{placeName(place)}: show all places</Button>}
      </div>
      {used.length > 1 && (
        <div role="group" aria-label="Category" className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0">
          {[{ value: 'all', label: 'All' }, ...used].map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={category === item.value}
              onClick={() => morph(() => { setCategory(item.value); setShowsAll(false) })}
              className={cx('min-h-control shrink-0 rounded-full border px-4 font-semibold transition-colors', category === item.value ? 'menu-pill border-ink bg-ink text-surface' : 'border-line bg-surface hover:border-ink')}
            >
              {item.label} <span className={category === item.value ? undefined : 'text-muted'}>{item.value === 'all' ? dishes.length : dishes.filter((dish) => dish.category === item.value).length}</span>
            </button>
          ))}
        </div>
      )}
      <div className="mt-8">
        {status === 'loading' && <LoadingCards />}
        {status === 'failed' && <ErrorState heading="h3" title="The dishes did not load" message={forSale.message} onRetry={forSale.retry} />}
        {status === 'ready' && dishes.length === 0 && (place ? (
          <EmptyState title={`No open menu for ${placeName(place)} yet`} action={<Button onClick={() => choosePlace('')}>Show all places</Button>}>Do you cook there? Your kitchen can be the first.</EmptyState>
        ) : (
          <EmptyState title="No kitchen has an open menu right now" action={<Button to="/signup">Be the first</Button>}>Dishes appear here as soon as a cook puts them on this week&rsquo;s menu.</EmptyState>
        ))}
        {shown.length > 0 && (
          // The key starts the cards again when the place changes. With another category, the dishes glide to their new places.
          <Reveal key={place} as="ul" stagger listRef={list} className={cx('grid grid-flow-dense gap-x-4 gap-y-8 md:gap-x-6', shown.length <= 3 ? 'sm:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4')}>
            {shown.map((dish, index) => <DishCard key={dish.dish_id} dish={dish} large={large.has(index)} onOpen={() => setOpen(dish)} />)}
          </Reveal>
        )}
        {isCut && <div className="mt-12 flex justify-center"><Button size="large" look="quiet" onClick={() => morph(() => setShowsAll(true))}>Show all {wanted.length} dishes</Button></div>}
      </div>
      <DishDialog dish={open} onClose={() => setOpen(null)} />
    </section>
  )
}

function DishCard({ dish, large, onOpen }) {
  const card = useTilt()
  const isSoldOut = dish.portions_left === 0
  return (
    <li className={cx('space flex min-w-0', large && 'col-span-2 row-span-2')} style={{ viewTransitionName: `dish-${dish.dish_id}` }}>
      <article ref={card} className="tilt flex min-w-0 flex-1 flex-col">
        <div className={cx('curtain shine relative overflow-hidden rounded-card bg-line', large ? 'aspect-4/3 lg:aspect-auto lg:min-h-0 lg:flex-auto' : 'aspect-square md:aspect-4/3')}>
          <button type="button" onClick={onOpen} aria-label={`About ${dish.dish_name}`} className="group absolute inset-0 size-full rounded-card">
            <DishPhoto dish={dish} sizes={large ? '(min-width: 82rem) 640px, 96vw' : '(min-width: 82rem) 310px, (min-width: 64rem) 23vw, 48vw'} className={cx('rounded-card transition-transform duration-scene group-hover:scale-105', isSoldOut && 'opacity-60')} />
          </button>
          {isSoldOut && <span className="pointer-events-none absolute top-3 left-3"><Badge>Sold out</Badge></span>}
        </div>
        <div className={cx('near mt-3 flex flex-col', large ? 'shrink-0' : 'flex-1')}>
          <h3 dir="auto" className={cx('leading-tight', large ? 'text-xl md:text-2xl' : 'text-lg')}>{dish.dish_name}</h3>
          {dish.description && <p dir="auto" className="mt-1 line-clamp-2 text-sm text-muted md:text-base">{dish.description}</p>}
          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
            <p className="flex flex-col"><Money paisa={dish.price_paisa} className="text-lg font-semibold" />{!isSoldOut && <span className="text-sm text-muted">from {dayName(dish.date)}</span>}</p>
            {!isSoldOut && <Button size="icon" to={orderLink(dish)} aria-label={`Order ${dish.dish_name}`} title="Order"><Plus aria-hidden="true" className="size-icon" /></Button>}
          </div>
        </div>
      </article>
    </li>
  )
}

/** Grey shapes with the size of the real cards, so nothing jumps. */
function LoadingCards() {
  return (
    <div role="status" className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-4">
      <span className="sr-only">Loading the dishes…</span>
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} aria-hidden="true">
          <div className="aspect-square rounded-card bg-line md:aspect-4/3" />
          <div className="mt-3 h-6 w-2/3 rounded-control bg-line" />
          <div className="mt-2 h-6 w-1/3 rounded-control bg-line" />
        </div>
      ))}
    </div>
  )
}
