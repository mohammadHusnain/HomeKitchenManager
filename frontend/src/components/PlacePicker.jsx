import { cities } from '@shared/places.js'
import { cx } from '../lib/cx.js'
import { useIsReady } from '../lib/useIsReady.js'
import { Field } from './Field.jsx'
import { Select } from './Inputs.jsx'

const options = (areas) => areas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)

/**
 * First the city, then the area or village in it. The value is '' or a city ("shahkot") or an area ("shahkot/chak-82-rb").
 * It waits for its script, so a choice made in the first moment of the front page is never lost.
 * As a filter, a city alone is a full answer. In a form, `isFilter` is off and an area must be chosen.
 */
export function PlacePicker({ value, onChange, error, help, isFilter = false, className }) {
  const isReady = useIsReady()
  const city = cities.find((row) => value === row.id || value.startsWith(`${row.id}/`))
  const groups = city ? [...Map.groupBy(city.areas, (area) => area.group)] : []
  return (
    <div className={cx('grid', isFilter ? 'grid-cols-2 gap-3' : 'gap-4 sm:grid-cols-2', className)}>
      <Field label="City" error={city ? undefined : error}>
        <Select value={city?.id ?? ''} disabled={!isReady} onChange={(event) => onChange(event.target.value)}>
          <option value="">{isFilter ? 'All cities' : 'Choose a city'}</option>
          {cities.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
        </Select>
      </Field>
      <Field label="Area or village" help={help} error={city ? error : undefined}>
        <Select value={city && value !== city.id ? value : ''} disabled={!isReady || !city} onChange={(event) => onChange(event.target.value || city.id)}>
          <option value="">{!city ? 'First choose a city' : isFilter ? `All of ${city.name}` : 'Choose an area'}</option>
          {groups.map(([group, areas]) => (group ? <optgroup key={group} label={group}>{options(areas)}</optgroup> : options(areas)))}
        </Select>
      </Field>
    </div>
  )
}
