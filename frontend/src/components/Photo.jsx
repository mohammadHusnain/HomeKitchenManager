import { cx } from '../lib/cx.js'
import { CategoryPicture } from './CategoryPicture.jsx'

// Vite gives every photo file a name that changes with its content, so browsers can keep it for a year.
const dishes = import.meta.glob('../photos/dishes/*', { eager: true, query: '?url', import: 'default' })
const plates = import.meta.glob('../photos/plates/*', { eager: true, query: '?url', import: 'default' })
const dishFile = (name, end) => dishes[`../photos/dishes/${name}-${end}`]
const plateFile = (name, end) => plates[`../photos/plates/${name}-${end}`]

/**
 * A photo from the library in shared/photos.js. All of them are 4:3 and come in three sizes.
 * The page usually shows the dish's name beside it, so `alt` is empty unless a page says otherwise.
 * `priority` is for a photo that is visible as soon as the page opens.
 */
export function Photo({ name, alt = '', sizes, priority = false, className }) {
  return (
    <picture>
      <source type="image/avif" srcSet={[480, 960, 1600].map((width) => `${dishFile(name, `${width}.avif`)} ${width}w`).join(', ')} sizes={sizes} />
      <img
        src={dishFile(name, '960.webp')}
        alt={alt}
        width="960"
        height="720"
        loading={priority ? undefined : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        className={cx('size-full bg-line object-cover', className)}
      />
    </picture>
  )
}

/** The dish's own photo, one from the library, or the drawing of its category. */
export function DishPhoto({ dish, sizes, priority, className }) {
  if (dish.photo?.startsWith('upload-')) return <img src={`/uploads/${dish.photo}`} alt="" width="960" height="720" loading={priority ? undefined : 'lazy'} decoding="async" className={cx('size-full bg-line object-cover', className)} />
  if (dish.photo && dishFile(dish.photo, '960.webp')) return <Photo name={dish.photo} sizes={sizes} priority={priority} className={className} />
  return <span className={cx('flex size-full items-center justify-center bg-turmeric-tint', className)}><CategoryPicture category={dish.category} className="size-1/2" /></span>
}

/** A round bowl seen from above, cut out of its photo. */
export function Plate({ name, sizes, priority = false, className }) {
  return (
    <picture>
      <source type="image/avif" srcSet={`${plateFile(name, '400.avif')} 400w, ${plateFile(name, '800.avif')} 800w`} sizes={sizes} />
      <img src={plateFile(name, '800.webp')} alt="" width="800" height="800" loading={priority ? undefined : 'lazy'} decoding="async" className={className} />
    </picture>
  )
}
