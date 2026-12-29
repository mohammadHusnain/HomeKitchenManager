// The map of kitchens and the places they deliver to. Loaded only when somebody scrolls to it.
import L from 'leaflet'
import { deliversTo, distanceKm, findArea, placeName } from '@shared/places.js'
import { element, openMap } from './map-base.js'

const CLOSE = 14
// Close enough for the villages around, when the kitchen is in the chosen place itself.
const AROUND = 12
// With more kitchens in one city, their circles would cover the map. Then only the circle of the nearest kitchen is drawn.
const MANY = 8

/** Names are written as text, never as HTML, because owners choose the names of their kitchens. */
function label(area, cooks) {
  const box = element('block')
  box.append(element('block font-semibold', placeName(area.id)))
  for (const cook of cooks) box.append(element('block', `${cook.name}, delivers up to ${cook.delivery_km} km`))
  return box
}

/** Puts a map into the box. "show" draws a city with its kitchens, "remove" cleans up. */
export function createStreetMap(box, { onChoose, onProblem }) {
  const { map, still } = openMap(box, onProblem)
  const drawn = L.layerGroup().addTo(map)
  let shown = {}

  function look(city, chosen, from, hasOwn) {
    if (shown.city === city && shown.chosen === chosen?.id && shown.from === from?.id) return
    // The towns nearby are farther out. The first look belongs to the city and its villages.
    const near = city.areas.filter((area) => area.group !== 'Towns nearby').map((area) => [area.lat, area.lng])
    if (!chosen) map.fitBounds(near, { padding: [24, 24], animate: false })
    else {
      // Close enough to see the streets, and far enough to see the nearest kitchen too.
      const both = L.latLngBounds([from ?? chosen, chosen].map((area) => [area.lat, area.lng]))
      map.flyToBounds(both, { padding: [56, 56], maxZoom: hasOwn ? AROUND : CLOSE, animate: !still && shown.city === city, duration: 0.8 })
    }
    shown = { city, chosen: chosen?.id, from: from?.id }
  }

  return {
    show({ city, chosen, kitchens }) {
      const hasOwn = Boolean(chosen) && kitchens.some((cook) => cook.place === chosen.id)
      // The nearest kitchen that delivers to the chosen place, when that place has none itself.
      const [nearest] = chosen && !hasOwn ? kitchens.filter((cook) => cook.place && deliversTo(cook, chosen.id)).toSorted((a, b) => distanceKm(a.place, chosen.id) - distanceKm(b.place, chosen.id)) : []
      const from = nearest && findArea(nearest.place)
      look(city, chosen, from, hasOwn)
      const isCrowded = kitchens.filter((cook) => findArea(cook.place)?.city === city.name).length > MANY
      const main = hasOwn ? chosen.id : nearest?.place
      drawn.clearLayers()
      if (from) {
        const way = L.polyline([[from.lat, from.lng], [chosen.lat, chosen.lng]], { className: 'map-way', interactive: false }).addTo(drawn)
        // The line counts as one unit long, so the styles can draw it from its start to its end.
        way.getElement()?.setAttribute('pathLength', '1')
      }
      city.areas.forEach((area, index) => {
        const cooks = kitchens.filter((kitchen) => kitchen.place === area.id)
        for (const cook of cooks) {
          if (isCrowded && area.id !== main) continue
          const isFar = chosen && !deliversTo(cook, chosen.id)
          L.circle([area.lat, area.lng], { radius: cook.delivery_km * 1000, className: `map-reach${isFar ? ' is-far' : ''}`, interactive: false }).addTo(drawn)
        }
        const isChosen = chosen?.id === area.id
        const spot = element(`map-spot${cooks.length ? ' has-kitchen' : ''}${isChosen ? ' is-chosen' : ''}`)
        spot.style.setProperty('--turn', index)
        // The two lists beside the map do the same for the keyboard, so forty more stops with Tab are not needed.
        L.marker([area.lat, area.lng], { icon: L.divIcon({ html: spot, className: 'map-dot', iconSize: [28, 28] }), keyboard: false, zIndexOffset: isChosen ? 2000 : cooks.length ? 1000 : 0 })
          .bindTooltip(label(area, cooks), { direction: 'top', offset: [0, isChosen ? -34 : -10], permanent: isChosen, className: 'map-label' })
          .on('click', () => onChoose(area.id))
          .addTo(drawn)
      })
    },
    remove: () => map.remove(),
  }
}
