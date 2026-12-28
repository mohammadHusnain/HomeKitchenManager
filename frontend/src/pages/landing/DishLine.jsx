import { dishPhotos } from '@shared/photos.js'

/** Names of home-cooked dishes. The line moves sideways while the page is scrolled, and stands still otherwise. */
export function DishLine() {
  return (
    <div aria-hidden="true" className="overflow-clip border-y border-line py-6">
      <p className="line flex w-max items-center gap-8 text-3xl font-medium tracking-tight whitespace-nowrap">
        {dishPhotos.map(({ name, label }) => (
          <span key={name} className="flex items-center gap-8">{label}<span className="size-3 rounded-full bg-turmeric" /></span>
        ))}
      </p>
    </div>
  )
}
