import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Drawer } from '../../components/Dialog.jsx'
import { MenuDish } from '../../components/MenuDish.jsx'
import { Money } from '../../components/Money.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import { dayName, dayNameShort, longDate, momentText, shortDate } from '../../lib/dates.js'
import { usePublicMenu } from '../../lib/queries.js'
import { OrderForm } from './OrderForm.jsx'

export default function KitchenMenu() {
  const { slug } = useParams()
  const menu = usePublicMenu(slug)
  return (
    <div className="mx-auto max-w-text px-4 pt-6 md:pt-12">
      {!menu.data && <title>Menu | Home Kitchen Manager</title>}
      <QueryView query={menu} rows={6} errorHeading="h1">{(data) => <Menu data={data} slug={slug} />}</QueryView>
    </div>
  )
}

const canOrder = (day) => !day.is_closed && day.items.some((item) => item.portions_left > 0)

function Menu({ data, slug }) {
  const { kitchen, ordering, days } = data
  const [date, setDate] = useState(() => (days.find(canOrder) ?? days.find((day) => !day.is_closed) ?? days[0]).date)
  // Portions by menu dish. Every day has its own dishes, so changing the day keeps what was chosen.
  const [portions, setPortions] = useState({})
  const [isOrdering, setIsOrdering] = useState(false)
  const navigate = useNavigate()
  const client = useQueryClient()

  const day = days.find((item) => item.date === date) ?? days[0]
  const chosen = day.items.filter((item) => portions[item.menu_item_id] > 0).map((item) => ({ ...item, quantity: portions[item.menu_item_id] }))
  const count = chosen.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = chosen.reduce((sum, item) => sum + item.quantity * item.price_paisa, 0)
  const setQuantity = (id, quantity) => setPortions((now) => ({ ...now, [id]: quantity }))
  const isOff = day.is_closed || !ordering.is_open

  const afterOrder = (order) => {
    client.setQueryData(['tracking', order.tracking_code], order)
    client.invalidateQueries({ queryKey: ['public-menu', slug] })
    navigate(`/track/${order.tracking_code}`)
  }

  return (
    <div data-theme={kitchen.menu_theme} className="menu-page">
      <title>{`${kitchen.name}: this week's menu`}</title>
      <header className="border-b-4 border-primary pb-4">
        <h1 dir="auto" className="text-3xl text-primary md:text-4xl">{kitchen.name}</h1>
        <p className="mt-1 text-muted">{kitchen.area ? `Home cooked in ${kitchen.area}.` : 'Home cooked.'} Order at least one evening before.</p>
        {kitchen.phone && <p className="mt-1"><TextLink href={`tel:${kitchen.phone}`}>Call {kitchen.phone}</TextLink></p>}
      </header>
      {!ordering.is_open && (
        <div className="mt-4"><Alert tone="attention" title="No more orders this month">This kitchen has taken all the orders it can for this month. You can still look at the menu.</Alert></div>
      )}
      <Tabs
        label="Day"
        panelId="menu-day"
        value={day.date}
        onChange={setDate}
        className="my-4"
        items={days.map((item) => ({ value: item.date, label: dayNameShort(item.date), note: shortDate(item.date), muted: !canOrder(item) }))}
      />
      <section id="menu-day" role="tabpanel" aria-label={longDate(day.date)}>
        <h2 className="text-xl">{longDate(day.date)}</h2>
        <p className="text-muted">{day.is_closed ? 'Orders for this day are closed.' : `Order before ${momentText(day.closes_at)}.`}</p>
        {day.items.length === 0 ? (
          <EmptyState title={`Nothing on ${dayName(day.date)}`}>The kitchen has no dishes on this day. Try another day.</EmptyState>
        ) : (
          <ul>
            {day.items.map((item) => (
              <MenuDish key={item.menu_item_id} dish={item} quantity={portions[item.menu_item_id] ?? 0} disabled={isOff} onChange={(quantity) => setQuantity(item.menu_item_id, quantity)} />
            ))}
          </ul>
        )}
      </section>
      {!isOff && day.items.length > 0 && (
        <div className="order-bar sticky bottom-0 -mx-4 mt-6 border-t border-line bg-surface px-4 pt-3">
          <div className="flex items-center justify-between gap-4">
            <p aria-live="polite" className="min-w-0">
              <Money paisa={subtotal + (count > 0 ? kitchen.delivery_fee_paisa : 0)} className="block font-heading text-xl font-bold" />
              <span className="text-sm text-muted">
                {count > 0 && `${count === 1 ? '1 portion' : `${count} portions`} `}
                {kitchen.delivery_fee_paisa > 0 ? <>{count > 0 ? 'with ' : 'Delivery '}<Money paisa={kitchen.delivery_fee_paisa} />{count > 0 && ' delivery'}</> : 'Free delivery'}
              </span>
            </p>
            <Button size="large" disabled={count === 0} onClick={() => setIsOrdering(true)}>Order</Button>
          </div>
        </div>
      )}
      <Drawer open={isOrdering} onClose={() => setIsOrdering(false)} title={`Order for ${longDate(day.date)}`}>
        <OrderForm slug={slug} kitchen={kitchen} date={day.date} items={chosen} subtotal={subtotal} onQuantity={setQuantity} onDone={afterOrder} hasOtherDays={Object.entries(portions).some(([id, quantity]) => quantity > 0 && !day.items.some((item) => String(item.menu_item_id) === id))} />
      </Drawer>
    </div>
  )
}
