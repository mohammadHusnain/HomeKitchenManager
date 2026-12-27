import { cx } from '../lib/cx.js'

// Six flat drawings in the project colors. They replace dish photos, which the PRD leaves out.
const grains = [[30, 38, -20], [40, 31, 25], [51, 28, -35], [61, 34, 15], [68, 40, -10], [46, 39, 60], [57, 42, -50], [36, 44, 10]]

const drawings = {
  rice: (
    <>
      <path className="fill-turmeric" d="M16 50c3-19 16-30 32-30s29 11 32 30z" />
      {grains.map(([x, y, turn]) => <rect key={`${x}${y}`} className="fill-surface" x={x - 4} y={y - 1.5} width="8" height="3" rx="1.5" transform={`rotate(${turn} ${x} ${y})`} />)}
      <path className="fill-brick" d="M42 21c4-5 13-4 15 2 1 4-3 7-8 7s-9-5-7-9z" />
      <ellipse className="fill-coriander" cx="63" cy="27" rx="5" ry="2.6" transform="rotate(35 63 27)" />
      <ellipse className="fill-coriander" cx="34" cy="28" rx="5" ry="2.6" transform="rotate(-40 34 28)" />
      <path className="fill-aubergine" d="M12 52h72c0 17-14 28-36 28S12 69 12 52z" />
      <rect className="fill-aubergine" x="7" y="47" width="82" height="8" rx="4" />
      <path className="fill-turmeric" d="M20 63h56c-1 2-2 4-4 6H24c-2-2-3-4-4-6z" />
    </>
  ),
  curry: (
    <>
      <circle className="fill-none stroke-charcoal" strokeWidth="5" cx="11" cy="45" r="7" />
      <circle className="fill-none stroke-charcoal" strokeWidth="5" cx="85" cy="45" r="7" />
      <path className="fill-charcoal" d="M12 42h72c0 24-14 38-36 38S12 66 12 42z" />
      <ellipse className="fill-charcoal" cx="48" cy="42" rx="36" ry="12" />
      <ellipse className="fill-brick" cx="48" cy="42" rx="31" ry="9" />
      <ellipse className="fill-turmeric" cx="37" cy="40" rx="9" ry="4" />
      <ellipse className="fill-turmeric" cx="58" cy="45" rx="8" ry="3.4" />
      <ellipse className="fill-coriander" cx="50" cy="38" rx="4.5" ry="2" transform="rotate(20 50 38)" />
      <ellipse className="fill-coriander" cx="66" cy="40" rx="4.5" ry="2" transform="rotate(-25 66 40)" />
      <ellipse className="fill-coriander" cx="44" cy="46" rx="4" ry="1.8" transform="rotate(-15 44 46)" />
    </>
  ),
  barbecue: (
    <g transform="rotate(-32 48 48)">
      {[27, 57].map((y) => (
        <g key={y}>
          <rect className="fill-control" x="1" y={y + 4.5} width="94" height="3" rx="1.5" />
          <rect className="fill-brick" x="14" y={y - 2} width="17" height="16" rx="5" />
          <rect className="fill-coriander" x="33" y={y} width="7" height="12" rx="3" />
          <rect className="fill-brick" x="42" y={y - 2} width="17" height="16" rx="5" />
          <rect className="fill-turmeric" x="61" y={y} width="7" height="12" rx="3" />
          <rect className="fill-brick" x="70" y={y - 2} width="17" height="16" rx="5" />
        </g>
      ))}
    </g>
  ),
  bread: (
    <>
      <path className="fill-brick" d="M61 12c17 3 27 22 23 41S62 85 45 81 21 63 25 46 44 9 61 12z" />
      <path className="fill-turmeric" d="M50 11c18-1 32 17 33 36S69 82 50 83 16 72 15 55 32 12 50 11z" />
      {[[42, 32, 6, 4], [61, 38, 5, 3.4], [36, 52, 5, 3.6], [55, 57, 7, 4.4], [41, 69, 5, 3], [68, 56, 4, 3], [53, 24, 3.6, 2.4]].map(([x, y, rx, ry]) => <ellipse key={`${x}${y}`} className="fill-brick" cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(-20 ${x} ${y})`} />)}
    </>
  ),
  sweets: (
    <>
      <circle className="fill-turmeric" cx="31" cy="51" r="14" />
      <circle className="fill-turmeric" cx="65" cy="51" r="14" />
      <circle className="fill-brick" cx="48" cy="35" r="15" />
      {[[44, 28], [54, 31], [46, 38], [27, 46], [35, 50], [61, 46], [70, 50]].map(([x, y], index) => <ellipse key={`${x}${y}`} className={index < 3 ? 'fill-turmeric' : 'fill-coriander'} cx={x} cy={y} rx="3" ry="1.8" transform={`rotate(${index * 40} ${x} ${y})`} />)}
      <path className="fill-aubergine" d="M8 60h80c-2 9-10 13-20 13H28c-10 0-18-4-20-13z" />
      <rect className="fill-aubergine" x="34" y="71" width="28" height="8" rx="3" />
    </>
  ),
  drinks: (
    <>
      <path className="fill-aubergine" d="M57 8l6 2-10 34-6-2z" />
      <path className="fill-line" d="M25 26h46l-5 53a7 7 0 0 1-7 6H37a7 7 0 0 1-7-6z" />
      <path className="fill-turmeric" d="M29 38h38l-4 40a4 4 0 0 1-4 3H37a4 4 0 0 1-4-3z" />
      <ellipse className="fill-surface" cx="48" cy="38" rx="19" ry="5" />
      <ellipse className="fill-coriander" cx="37" cy="34" rx="8" ry="4" transform="rotate(-28 37 34)" />
      <ellipse className="fill-coriander" cx="46" cy="31" rx="7" ry="3.4" transform="rotate(24 46 31)" />
    </>
  ),
}

/** Decoration only: the dish name beside it carries the meaning. */
export function CategoryPicture({ category, className = 'size-12' }) {
  return <svg aria-hidden="true" viewBox="0 0 96 96" className={cx('shrink-0', className)}>{drawings[category]}</svg>
}
