import { longDate, momentText } from '../lib/dates.js'
import { orderLink } from '../lib/order-link.js'
import { Alert } from './Alert.jsx'
import { Button } from './Button.jsx'
import { Dialog } from './Dialog.jsx'
import { Money } from './Money.jsx'
import { DishPhoto } from './Photo.jsx'
import { TextLink } from './TextLink.jsx'

/** Everything a customer wants to know about a dish before ordering it. */
export function DishDialog({ dish, onClose }) {
  return (
    <Dialog open={dish !== null} onClose={onClose} title={dish?.dish_name ?? ''}>
      {dish && <Details dish={dish} />}
    </Dialog>
  )
}

function Details({ dish }) {
  const { kitchen } = dish
  const isSoldOut = dish.portions_left === 0
  const facts = [
    ['Cooked by', <span key="kitchen" dir="auto">{kitchen.name}{kitchen.area && `, ${kitchen.area}`}</span>],
    ['Next day', longDate(dish.date)],
    ['Order before', momentText(dish.closes_at)],
    ['Portions left', isSoldOut ? 'Sold out' : dish.portions_left],
    ['Delivery', kitchen.delivery_fee_paisa === 0 ? 'Free' : <Money key="fee" paisa={kitchen.delivery_fee_paisa} />],
  ]
  return (
    <div className="flex flex-col gap-4">
      <div className="aspect-video overflow-hidden rounded-card"><DishPhoto dish={dish} sizes="(min-width: 40rem) 460px, 90vw" /></div>
      <div className="flex items-baseline justify-between gap-4">
        {dish.description && <p dir="auto" className="text-lg">{dish.description}</p>}
        <Money paisa={dish.price_paisa} className="text-2xl font-medium" />
      </div>
      <Button size="large" to={isSoldOut ? `/k/${kitchen.slug}` : orderLink(dish)}>{isSoldOut ? 'See the whole menu' : 'Order this dish'}</Button>
      {!isSoldOut && <p className="text-center">Do you order often? <TextLink to="/join" state={{ from: `/portal/menu?search=${encodeURIComponent(dish.dish_name)}` }}>Order with an account</TextLink></p>}
      <dl className="border-t border-line">
        {facts.map(([name, value]) => <div key={name} className="flex justify-between gap-4 border-b border-line py-2"><dt className="text-muted">{name}</dt><dd className="text-right font-semibold">{value}</dd></div>)}
      </dl>
      {kitchen.is_demo && <Alert>This is a demo kitchen. The price is an example, and nobody will cook the order.</Alert>}
    </div>
  )
}
