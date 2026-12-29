// The places where kitchens cook and deliver. Used by the pages and the backend, so both know the same names.
// The villages of Shahkot are the 33 chaks on the Punjab government's map "Tehsil Council Shahkot". Each one stands on its village in OpenStreetMap where that is clear,
// and otherwise in the middle of its land on the government's map.
// The other places come from OpenStreetMap (openstreetmap.org/copyright). All positions are close, not exact.
const chaks = [
  [26, 31.686, 73.602], [33, 31.639, 73.447], [34, 31.670, 73.582], [35, 31.649, 73.582], [38, 31.629, 73.487],
  [39, 31.624, 73.573], [44, 31.597, 73.555], [48, 31.638, 73.430], [49, 31.609, 73.425], [50, 31.615, 73.447, 'Umarpura'],
  [51, 31.587, 73.427], [80, 31.642, 73.517], [81, 31.643, 73.544, 'Islam Nagar'], [82, 31.603, 73.482], [83, 31.612, 73.519],
  [85, 31.579, 73.526], [86, 31.570, 73.514], [87, 31.549, 73.498], [89, 31.540, 73.463], [166, 31.577, 73.591],
  [167, 31.600, 73.585], [168, 31.640, 73.621], [174, 31.626, 73.651], [175, 31.600, 73.624], [176, 31.595, 73.606],
  [177, 31.555, 73.628], [178, 31.538, 73.650], [179, 31.546, 73.600], [180, 31.564, 73.573], [181, 31.538, 73.565],
  [182, 31.541, 73.527], [183, 31.522, 73.537], [184, 31.523, 73.486],
]
const nearShahkot = [
  ['Sangla Hill', 31.717, 73.376],
  ['Safdarabad', 31.731, 73.577],
  ['Mananwala', 31.591, 73.692],
  ['Khurrianwala', 31.497, 73.273],
  ['Nankana Sahib', 31.455, 73.709],
]
const faisalabad = [
  ['Madina Town', 31.416, 73.120],
  ['Peoples Colony No. 1', 31.409, 73.107],
  ['Peoples Colony No. 2', 31.398, 73.097],
  ['Jinnah Colony', 31.420, 73.067],
  ['Gulberg', 31.424, 73.061],
  ['Ghulam Muhammad Abad', 31.441, 73.046],
  ['Raza Abad', 31.429, 73.045],
  ['Samanabad', 31.387, 73.068],
  ['Allama Iqbal Colony', 31.386, 73.080],
  ['D Type Colony', 31.381, 73.079],
  ['Satellite Town', 31.378, 73.068],
  ['Gulistan Colony', 31.439, 73.101],
  ['Mansoorabad', 31.434, 73.117],
  ['Abdullahpur', 31.424, 73.108],
  ['Amin Town', 31.442, 73.125],
  ['Muslim Town', 31.462, 73.088],
  ['University Town', 31.497, 73.080],
  ['FDA City', 31.526, 73.088],
  ['Makkuana', 31.387, 73.203],
  ['Chak Jhumra', 31.571, 73.184],
  ['Jaranwala', 31.333, 73.418],
]
const lahore = [
  ['Gulberg', 31.512, 74.343],
  ['Model Town', 31.484, 74.326],
  ['Johar Town', 31.463, 74.294],
  ['DHA Phase 5', 31.458, 74.395],
  ['Township', 31.456, 74.320],
  ['Garden Town', 31.502, 74.325],
  ['Wapda Town', 31.437, 74.270],
  ['Samanabad', 31.540, 74.302],
  ['Shadman', 31.540, 74.327],
  ['Ichhra', 31.531, 74.319],
  ['Mozang', 31.554, 74.314],
  ['Anarkali', 31.568, 74.307],
  ['Baghbanpura', 31.584, 74.377],
  ['Harbanspura', 31.575, 74.425],
  ['Walton', 31.487, 74.362],
]

const idOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
const areas = (city, rows, group = null) => rows.map(([name, lat, lng]) => ({ id: `${city}/${idOf(name)}`, name, lat, lng, group }))

export const cities = [
  {
    id: 'shahkot', name: 'Shahkot', areas: [
      ...areas('shahkot', [['Shahkot city', 31.578, 73.477]], 'City'),
      ...chaks.map(([number, lat, lng, known]) => ({ id: `shahkot/chak-${number}-rb`, name: known ? `Chak ${number} RB, ${known}` : `Chak ${number} RB`, lat, lng, group: 'Villages' })),
      ...areas('shahkot', nearShahkot, 'Towns nearby'),
    ],
  },
  { id: 'faisalabad', name: 'Faisalabad', areas: areas('faisalabad', faisalabad) },
  { id: 'lahore', name: 'Lahore', areas: areas('lahore', lahore) },
]

const byId = new Map(cities.flatMap((city) => city.areas.map((area) => [area.id, { ...area, city: city.name }])))
export const findArea = (id) => byId.get(id)
/** True for one area, such as "shahkot/chak-82-rb". */
export const isArea = (id) => byId.has(id)
/** True for an area, and for a whole city, such as "shahkot". */
export const isPlace = (id) => isArea(id) || cities.some((city) => city.id === id)

/** "shahkot" for "shahkot/chak-82-rb". An order from before there were places has none. */
export const cityOf = (id) => cities.find((city) => city.id === id?.split('/')[0]) ?? null

/** "Chak 82 RB, Shahkot". Without an area the answer is empty. */
export function placeName(id) {
  const area = findArea(id)
  if (!area) return cities.find((city) => city.id === id)?.name ?? ''
  return area.name.includes(area.city) ? area.name : `${area.name}, ${area.city}`
}

/** Between two points { lat, lng }, in a straight line. The road is longer. */
export const kmBetween = (a, b) => Math.hypot((a.lat - b.lat) * 110.9, (a.lng - b.lng) * 111.3 * Math.cos((a.lat * Math.PI) / 180))

/** Between two areas. */
export function distanceKm(from, to) {
  const [a, b] = [findArea(from), findArea(to)]
  return a && b ? kmBetween(a, b) : null
}

export const deliveryDistances = [3, 5, 10, 15, 20, 30]

/** A kitchen from before there were places has none. It decides about every order itself, as before. */
export const deliversTo = (kitchen, areaId) => !kitchen.place || (distanceKm(kitchen.place, areaId) ?? Infinity) <= kitchen.delivery_km

/** For the filter: a city shows the kitchens that cook there, an area shows the kitchens that deliver to it. */
export function servesPlace(kitchen, place) {
  if (!place) return true
  if (!kitchen.place) return false
  return isArea(place) ? deliversTo(kitchen, place) : kitchen.place.startsWith(`${place}/`)
}
