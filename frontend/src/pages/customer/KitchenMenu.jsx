import { lazy, Suspense, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Phone } from 'lucide-react'
import { Alert } from '../../components/Alert.jsx'
import { Button } from '../../components/Button.jsx'
import { Drawer } from '../../components/Dialog.jsx'
import { MenuDish } from '../../components/MenuDish.jsx'
import { Money } from '../../components/Money.jsx'
import { Dot } from '../../components/Reveal.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState, Skeleton } from '../../components/States.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import { cx } from '../../lib/cx.js'
import { dayName, dayNameShort, longDate, momentText, shortDate } from '../../lib/dates.js'
import { usePublicMenu } from '../../lib/queries.js'

// Most visitors first read the menu. The form is downloaded when the first portion is chosen.
const downloadForm = () => import('./OrderForm.jsx')
const OrderForm = lazy(downloadForm)

export default function KitchenMenu() {
  const { slug } = useParams()
  const menu = usePublicMenu(slug)
  return (
    // As tall as the screen while it loads, so the footer does not jump.
    <div className={cx('mx-auto max-w-menu px-4 pt-4 md:px-6 md:pt-6', menu.isPending && 'min-h-dvh')}>
      {!menu.data && <title>Menu | Home Kitchen Manager</title>}
      <QueryView query={menu} rows={6} errorHeading="h1">{(data) => <Menu data={data} slug={slug} />}</QueryView>
    </div>
  )
}

const canOrder = (day) => !day.is_closed && day.items.some((item) => item.portions_left > 0)

function findToAdd(days, id) {
  for (const day of days.filter(canOrder)) {
    const item = day.items.find((row) => String(row.menu_item_id) === id && row.portions_left > 0)
    if (item) return { day, item }
  }
  return undefined
}

function Menu({ data, slug }) {
  const { kitchen, ordering, days } = data
  // A link such as ?add=12 opens the day of that dish with one portion chosen.
  const [params] = useSearchParams()
  const [wanted] = useState(() => ordering.is_open && findToAdd(days, params.get('add')))
  const [date, setDate] = useState(() => (wanted?.day ?? days.find(canOrder) ?? days.find((day) => !day.is_closed) ?? days[0]).date)
  // Portions by menu dish. Every day has its own dishes, so changing the day keeps what was chosen.
  const [portions, setPortions] = useState(() => (wanted ? { [wanted.item.menu_item_id]: 1 } : {}))
  const [isOrdering, setIsOrdering] = useState(false)
  const navigate = useNavigate()
  const client = useQueryClient()

  const day = days.find((item) => item.date === date) ?? days[0]
  const chosen = day.items.filter((item) => portions[item.menu_item_id] > 0).map((item) => ({ ...item, quantity: portions[item.menu_item_id] }))
  const count = chosen.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = chosen.reduce((sum, item) => sum + item.quantity * item.price_paisa, 0)
  const setQuantity = (id, quantity) => {
    downloadForm().catch(() => {})
    setPortions((now) => ({ ...now, [id]: quantity }))
  }
  const isOff = day.is_closed || !ordering.is_open

  const afterOrder = (order) => {
    client.setQueryData(['tracking', order.tracking_code], order)
    client.invalidateQueries({ queryKey: ['public-menu', slug] })
    // Someone who goes back while the next page is still downloading must not order the same again.
    setPortions({})
    setIsOrdering(false)
    // The backend uses today's price. The next page compares, and says so if the customer saw another total.
    navigate(`/track/${order.tracking_code}`, { state: { seenTotal: subtotal + kitchen.delivery_fee_paisa } })
  }

  return (
    <div data-theme={kitchen.menu_theme} className="menu-page">
      <title>{`${kitchen.name}: this week's menu`}</title>
      <meta name="description" content={`Home cooked food${kitchen.area ? ` from ${kitchen.area}` : ''}. See the menu of the next seven days and order online.`} />
      <header className="on-dark rounded-dialog bg-primary p-6 text-surface md:p-8">
        <h1 dir="auto" className="text-5xl">{kitchen.name}<Dot /></h1>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mt-8">
          <p className="text-lg">{kitchen.area ? `Home cooked in ${kitchen.area}.` : 'Home cooked.'} Order at least one evening before.</p>
          {kitchen.phone && <Button look="light" icon={Phone} href={`tel:${kitchen.phone}`}>Call {kitchen.phone}</Button>}
        </div>
      </header>
      {kitchen.is_demo && <p className="mt-4 rounded-card bg-turmeric-tint px-4 py-3">This is a demo kitchen. Its dishes and prices are examples, and no food is delivered.</p>}
      {!ordering.is_open && (
        <div className="mt-4"><Alert tone="attention" title="No more orders this month">This kitchen has taken all the orders it can for this month. You can still look at the menu.</Alert></div>
      )}
      <Tabs
        label="Day"
        panelId="menu-day"
        value={day.date}
        onChange={setDate}
        className="my-6"
        items={days.map((item) => ({ value: item.date, label: dayNameShort(item.date), note: shortDate(item.date), muted: !canOrder(item) }))}
      />
      <section id="menu-day" role="tabpanel" aria-label={longDate(day.date)}>
        <h2 className="text-3xl">{longDate(day.date)}</h2>
        <p className="mt-1 text-muted">{day.is_closed ? 'Orders for this day are closed.' : `Order before ${momentText(day.closes_at)}.`}</p>
        {day.items.length === 0 ? (
          <EmptyState title={`Nothing on ${dayName(day.date)}`}>The kitchen has no dishes on this day. Try another day.</EmptyState>
        ) : (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {day.items.map((item) => (
              <MenuDish key={item.menu_item_id} dish={item} quantity={portions[item.menu_item_id] ?? 0} disabled={isOff} onChange={(quantity) => setQuantity(item.menu_item_id, quantity)} />
            ))}
          </ul>
        )}
      </section>
      {!isOff && day.items.length > 0 && (
        <div className="order-bar sticky bottom-0 -mx-4 mt-8 border-t border-line bg-surface px-4 pt-3 md:mx-0 md:rounded-t-card md:px-6 md:shadow-float">
          <div className="flex items-center justify-between gap-4">
            <p aria-live="polite" className="min-w-0">
              <Money paisa={subtotal + (count > 0 ? kitchen.delivery_fee_paisa : 0)} className="block text-2xl font-medium" />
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
        <Suspense fallback={<Skeleton rows={5} />}>
          <OrderForm slug={slug} kitchen={kitchen} date={day.date} items={chosen} subtotal={subtotal} onQuantity={setQuantity} onDone={afterOrder} hasOtherDays={Object.entries(portions).some(([id, quantity]) => quantity > 0 && !day.items.some((item) => String(item.menu_item_id) === id))} />
        </Suspense>
      </Drawer>
    </div>
  )
}
