import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { Alert } from '../../components/Alert.jsx'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Dialog } from '../../components/Dialog.jsx'
import { Field } from '../../components/Field.jsx'
import { NumberInput, Select } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { DishPhoto } from '../../components/Photo.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { api } from '../../lib/api.js'
import { categories } from '../../lib/categories.js'
import { cx } from '../../lib/cx.js'
import { dayNameShort, longDate, momentText, shortDate } from '../../lib/dates.js'
import { setCart, useAction } from '../../lib/queries.js'
import { KitchenMessageButton } from '../messages/StartButton.jsx'

const categoryLabel = (value) => categories.find((category) => category.value === value).label
const leftText = (count) => (count === 1 ? '1 portion left' : `${count} portions left`)
const isFew = (count) => count <= 3

/** Adds portions to the cart. */
function useAddToCart(dish, onDone) {
  return useAction((item) => api.post('/customer/cart', item), {
    success: `${dish.dish_name} is in your cart.`,
    onDone: ({ cart }) => { setCart(cart); onDone?.() },
  })
}

/** `heading` is the level of the dish names: h3 below a section title, h2 directly below the page title. */
export function DishGrid({ dishes, heading = 'h3' }) {
  const [open, setOpen] = useState(null)
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 md:gap-6 xl:grid-cols-4">
        {dishes.map((dish) => <PortalDish key={dish.dish_id} dish={dish} heading={heading} onOpen={() => setOpen(dish)} />)}
      </ul>
      <Dialog open={open !== null} onClose={() => setOpen(null)} title={open?.dish_name ?? ''}>{open && <DishDetails dish={open} onDone={() => setOpen(null)} />}</Dialog>
    </>
  )
}

/** On phones the photo is small and stands beside the text, so more dishes fit on the screen and less is downloaded. */
function PortalDish({ dish, heading: Heading, onOpen }) {
  const add = useAddToCart(dish)
  const isSoldOut = dish.portions_left === 0
  return (
    <li className="flex min-w-0 overflow-hidden rounded-card bg-surface sm:flex-col">
      <div className="relative w-24 shrink-0 sm:aspect-4/3 sm:w-full">
        <button type="button" onClick={onOpen} aria-label={`About ${dish.dish_name}`} className="group block size-full overflow-hidden">
          <DishPhoto dish={dish} sizes="(min-width: 80rem) 270px, (min-width: 40rem) 45vw, 14rem" className={cx('transition-transform duration-scene group-hover:scale-105', isSoldOut && 'opacity-50')} />
        </button>
        <span className={cx('pointer-events-none absolute top-3 left-3', !isSoldOut && 'max-sm:hidden')}><Badge>{isSoldOut ? 'Sold out' : categoryLabel(dish.category)}</Badge></span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div>
          <Heading dir="auto" className="text-xl">{dish.dish_name}</Heading>
          <p dir="auto" className="text-sm text-muted">{dish.kitchen.name}</p>
          {dish.description && <p dir="auto" className="mt-1 line-clamp-2 text-muted max-sm:hidden">{dish.description}</p>}
        </div>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1">
          <Money paisa={dish.price_paisa} className="text-xl font-medium" />
          <p className="ml-auto text-right text-sm text-muted">
            <span className="block whitespace-nowrap">{dayNameShort(dish.date)}, {shortDate(dish.date)}</span>
            {!isSoldOut && <span className={cx('block whitespace-nowrap', isFew(dish.portions_left) && 'font-semibold text-danger')}>{leftText(dish.portions_left)}</span>}
          </p>
        </div>
        <Button icon={ShoppingBag} disabled={isSoldOut} loading={add.isPending} loadingText="Adding…" aria-label={isSoldOut ? undefined : `Add to cart: ${dish.dish_name}`} onClick={() => add.mutate({ menu_item_id: dish.menu_item_id, quantity: 1 })}>{isSoldOut ? 'Sold out' : 'Add to cart'}</Button>
      </div>
    </li>
  )
}

/** All about one dish, with the choice of day and portions. */
function DishDetails({ dish, onDone }) {
  const open = dish.days.filter((day) => day.portions_left > 0)
  const [id, setId] = useState(() => String(dish.menu_item_id))
  const [quantity, setQuantity] = useState('1')
  const add = useAddToCart(dish, onDone)
  const day = dish.days.find((row) => String(row.menu_item_id) === id) ?? dish.days[0]
  const count = Math.floor(Number(quantity)) || 0
  const { kitchen } = dish
  const facts = [
    ['Cooked by', <span key="kitchen" dir="auto">{kitchen.name}{kitchen.area && `, ${kitchen.area}`}</span>],
    ['Category', categoryLabel(dish.category)],
    ['Order before', momentText(day.closes_at)],
    ['Delivery', kitchen.delivery_fee_paisa === 0 ? 'Free' : <Money key="fee" paisa={kitchen.delivery_fee_paisa} />],
  ]
  return (
    <div className="flex flex-col gap-4">
      <div className="aspect-video overflow-hidden rounded-card"><DishPhoto dish={dish} sizes="(min-width: 40rem) 460px, 90vw" /></div>
      <div className="flex items-baseline justify-between gap-4">
        <p dir="auto" className="text-lg">{dish.description}</p>
        <Money paisa={dish.price_paisa} className="text-2xl font-medium" />
      </div>
      {open.length === 0 ? <Alert tone="attention">This dish is sold out on all its days.</Alert> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Day">
              <Select value={id} onChange={(event) => setId(event.target.value)}>
                {open.map((row) => <option key={row.menu_item_id} value={row.menu_item_id}>{longDate(row.date)}</option>)}
              </Select>
            </Field>
            <Field label="Portions" help={leftText(day.portions_left)} error={add.error?.fields?.quantity}>
              <NumberInput steps name="portion" min={1} max={day.portions_left} value={quantity} onChange={setQuantity} />
            </Field>
          </div>
          <Button size="large" icon={ShoppingBag} disabled={count < 1} loading={add.isPending} loadingText="Adding…" onClick={() => add.mutate({ menu_item_id: day.menu_item_id, quantity: count })}>
            Add for <Money paisa={count * dish.price_paisa} />
          </Button>
        </>
      )}
      <dl className="border-t border-line">
        {facts.map(([name, value]) => <div key={name} className="flex justify-between gap-4 border-b border-line py-2"><dt className="text-muted">{name}</dt><dd className="text-right font-semibold">{value}</dd></div>)}
      </dl>
      <div className="flex flex-wrap items-center gap-4">
        <KitchenMessageButton slug={kitchen.slug}>Ask the cook</KitchenMessageButton>
        <TextLink to={`/portal/menu/kitchens/${kitchen.slug}`}>All dishes of this kitchen</TextLink>
      </div>
      {kitchen.is_demo && <Alert>This is a demo kitchen. The price is an example, and nobody will cook the order.</Alert>}
    </div>
  )
}
