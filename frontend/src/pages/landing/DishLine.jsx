import { dishPhotos } from '@shared/photos.js'
import { Plate } from '../../components/Photo.jsx'

const plates = ['biryani', 'chana', 'karahi', 'palak', 'dal']

/** Names of home-cooked dishes with bowls between them. The line moves sideways and the bowls roll along while the page is scrolled. */
export function DishLine() {
  return (
    <div aria-hidden="true" className="overflow-clip border-y border-line py-4">
      <p className="line flex w-max items-center gap-6 text-3xl font-medium tracking-tight whitespace-nowrap">
        {dishPhotos.map(({ name, label }, index) => (
          <span key={name} className="flex items-center gap-6">{label}<Plate name={plates[index % plates.length]} sizes="48px" className="rolling size-12" /></span>
        ))}
      </p>
    </div>
  )
}
