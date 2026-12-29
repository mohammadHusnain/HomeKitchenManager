// What every map of the website has in common: streets from OpenStreetMap, drawn by the library Leaflet.
import L from 'leaflet'
import '../styles/map.css'

export const element = (className, text = '') => Object.assign(document.createElement('span'), { className, textContent: text })

/** Puts an empty map into the box. "still" is true for people who do not want motion. */
export function openMap(box, onProblem) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const map = L.map(box, {
    // The page keeps scrolling over the map. On a phone two fingers move the map.
    scrollWheelZoom: false, dragging: !L.Browser.mobile, minZoom: 8, maxZoom: 18, zoomSnap: 0.5,
    fadeAnimation: !still, zoomAnimation: !still, markerZoomAnimation: !still,
  })
  map.attributionControl.setPrefix(false)
  // After a click the wheel may zoom, until the mouse leaves.
  map.on('click', () => map.scrollWheelZoom.enable()).on('mouseout', () => map.scrollWheelZoom.disable())
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    // OpenStreetMap wants to know which website asks. It gets only the address of the website, never the page or the chosen place.
    referrerPolicy: 'strict-origin-when-cross-origin',
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).on('tileerror', () => onProblem(true)).on('tileload', () => onProblem(false)).addTo(map)
  return { map, still }
}
