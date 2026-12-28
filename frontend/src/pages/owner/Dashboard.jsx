import { Link } from 'react-router'
import { Check } from 'lucide-react'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { PriceBar } from '../../components/PriceBar.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { StatNumber, StatRow } from '../../components/StatNumber.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { longDate, shortDate, weekRange } from '../../lib/dates.js'
import { useDashboard, useIngredients, useKitchen, useMenu } from '../../lib/queries.js'

/** Today comes first: what to answer, what to cook, then what the week earned. */
export default function Dashboard() {
  const dashboard = useDashboard()
  return (
    <>
      <PageTitle title="Dashboard">{dashboard.data && longDate(dashboard.data.today)}</PageTitle>
      <FirstSteps />
      <QueryView query={dashboard} rows={6}>
        {(data) => (
          <div className="grid gap-4 md:gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7"><NewOrders orders={data.new_orders} /></div>
            <div className="lg:col-span-5"><CookToday data={data} /></div>
            <div className="lg:col-span-12"><Week week={data.week} best={data.best_dish} /></div>
          </div>
        )}
      </QueryView>
    </>
  )
}

/** A short list for a new kitchen. It disappears when everything is done. */
function FirstSteps() {
  const kitchen = useKitchen()
  const ingredients = useIngredients()
  const menu = useMenu('')
  if (!kitchen.data || !ingredients.data || !menu.data) return null
  const steps = [
    { done: ingredients.data.length > 0, label: 'Add your ingredients', to: '/app/ingredients', text: 'What you buy and what it costs.' },
    { done: kitchen.data.usage.active_dishes > 0, label: 'Add your first dish', to: '/app/dishes/new', text: 'Its recipe shows what one portion earns.' },
    { done: kitchen.data.kitchen.phone !== '', label: 'Fill in your kitchen details', to: '/app/settings', text: 'Phone, area, delivery fee and closing time.' },
    { done: menu.data.days.some((day) => day.items.length > 0) || kitchen.data.usage.orders_this_month > 0, label: 'Plan your week', to: '/app/menu', text: 'Then share the link with your customers.' },
  ]
  if (steps.every((step) => step.done)) return null
  const next = steps.findIndex((step) => !step.done)
  return (
    <Card title="Set up your kitchen" className="mb-6 md:p-8">
      <ol className="flex flex-col">
        {steps.map((step, index) => (
          <li key={step.to} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3 last:border-0 last:pb-0">
            <span aria-hidden="true" className={step.done ? 'flex size-8 items-center justify-center rounded-full bg-coriander text-surface' : 'flex size-8 items-center justify-center rounded-full border border-control font-semibold'}>{step.done ? <Check className="size-4" /> : index + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{step.label}{step.done && <span className="sr-only">, done</span>}</span>
              <span className="text-muted">{step.text}</span>
            </span>
            {!step.done && <Button look={index === next ? 'main' : 'quiet'} to={step.to} aria-label={`Open: ${step.label}`}>Open</Button>}
          </li>
        ))}
      </ol>
    </Card>
  )
}

function NewOrders({ orders }) {
  return (
    <section aria-labelledby="new-orders" className="on-dark h-full rounded-dialog bg-aubergine p-4 text-surface md:p-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="new-orders" className="text-3xl">{orders.length === 0 ? 'Orders to answer' : `Orders to answer: ${orders.length}`}</h2>
        <Link to="/app/orders" className="rounded-control text-surface underline decoration-turmeric decoration-2 underline-offset-8">All orders</Link>
      </div>
      {orders.length === 0 ? <p className="text-lg">No order is waiting for you. New ones appear here by themselves.</p> : (
        <ul className="flex flex-col gap-3">
          {orders.slice(0, 6).map((order) => (
            <li key={order.id} className="ticket flex items-center justify-between gap-3 bg-surface p-4 text-ink md:pr-6 md:pl-8">
              <span className="min-w-0">
                <span dir="auto" className="block text-lg font-semibold">{order.customer_name}</span>
                <span className="text-muted">{order.portions === 1 ? '1 portion' : `${order.portions} portions`} for {shortDate(order.delivery_date)}, <Money paisa={order.total_paisa} /></span>
              </span>
              <Button to={`/app/orders?order=${order.id}`} aria-label={`Answer the order from ${order.customer_name}`}>Answer</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CookToday({ data }) {
  return (
    <section aria-labelledby="cook-today" className="h-full rounded-dialog bg-turmeric p-6 md:p-8">
      <h2 id="cook-today" className="text-3xl">To cook today</h2>
      <p className="mt-4"><span className="text-6xl font-medium tabular-nums">{data.portions_to_cook}</span> <span className="text-lg">{data.portions_to_cook === 1 ? 'portion' : 'portions'}</span></p>
      {data.dishes_to_cook.length > 0 && (
        <ul className="mt-6">
          {data.dishes_to_cook.map((dish) => <li key={dish.dish_name} className="flex justify-between gap-4 border-t border-ink/30 py-3 text-lg"><span dir="auto" className="min-w-0">{dish.dish_name}</span><span className="font-semibold tabular-nums">{dish.portions}</span></li>)}
        </ul>
      )}
      <p className="mt-4 border-t border-ink/30 pt-4">{data.today_orders_count === 1 ? '1 order' : `${data.today_orders_count} orders`} for today in total.</p>
    </section>
  )
}

function Week({ week, best }) {
  const isLoss = week.profit_paisa < 0
  return (
    <Card className="md:p-8" title={`This week, ${weekRange(week.week_start, week.week_end)}`} action={<TextLink to="/app/reports">Profit report</TextLink>}>
      {week.orders_count === 0 ? <p className="text-muted">Nothing is delivered yet this week. Profit is counted when you mark an order as delivered.</p> : (
        <div className="flex flex-col gap-6">
          <StatRow>
            <StatNumber label={isLoss ? 'Loss' : 'Profit'} tone={isLoss ? 'bad' : 'good'} large><Money paisa={Math.abs(week.profit_paisa)} /></StatNumber>
            <StatNumber label="Delivered" note={week.orders_count === 1 ? 'In 1 order' : `In ${week.orders_count} orders`}>{week.portions === 1 ? '1 portion' : `${week.portions} portions`}</StatNumber>
            {best && <StatNumber label="Best dish" note={<><Money paisa={best.profit_paisa} /> profit</>}><span dir="auto">{best.dish_name}</span></StatNumber>}
          </StatRow>
          <PriceBar large price={week.revenue_paisa} cost={week.cost_paisa} priceLabel="sales" />
        </div>
      )}
    </Card>
  )
}
