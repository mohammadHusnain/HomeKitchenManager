import { useParams, useSearchParams } from 'react-router'
import { sevenDays } from '@shared/dates.js'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { Select } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { SearchInput } from '../../components/SearchInput.jsx'
import { EmptyState } from '../../components/States.jsx'
import { categories } from '../../lib/categories.js'
import { longDate, todayInPakistan } from '../../lib/dates.js'
import { usePlace } from '../../lib/place.js'
import { useBrowse } from '../../lib/queries.js'
import { KitchenMessageButton } from '../messages/StartButton.jsx'
import { MenuLinks, PageButtons, pageNumber } from './MenuParts.jsx'
import { PlaceFilter } from './PlaceFilter.jsx'
import { DishGrid } from './PortalDish.jsx'

/** The names of the orders that the backend knows. */
const orderNames = { soonest: 'Next day first', popular: 'Ordered most', newest: 'Newest', cheapest: 'Lowest price', dearest: 'Highest price' }

/** The dishes of all kitchens, or of the one in the address. Every filter is in the address too, so a reload or the back button keeps it. */
export default function Menu() {
  const { slug } = useParams()
  const place = usePlace()
  const [params, setParams] = useSearchParams()
  const days = sevenDays(todayInPakistan(new Date()))
  const oneOf = (name, allowed) => (allowed.includes(params.get(name)) ? params.get(name) : '')
  const filters = {
    search: (params.get('search') ?? '').slice(0, 80), category: oneOf('category', categories.map((row) => row.value)), date: oneOf('date', days), sort: oneOf('sort', Object.keys(orderNames)),
    page: pageNumber(params),
  }
  const dishes = useBrowse({ ...filters, kitchen: slug, place: slug ? '' : place })
  const kitchen = slug && dishes.data?.kitchen
  const update = (part) => setParams(Object.fromEntries(Object.entries({ ...filters, page: '', ...part }).filter(([, value]) => value)), { replace: true })
  const isFiltered = Boolean(filters.search || filters.category || filters.date)
  const turn = (page) => { update({ page: String(page) }); window.scrollTo({ top: 0 }) }

  return (
    <>
      {slug
        ? <PageTitle title={kitchen?.name ?? 'Kitchen'} action={kitchen && <KitchenMessageButton look="main" slug={slug}>Ask the cook</KitchenMessageButton>}>{kitchen && <KitchenFacts kitchen={kitchen} />}</PageTitle>
        : <PageTitle title="Menu">All dishes that you can order for the next seven days.</PageTitle>}
      <MenuLinks />
      {!slug && <PlaceFilter onChange={() => update({})} />}
      <div className="mb-6 grid grid-cols-2 gap-4 rounded-card bg-surface p-4 lg:grid-cols-4">
        <Field label="Search" className="col-span-2 lg:col-span-1"><SearchInput key={isFiltered ? 'filtered' : 'all'} value={filters.search} placeholder={slug ? 'Dish' : 'Dish or kitchen'} onSearch={(search) => update({ search })} /></Field>
        <Field label="Category">
          <Select value={filters.category} onChange={(event) => update({ category: event.target.value })}>
            <option value="">All</option>
            {categories.map((row) => <option key={row.value} value={row.value}>{row.label}</option>)}
          </Select>
        </Field>
        <Field label="Day">
          <Select value={filters.date} onChange={(event) => update({ date: event.target.value })}>
            <option value="">Any day</option>
            {days.map((day) => <option key={day} value={day}>{longDate(day)}</option>)}
          </Select>
        </Field>
        <Field label="Sort by" className="col-span-2 lg:col-span-1">
          <Select value={filters.sort || 'soonest'} onChange={(event) => update({ sort: event.target.value })}>
            {Object.entries(orderNames).map(([name, label]) => <option key={name} value={name}>{label}</option>)}
          </Select>
        </Field>
      </div>
      <QueryView query={dishes} rows={8}>
        {(data) => (data.dishes.length === 0 ? (
          <EmptyState plate="palak" title="No dish fits" action={<Button look="quiet" onClick={() => setParams({}, { replace: true })}>Show all dishes</Button>}>{isFiltered ? 'Try another word, category or day.' : place && !slug ? 'No kitchen for this place has an open menu. Try a place nearby.' : 'Dishes appear here as soon as a cook puts them on the menu.'}</EmptyState>
        ) : (
          <div aria-busy={dishes.isPlaceholderData}>
            <p role="status" className="mb-4 text-muted">{data.total} {data.total === 1 ? 'dish' : 'dishes'}{data.dishes.some((dish) => dish.kitchen.is_demo) && '. Demo kitchens show example prices, and nobody cooks those orders.'}</p>
            <DishGrid dishes={data.dishes} heading="h2" />
            <PageButtons data={data} onTurn={turn} />
          </div>
        ))}
      </QueryView>
    </>
  )
}

/** What a customer wants to know about a kitchen before ordering. */
function KitchenFacts({ kitchen }) {
  return <><span dir="auto">{kitchen.area && `${kitchen.area}. `}</span>Delivery {kitchen.delivery_fee_paisa === 0 ? 'is free' : <Money paisa={kitchen.delivery_fee_paisa} />}{kitchen.place && ` up to ${kitchen.delivery_km} km`}.</>
}
