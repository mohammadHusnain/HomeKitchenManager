import { useState } from 'react'
import { Alert } from '../../components/Alert.jsx'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { MenuDish } from '../../components/MenuDish.jsx'
import { Money } from '../../components/Money.jsx'
import { Reveal } from '../../components/Reveal.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import { ProductFilm } from './ProductFilm.jsx'

const biryani = { menu_item_id: 1, dish_name: 'Chicken biryani', category: 'rice', description: 'Served with raita.', price_paisa: 40000, portions_left: 5 }
const daal = { menu_item_id: 2, dish_name: 'Daal chawal', category: 'curry', description: 'Yellow lentils and rice.', price_paisa: 22000, portions_left: 12 }
const naan = { menu_item_id: 3, dish_name: 'Garlic naan', category: 'bread', description: '', price_paisa: 6000, portions_left: 0 }
const kheer = { menu_item_id: 4, dish_name: 'Kheer', category: 'sweets', description: 'A small bowl.', price_paisa: 15000, portions_left: 2 }
const week = [
  { value: 'tue', label: 'Tue', dishes: [biryani, daal, naan] },
  { value: 'wed', label: 'Wed', dishes: [daal, kheer] },
  { value: 'thu', label: 'Thu', dishes: [biryani, kheer] },
]
const facts = [
  ['No app and no account', 'Customers open the link, choose a day and order.'],
  ['Portions count down', 'When a dish is sold out, nobody can order it.'],
  ['A private tracking page', 'They see when the food is cooking, so they do not have to ask.'],
]

export function SampleMenu() {
  const [day, setDay] = useState('tue')
  const [chosen, setChosen] = useState({ 1: 2 })
  const [wasSent, setWasSent] = useState(false)
  const { dishes } = week.find((item) => item.value === day)
  const total = dishes.reduce((sum, dish) => sum + (chosen[dish.menu_item_id] ?? 0) * dish.price_paisa, 0)
  const choose = (id) => (quantity) => { setWasSent(false); setChosen({ ...chosen, [id]: quantity }) }

  return (
    <section aria-labelledby="menu-title" className="mx-auto max-w-page px-4 py-16 md:px-6 lg:py-24">
      <Reveal className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="lg:order-2 lg:col-span-5">
          <h2 id="menu-title" className="text-3xl">Your customers get one link</h2>
          <dl className="mt-6 border-t border-line">
            {facts.map(([name, text]) => (
              <div key={name} className="border-b border-line py-4">
                <dt className="font-semibold">{name}</dt>
                <dd className="text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-card border border-line bg-surface p-4 md:p-6 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="font-heading text-xl font-bold">Sample kitchen</p>
            <Badge tone="attention">Sample</Badge>
          </div>
          <Tabs label="Day" panelId="sample-dishes" value={day} onChange={(value) => { setDay(value); setWasSent(false) }} items={week.map((item) => ({ ...item, note: `${item.dishes.length} dishes` }))} />
          <div id="sample-dishes" role="tabpanel" aria-label="Dishes">
            <ul>
              {dishes.map((dish) => <MenuDish key={dish.menu_item_id} dish={dish} quantity={chosen[dish.menu_item_id] ?? 0} onChange={choose(dish.menu_item_id)} />)}
            </ul>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-control pt-4">
            <p className="text-lg">Total <Money paisa={total} className="font-semibold" /></p>
            <Button disabled={total === 0} onClick={() => setWasSent(true)}>Place order</Button>
          </div>
          <div role="status" className="mt-3">{wasSent && <Alert title="This is a sample">Nothing was ordered. Your real menu works the same way.</Alert>}</div>
        </div>
      </Reveal>
      <div className="mt-16 border-t border-line pt-16 lg:mt-24 lg:pt-24"><ProductFilm /></div>
    </section>
  )
}
