import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { sevenDays } from '@shared/dates.js'
import { Button } from '../../components/Button.jsx'
import { Field } from '../../components/Field.jsx'
import { Input, Select } from '../../components/Inputs.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { categories } from '../../lib/categories.js'
import { longDate, todayInPakistan } from '../../lib/dates.js'
import { useBrowse } from '../../lib/queries.js'
import { DishGrid } from './PortalDish.jsx'

/** The names of the orders that the backend knows. */
const orderNames = { soonest: 'Next day first', popular: 'Ordered most', newest: 'Newest', cheapest: 'Lowest price', dearest: 'Highest price' }

/** Every filter is in the address, so a reload or the back button keeps it. */
export default function Menu() {
  const [params, setParams] = useSearchParams()
  const days = sevenDays(todayInPakistan(new Date()))
  const oneOf = (name, allowed) => (allowed.includes(params.get(name)) ? params.get(name) : '')
  const filters = {
    search: (params.get('search') ?? '').slice(0, 80), category: oneOf('category', categories.map((row) => row.value)), date: oneOf('date', days), sort: oneOf('sort', Object.keys(orderNames)),
    page: /^[1-9]\d{0,3}$/.test(params.get('page') ?? '') ? params.get('page') : '',
  }
  const dishes = useBrowse(filters)
  const update = (part) => setParams(Object.fromEntries(Object.entries({ ...filters, page: '', ...part }).filter(([, value]) => value)), { replace: true })
  const isFiltered = Boolean(filters.search || filters.category || filters.date)
  const turn = (page) => { update({ page: String(page) }); window.scrollTo({ top: 0 }) }

  return (
    <>
      <PageTitle title="Menu">All dishes that you can order for the next seven days.</PageTitle>
      <div className="mb-6 grid grid-cols-2 gap-4 rounded-card bg-surface p-4 lg:grid-cols-4">
        <Field label="Search" className="col-span-2 lg:col-span-1"><SearchInput key={isFiltered ? 'filtered' : 'all'} value={filters.search} onSearch={(search) => update({ search })} /></Field>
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
          <EmptyState plate="palak" title="No dish fits" action={<Button look="quiet" onClick={() => setParams({}, { replace: true })}>Show all dishes</Button>}>{isFiltered ? 'Try another word, category or day.' : 'Dishes appear here as soon as a cook puts them on the menu.'}</EmptyState>
        ) : (
          <div aria-busy={dishes.isPlaceholderData}>
            <p role="status" className="mb-4 text-muted">{data.total} {data.total === 1 ? 'dish' : 'dishes'}{data.dishes.some((dish) => dish.kitchen.is_demo) && '. Demo kitchens show example prices, and nobody cooks those orders.'}</p>
            <DishGrid dishes={data.dishes} heading="h2" />
            {data.pages > 1 && (
              <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4">
                <Button look="quiet" disabled={data.page <= 1} onClick={() => turn(data.page - 1)}>Back</Button>
                <span className="tabular-nums">Page {data.page} of {data.pages}</span>
                <Button look="quiet" disabled={data.page >= data.pages} onClick={() => turn(data.page + 1)}>Next</Button>
              </nav>
            )}
          </div>
        ))}
      </QueryView>
    </>
  )
}

/** Searches when the person stops typing for a moment, not after every letter. */
function SearchInput({ value, onSearch }) {
  const [text, setText] = useState(value)
  useEffect(() => {
    if (text.trim() === value) return undefined
    const timer = setTimeout(() => onSearch(text.trim()), 300)
    return () => clearTimeout(timer)
  })
  return <Input type="search" maxLength={80} placeholder="Dish or kitchen" value={text} onChange={(event) => setText(event.target.value)} />
}
