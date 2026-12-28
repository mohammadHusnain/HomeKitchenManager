import { cities, distanceKm, servesPlace } from '@shared/places.js'
import { Button } from '../../components/Button.jsx'
import { PlacePicker } from '../../components/PlacePicker.jsx'
import { Headline, Reveal } from '../../components/Reveal.jsx'
import { StreetMap } from '../../components/StreetMap.jsx'
import { choosePlace, usePlace } from '../../lib/place.js'

const countText = (count) => (count === 0 ? 'No kitchen' : count === 1 ? '1 kitchen' : `${count} kitchens`)

/** The picker and the map say the same. The map is for the eyes and the mouse, the picker also works with the keyboard and a screen reader. */
export function Places({ forSale }) {
  const place = usePlace()
  const city = cities.find((row) => place === row.id || place.startsWith(`${row.id}/`)) ?? cities[0]
  const kitchens = forSale.kitchens
  const serving = kitchens.filter((kitchen) => servesPlace(kitchen, place))
  const chosen = city.areas.find((area) => area.id === place)
  const nearest = chosen && serving.map((kitchen) => ({ ...kitchen, km: distanceKm(kitchen.place, place) })).toSorted((a, b) => a.km - b.km)[0]

  return (
    <section id="places" aria-labelledby="places-title" className="overflow-clip bg-page">
      <div className="mx-auto grid max-w-page items-center gap-12 px-4 py-16 md:px-6 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-5">
          <Headline id="places-title" className="text-5xl">Where should we deliver</Headline>
          <p className="mt-4 mb-8 text-lg text-muted">Shahkot and its villages first, then Faisalabad and parts of Lahore.</p>
          <PlacePicker isFilter value={place} onChange={choosePlace} />
          <div role="status" className="mt-6 mb-6 min-h-20">
            {forSale.status === 'ready' && (
              <>
                <p className="text-xl font-medium">{!place ? `${countText(kitchens.length)} on the map` : chosen ? `${countText(serving.length)} ${serving.length > 1 ? 'deliver' : 'delivers'} to ${chosen.name}` : `${countText(serving.length)} in ${city.name}`}</p>
                {nearest && <p className="mt-1 text-muted">The nearest is <span dir="auto">{nearest.name}</span>, {nearest.km < 1 ? 'in the same area' : `about ${Math.round(nearest.km)} km away`}.</p>}
              </>
            )}
          </div>
          <Button size="large" href="#dishes">See the dishes</Button>
        </div>
        <Reveal className="lg:col-span-7">
          <StreetMap city={city} chosen={chosen} kitchens={kitchens} onChoose={choosePlace} />
          <p className="mt-3 text-sm text-muted">Green dots are kitchens, and the light circles show how far they deliver. Village positions are close, not exact. <span className="hidden pointer-coarse:inline">Use two fingers to move the map.</span></p>
        </Reveal>
      </div>
    </section>
  )
}
