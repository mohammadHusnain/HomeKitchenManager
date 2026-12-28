import { Bar, BarChart, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Money } from '../../components/Money.jsx'
import { formatRupees } from '../../lib/money.js'

const ROW = 56
const shorten = (name) => (name.length > 36 ? `${name.slice(0, 35)}…` : name)

/** The dish name above its bar, so long names fit on a phone too. */
const DishName = ({ y, payload }) => <text x={0} y={y - 14} className="name">{shorten(payload.value)}</text>

/**
 * Profit by dish. Losses go to the left of the zero line, so color is never the only sign.
 * The table below the chart has the same numbers, so screen readers skip the drawing.
 */
export default function ProfitChart({ dishes }) {
  const hasLoss = dishes.some((dish) => dish.is_loss)
  return (
    <div aria-hidden="true" className="chart">
      <ResponsiveContainer width="100%" height={dishes.length * ROW + 32}>
        <BarChart data={dishes} layout="vertical" barSize={16} margin={{ top: 0, right: 84, bottom: 0, left: hasLoss ? 76 : 0 }} accessibilityLayer={false}>
          <XAxis type="number" tick={false} tickLine={false} axisLine={false} height={8} />
          <YAxis type="category" dataKey="dish_name" tick={<DishName />} width={1} tickLine={false} axisLine={false} interval={0} />
          <Tooltip content={<Hint />} cursor={{ fill: 'var(--color-primary-tint)' }} isAnimationActive={false} />
          <ReferenceLine x={0} stroke="var(--color-control)" />
          <Bar dataKey="profit_paisa" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            {dishes.map((dish) => <Cell key={dish.dish_id} fill={dish.is_loss ? 'var(--color-danger)' : 'var(--color-coriander)'} />)}
            <LabelList dataKey="profit_paisa" position="right" formatter={formatRupees} fill="var(--color-ink)" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function Hint({ active, payload }) {
  if (!active || !payload?.length) return null
  const dish = payload[0].payload
  return (
    <div className="rounded-card border border-line bg-surface p-3 shadow-float">
      <p dir="auto" className="font-semibold">{dish.dish_name}</p>
      <p>{dish.portions} portions</p>
      <p><Money paisa={dish.revenue_paisa} /> sales, <Money paisa={dish.cost_paisa} /> cost</p>
    </div>
  )
}
