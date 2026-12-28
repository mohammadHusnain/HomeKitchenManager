import { useMemo } from 'react'
import { cities, deliversTo, distanceKm, isArea, placeName, servesPlace } from '@shared/places.js'
import { Button } from '../../components/Button.jsx'
import { PlacePicker } from '../../components/PlacePicker.jsx'
import { Headline, Reveal } from '../../components/Reveal.jsx'
import { cx } from '../../lib/cx.js'
import { choosePlace, usePlace } from '../../lib/place.js'

const WIDTH = 640
const HEIGHT = 480
const EDGE = 48
// One degree is this many kilometers here: north, and east.
const NORTH = 110.9
const EAST = 95

/** Puts all areas of a city on the picture. North is up, and both directions have the same scale. */
function drawCity(city) {
  const lats = city.areas.map((area) => area.lat)
  const lngs = city.areas.map((area) => area.lng)
  const [south, north, west, east] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)]
  const scale = Math.min((WIDTH - 2 * EDGE) / ((east - west) * EAST), (HEIGHT - 2 * EDGE) / ((north - south) * NORTH))
  const at = ({ lat, lng }) => ({ x: WIDTH / 2 + (lng - (west + east) / 2) * EAST * scale, y: HEIGHT / 2 - (lat - (south + north) / 2) * NORTH * scale })
  return { scale, dots: city.areas.map((area) => ({ ...area, ...at(area) })) }
}

const countText = (count) => (count === 0 ? 'No kitchen' : count === 1 ? '1 kitchen' : `${count} kitchens`)

/** The picker and the map say the same. The map is for the eyes and the mouse, the picker also works with the keyboard and a screen reader. */
export function Places({ forSale }) {
  const place = usePlace()
  const city = cities.find((row) => place === row.id || place.startsWith(`${row.id}/`)) ?? cities[0]
  const map = useMemo(() => drawCity(city), [city])
  const kitchens = forSale.kitchens
  const serving = kitchens.filter((kitchen) => servesPlace(kitchen, place))
  const chosen = isArea(place) ? map.dots.find((dot) => dot.id === place) : null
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
                <p className="text-xl font-medium">{!place ? `${countText(kitchens.length)} on the map` : chosen ? `${countText(serving.length)} ${serving.length === 1 ? 'delivers' : 'deliver'} to ${chosen.name}` : `${countText(serving.length)} in ${city.name}`}</p>
                {nearest && <p className="mt-1 text-muted">The nearest is <span dir="auto">{nearest.name}</span>, {nearest.km < 1 ? 'in the same area' : `about ${Math.round(nearest.km)} km away`}.</p>}
              </>
            )}
          </div>
          <Button size="large" href="#dishes">See the dishes</Button>
        </div>
        <Reveal className="lg:col-span-7">
          {/* The key starts the map again for another city. */}
          <svg key={city.id} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" className="map w-full rounded-dialog bg-latte">
            {map.dots.map((dot) => kitchens.filter((kitchen) => kitchen.place === dot.id).map((kitchen) => (
              <circle key={kitchen.slug} cx={dot.x} cy={dot.y} r={kitchen.delivery_km * map.scale} className={cx('map-reach', chosen && !deliversTo(kitchen, chosen.id) && 'opacity-30')} />
            )))}
            {map.dots.map((dot, index) => {
              const hasKitchen = kitchens.some((kitchen) => kitchen.place === dot.id)
              return (
                <g key={dot.id} className="map-dot" style={{ '--turn': index }} onClick={() => choosePlace(dot.id)}>
                  <title>{placeName(dot.id)}</title>
                  <circle cx={dot.x} cy={dot.y} r="14" className="fill-transparent" />
                  <circle cx={dot.x} cy={dot.y} r={hasKitchen ? 9 : 5} className={hasKitchen ? 'fill-leaf' : 'fill-coffee'} />
                </g>
              )
            })}
            {chosen && (
              <g key={chosen.id} className="map-pin">
                <path d={`M${chosen.x} ${chosen.y} c-7 -13 -17 -19 -17 -31 a17 17 0 0 1 34 0 c0 12 -10 18 -17 31z`} className="fill-night" />
                <circle cx={chosen.x} cy={chosen.y - 31} r="6" className="fill-latte" />
              </g>
            )}
            <text x="24" y="40" className="fill-ink text-2xl font-medium">{city.name}</text>
          </svg>
          <p className="mt-3 text-sm text-muted">Green dots are kitchens, and the light circles show how far they deliver. Positions are close, not exact. Map data: <a href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap</a>.</p>
        </Reveal>
      </div>
    </section>
  )
}
