import { isArea } from '@shared/places.js'
import { PlacePicker } from '../../components/PlacePicker.jsx'
import { choosePlace, usePlace } from '../../lib/place.js'

/** Where the food should go. The first page, the menu and the kitchens all follow it. */
export function PlaceFilter({ onChange }) {
  const place = usePlace()
  const change = (next) => { choosePlace(next); onChange?.() }
  return (
    <div className="mb-6 rounded-card bg-surface p-4">
      <PlacePicker isFilter value={place} onChange={change} help={isArea(place) ? 'You see the kitchens that deliver here.' : undefined} />
    </div>
  )
}
