// The map of one delivery: the kitchen, the customer and the rider. The rider's place comes from the rider's own phone.
import L from 'leaflet'
import { element, openMap } from './map-base.js'

const toPoint = ({ lat, lng }) => [lat, lng]
/** A dot with its name beside it. The names stand in different directions, because two places can be the same. */
function pin(place, look, name, direction) {
  return L.marker(toPoint(place), { icon: L.divIcon({ html: element(`map-spot ${look}`), className: 'map-dot', iconSize: [28, 28] }), keyboard: false, interactive: false, zIndexOffset: look === 'is-rider' ? 1000 : 0 })
    .bindTooltip(element('font-semibold', name), { direction, offset: { left: [-12, 0], right: [12, 0], top: [0, -14] }[direction], permanent: true, className: 'map-label' })
}

/** "show" draws { pickup, dropoff, location, isOld }, "remove" cleans up. Every part may be missing. */
export function createDeliveryMap(box, onProblem) {
  const { map, still } = openMap(box, onProblem)
  const places = L.layerGroup().addTo(map)
  let rider = null
  let circle = null
  let framed = ''

  function showRider(location, isOld) {
    if (!location) { rider?.remove(); circle?.remove(); rider = null; circle = null; return }
    if (!rider) {
      circle = L.circle(toPoint(location), { radius: location.accuracy_m, className: 'map-reach', interactive: false }).addTo(map)
      rider = pin(location, 'is-rider', 'Rider', 'top').addTo(map)
    }
    rider.setLatLng(toPoint(location))
    circle.setLatLng(toPoint(location)).setRadius(location.accuracy_m)
    rider.getElement()?.classList.toggle('is-old', isOld)
  }

  return {
    show({ pickup, dropoff, location, isOld }) {
      const key = JSON.stringify([pickup, dropoff, Boolean(location)])
      if (key !== framed) {
        places.clearLayers()
        if (pickup) pin(pickup, 'is-kitchen', 'Kitchen', 'left').addTo(places)
        if (dropoff) pin(dropoff, 'is-customer', 'Customer', 'right').addTo(places)
        const all = [pickup, dropoff, location].filter(Boolean).map(toPoint)
        if (all.length > 0) map.fitBounds(all, { padding: [48, 48], maxZoom: 14, animate: false })
        framed = key
      }
      showRider(location, isOld)
      // The map stays where a person has moved it, as long as the rider can be seen.
      if (location && !map.getBounds().pad(-0.1).contains(toPoint(location))) map.panTo(toPoint(location), { animate: !still })
    },
    remove: () => map.remove(),
  }
}
