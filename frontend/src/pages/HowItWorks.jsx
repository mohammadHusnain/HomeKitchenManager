import { Badge, StatusBadge } from '../components/Badge.jsx'
import { Button } from '../components/Button.jsx'
import { Money } from '../components/Money.jsx'
import { OrderSteps } from '../components/OrderSteps.jsx'
import { PageHead } from '../components/PageHead.jsx'
import { PriceBar } from '../components/PriceBar.jsx'
import { Dot, Reveal } from '../components/Reveal.jsx'
import { StatNumber } from '../components/StatNumber.jsx'
import { Table } from '../components/Table.jsx'
import { WeekGrid } from '../components/WeekGrid.jsx'
import { cx } from '../lib/cx.js'

const ingredients = [
  { id: 1, name: 'Chicken', quantity: '2 kg', cost: 130000 },
  { id: 2, name: 'Rice', quantity: '1.5 kg', cost: 52500 },
  { id: 3, name: 'Cooking oil', quantity: '0.3 litre', cost: 16500 },
]
const days = [
  { date: '2026-01-05', dishes: 'Chicken biryani, 20 portions' },
  { date: '2026-01-06', dishes: 'Daal chawal, 15 portions' },
  { date: '2026-01-07', dishes: 'Closed' },
]

const steps = [
  {
    title: 'Write down your ingredient prices',
    text: 'Add each ingredient once, such as chicken at Rs 650 per kg. When a price changes, change it in one place.',
    show: (
      <Table caption="Ingredients of one batch of biryani" rows={ingredients} columns={[
        { key: 'name', label: 'Ingredient', lead: true },
        { key: 'quantity', label: 'For 10 portions', number: true },
        { key: 'cost', label: 'Cost', number: true, render: (row) => <Money paisa={row.cost} /> },
      ]} />
    ),
  },
  {
    title: 'Add a dish and its recipe',
    text: 'Choose the ingredients, the quantities and a selling price. You see at once what one portion costs and what is left for you.',
    show: <PriceBar large price={40000} ingredients={23000} packaging={2000} other={1500} />,
  },
  {
    title: 'Plan the week',
    text: 'Put dishes on each day and decide how many portions you can cook. Next week, copy the plan in one click.',
    show: <WeekGrid days={days} showDates={false} label="Three sample days">{(day) => day.dishes}</WeekGrid>,
  },
  {
    title: 'Share one link',
    text: 'Send your menu link on WhatsApp. It always shows the current week, so you never type the menu again.',
    show: <p className="rounded-control border border-control bg-page px-4 py-3 font-semibold break-all">your-website/k/your-kitchen</p>,
  },
  {
    title: 'Customers order',
    text: 'They choose a day and their dishes, without an account. The website refuses an order when the portions are gone or the closing time has passed.',
    show: (
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status="new" />
        <span>Chicken biryani, 2 portions</span>
        <Money paisa={80000} className="font-semibold" />
        <Badge>Not paid</Badge>
      </div>
    ),
  },
  {
    title: 'Accept, cook and deliver',
    text: 'Move each order forward with one tap. The customer follows it on a private page. They pay you by cash or bank transfer, not through the website.',
    show: <OrderSteps status="cooking" />,
  },
  {
    title: 'See what you earned',
    text: 'The weekly report counts delivered orders only. It shows the profit of every dish, and keeps the cost from the day of the order.',
    show: (
      <>
        <div className="mb-4 grid grid-cols-2 gap-4">
          <StatNumber label="Revenue" note="40 portions of biryani"><Money paisa={1600000} /></StatNumber>
          <StatNumber label="Profit" tone="good"><Money paisa={540000} /></StatNumber>
        </div>
        <PriceBar price={1600000} cost={1060000} priceLabel="revenue" />
      </>
    ),
  },
]

// Every third step or so stands on a brand color, so the long page has a rhythm.
const looks = ['bg-page', 'bg-turmeric', 'bg-page', 'bg-aubergine text-surface', 'bg-page', 'bg-coriander text-surface', 'bg-page']

export default function HowItWorks() {
  return (
    <div className="bg-surface">
      <PageHead title="How it works" description="Seven steps, from ingredient prices to a weekly profit report. Set your dishes up once, then repeat a short routine." />
      <div className="mx-auto max-w-page px-4 pt-12 pb-24 md:px-6 lg:pt-24">
        <h1 className="max-w-menu text-6xl">Set up once, then repeat a short routine<Dot /></h1>
        <p className="mt-6 max-w-text text-lg text-muted md:text-xl">These are the seven steps, with sample numbers for chicken biryani. The prices are examples, not market rates.</p>
        <ol className="mt-12 flex flex-col gap-4 md:gap-6 lg:mt-24">
          {steps.map((step, index) => (
            <Reveal as="li" key={step.title} className={cx('grid gap-8 rounded-dialog p-6 md:p-12 lg:grid-cols-2 lg:gap-16', looks[index])}>
              <div className="flex flex-col justify-between gap-6 lg:gap-16">
                <span aria-hidden="true" className="text-6xl font-medium tracking-tight">{index + 1}</span>
                <div>
                  <h2 className="text-3xl md:text-4xl">{step.title}</h2>
                  <p className="mt-4 max-w-form text-lg">{step.text}</p>
                </div>
              </div>
              <div className="min-w-0 self-center rounded-card bg-surface p-4 text-ink md:p-6">{step.show}</div>
            </Reveal>
          ))}
        </ol>
        <div className="mt-24 flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-5xl">Begin with one dish<Dot /></h2>
          <Button size="large" to="/signup">Start free</Button>
        </div>
      </div>
    </div>
  )
}
