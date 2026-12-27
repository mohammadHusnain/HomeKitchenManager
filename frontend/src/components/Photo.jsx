import { cx } from '../lib/cx.js'

// Vite gives every photo file a name that changes with its content, so browsers can keep it for a year.
const files = import.meta.glob('../photos/*.{avif,webp,jpg}', { eager: true, query: '?url', import: 'default' })
const widths = [640, 1024, 1600]
const fileOf = (name, width, type) => files[`../photos/${name}-${width}.${type}`]
const setOf = (name, type) => widths.map((width) => `${fileOf(name, width, type)} ${width}w`).join(', ')

/**
 * A photograph in three sizes and modern formats. All photographs are 4:3.
 * `priority` is for the one photograph that is visible as soon as the page opens.
 */
export function Photo({ name, alt, sizes, priority = false, className }) {
  return (
    <picture>
      <source type="image/avif" srcSet={setOf(name, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={setOf(name, 'webp')} sizes={sizes} />
      <img
        src={fileOf(name, 1024, 'jpg')}
        alt={alt}
        width="1600"
        height="1200"
        loading={priority ? undefined : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        className={cx('w-full rounded-card bg-line object-cover', className)}
      />
    </picture>
  )
}
