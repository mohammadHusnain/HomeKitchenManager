import { LifeBuoy } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '../../components/Button.jsx'
import { CategoryPicture } from '../../components/CategoryPicture.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { categories } from '../../lib/categories.js'
import { useHome, useMe } from '../../lib/queries.js'
import { SupportButton } from '../messages/StartButton.jsx'
import { OpenOrder, OrderList } from './OrderCards.jsx'
import { PlaceFilter } from './PlaceFilter.jsx'
import { DishGrid } from './PortalDish.jsx'

export default function Home() {
  const { user } = useMe().data
  const home = useHome()
  return (
    <>
      <PageTitle title={`Hello, ${user.name.split(/\s+/)[0]}`} action={<Button to="/portal/menu">See the whole menu</Button>}>Home cooked food for the next seven days.</PageTitle>
      <PlaceFilter />
      <QueryView query={home} rows={6}>{(data) => <Content data={data} />}</QueryView>
    </>
  )
}

function Section({ id, title, more, children }) {
  return (
    <section aria-labelledby={id} className="mb-12">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-4"><h2 id={id} className="text-2xl">{title}</h2>{more && <TextLink to={more[0]}>{more[1]}</TextLink>}</div>
      {children}
    </section>
  )
}

function Content({ data }) {
  const hasDemo = data.next.some((dish) => dish.kitchen.is_demo)
  return (
    <>
      {data.open_orders.length > 0 && (
        <Section id="open-orders" title="Your orders now" more={['/portal/orders', 'All orders']}>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{data.open_orders.map((order) => <OpenOrder key={order.reference} order={order} />)}</ul>
        </Section>
      )}
      {data.categories.length > 0 && (
        <Section id="categories" title="What would you like?">
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {data.categories.map((row) => (
              <li key={row.name}>
                <Link to={`/portal/menu?category=${row.name}`} className="flex h-full flex-col items-center gap-2 rounded-card bg-surface p-3 text-center font-semibold text-ink no-underline transition-colors hover:bg-latte-tint">
                  <CategoryPicture category={row.name} className="size-16" />
                  <span>{categories.find((category) => category.value === row.name).label}<span className="block text-sm font-normal text-muted">{row.dishes} {row.dishes === 1 ? 'dish' : 'dishes'}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {data.next.length === 0 ? <EmptyState plate="biryani" title="No kitchen has an open menu right now">Dishes appear here as soon as a cook puts them on the menu.</EmptyState> : (
        <Section id="next" title="Cooking next" more={['/portal/menu', 'All dishes']}>
          {hasDemo && <p className="mb-4 text-muted">Some of these are demo kitchens. Their prices are examples, and nobody cooks those orders.</p>}
          <DishGrid dishes={data.next} />
        </Section>
      )}
      {data.popular.length > 0 && <Section id="popular" title="Ordered most" more={['/portal/menu?sort=popular', 'See more']}><DishGrid dishes={data.popular} /></Section>}
      {data.newest.length > 0 && <Section id="newest" title="New dishes" more={['/portal/menu?sort=newest', 'See more']}><DishGrid dishes={data.newest} /></Section>}
      {data.last_orders.length > 0 && <Section id="last-orders" title="Your last orders" more={['/portal/orders?state=finished', 'See all']}><OrderList orders={data.last_orders} /></Section>}
      <section aria-labelledby="help" className="flex flex-wrap items-center justify-between gap-6 rounded-dialog bg-coffee p-6 text-surface md:p-8">
        <div><h2 id="help" className="text-2xl">Do you need help?</h2><p className="mt-1">Write to us. You see the answer here at once.</p></div>
        <div className="flex flex-wrap gap-2"><SupportButton look="light" icon={LifeBuoy} /><Button look="light" to="/portal/messages">Your messages</Button></div>
      </section>
    </>
  )
}
