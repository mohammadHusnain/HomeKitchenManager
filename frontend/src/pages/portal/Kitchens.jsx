import { useSearchParams } from 'react-router'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { DishPhoto } from '../../components/Photo.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { SearchInput } from '../../components/SearchInput.jsx'
import { EmptyState } from '../../components/States.jsx'
import { cx } from '../../lib/cx.js'
import { usePlace } from '../../lib/place.js'
import { useBrowseKitchens } from '../../lib/queries.js'
import { KitchenMessageButton } from '../messages/StartButton.jsx'
import { PlaceFilter } from './PlaceFilter.jsx'
import { MenuLinks, PageButtons, pageNumber } from './MenuParts.jsx'

/** Every kitchen, to look at its menu or to ask it something. */
export default function Kitchens() {
  const [params, setParams] = useSearchParams()
  const place = usePlace()
  const filters = { search: (params.get('search') ?? '').slice(0, 80), page: pageNumber(params) }
  const kitchens = useBrowseKitchens({ ...filters, place })
  const update = (part) => setParams(Object.fromEntries(Object.entries({ ...filters, page: '', ...part }).filter(([, value]) => value)), { replace: true })
  return (
    <>
      <PageTitle title="Kitchens">Look at the menu of one kitchen, or ask the cook before you order.</PageTitle>
      <MenuLinks />
      <PlaceFilter onChange={() => update({})} />
      <div className="mb-6 rounded-card bg-surface p-4"><Field label="Search" className="sm:w-1/2"><SearchInput key={filters.search ? 'filtered' : 'all'} value={filters.search} placeholder="Kitchen or area" onSearch={(search) => update({ search })} /></Field></div>
      <QueryView query={kitchens}>
        {(data) => (data.kitchens.length === 0 ? (
          <EmptyState title="No kitchen found" action={filters.search && <Button look="quiet" onClick={() => setParams({}, { replace: true })}>Show all kitchens</Button>}>{filters.search ? 'Try another name or area.' : place ? 'No kitchen serves this place yet. Try a place nearby.' : 'Kitchens appear here as soon as they join.'}</EmptyState>
        ) : (
          <div aria-busy={kitchens.isPlaceholderData}>
            <p role="status" className="mb-4 text-muted">{data.total} {data.total === 1 ? 'kitchen' : 'kitchens'}</p>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{data.kitchens.map((kitchen) => <Kitchen key={kitchen.slug} kitchen={kitchen} />)}</ul>
            <PageButtons data={data} onTurn={(page) => { update({ page: String(page) }); window.scrollTo({ top: 0 }) }} />
          </div>
        ))}
      </QueryView>
    </>
  )
}

function Kitchen({ kitchen }) {
  const { name, slug, area, dishes, dish_count } = kitchen
  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-card bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 dir="auto" className="text-xl">{name}</h2>
          <p dir="auto" className="text-sm text-muted">{area || 'Area not given'}{kitchen.distance_km > 0 && `, about ${kitchen.distance_km} km away`}</p>
        </div>
        {kitchen.is_demo && <Badge>Demo</Badge>}
      </div>
      {dishes.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {dishes.map((dish) => <li key={dish.dish_name} className="min-w-0"><div className="aspect-4/3 overflow-hidden rounded-control"><DishPhoto dish={dish} sizes="120px" /></div><p dir="auto" className="mt-1 truncate text-sm">{dish.dish_name}</p></li>)}
        </ul>
      )}
      <p className={cx('text-sm', dish_count === 0 && 'text-muted')}>
        {dish_count === 0 ? 'Nothing to order this week. You can still ask the cook.' : <>{dish_count} {dish_count === 1 ? 'dish' : 'dishes'} this week. Delivery {kitchen.delivery_fee_paisa === 0 ? 'is free' : <Money paisa={kitchen.delivery_fee_paisa} />}{kitchen.place && ` up to ${kitchen.delivery_km} km`}.</>}
      </p>
      <div className="mt-auto flex flex-wrap gap-2">
        {dish_count > 0 && <Button to={`/portal/menu/kitchens/${slug}`} aria-label={`See the menu: ${name}`}>See the menu</Button>}
        <KitchenMessageButton slug={slug} aria-label={`Ask the cook: ${name}`}>Ask the cook</KitchenMessageButton>
      </div>
    </li>
  )
}
