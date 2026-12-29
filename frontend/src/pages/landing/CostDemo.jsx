import { useState } from 'react'
import { dishCosting } from '@shared/costing.js'
import { Field } from '../../components/Field.jsx'
import { NumberInput } from '../../components/Inputs.jsx'
import { Money } from '../../components/Money.jsx'
import { PriceBar } from '../../components/PriceBar.jsx'
import { StatNumber, StatRow } from '../../components/StatNumber.jsx'
import { Headline, Reveal } from '../../components/Reveal.jsx'
import { formatPercent, rupeesToPaisa } from '../../lib/money.js'
import { useIsReady } from '../../lib/useIsReady.js'
import { CostPile } from './CostPile.jsx'

const example = { price: '400', ingredients: '230', packaging: '20' }
const OTHER_COST = 1500
const HIGHEST = 100000

const problemWith = (text) => {
  const paisa = rupeesToPaisa(text)
  if (Number.isNaN(paisa) || paisa < 0) return 'Enter a number, such as 250.'
  return paisa > HIGHEST * 100 ? 'Enter Rs 100,000 or less.' : undefined
}

export function CostDemo() {
  const [values, setValues] = useState(example)
  const isReady = useIsReady()
  const errors = Object.fromEntries(Object.entries(values).map(([name, text]) => [name, problemWith(text)]))
  const isRight = Object.values(errors).every((error) => !error)

  const input = (name, label) => (
    <Field label={label} error={errors[name]}>
      <NumberInput before="Rs" steps disabled={!isReady} stepSize={10} max={HIGHEST} name={label.toLowerCase()} value={values[name]} onChange={(text) => setValues({ ...values, [name]: text })} />
    </Field>
  )

  return (
    <section aria-labelledby="demo-title" className="overflow-clip bg-page">
      <div className="mx-auto max-w-page px-4 py-24 md:px-6 lg:py-32">
        <Headline id="demo-title" className="max-w-menu text-5xl">Change a price and watch the profit</Headline>
        <div className="mt-12 grid items-center gap-12 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-4">
            {input('price', 'Selling price')}
            {input('ingredients', 'Ingredients for one portion')}
            {input('packaging', 'Packaging')}
          </div>
          {isRight ? <Result values={values} /> : <p className="text-lg text-muted lg:col-span-8">Correct the marked number to see the profit.</p>}
        </div>
      </div>
    </section>
  )
}

function Result({ values }) {
  const price = rupeesToPaisa(values.price)
  const packaging = rupeesToPaisa(values.packaging)
  const result = dishCosting(
    { price_paisa: price, portions_per_batch: 1, packaging_cost_paisa: packaging, other_cost_paisa: OTHER_COST },
    [{ quantity: 1, unit_price_paisa: rupeesToPaisa(values.ingredients) }],
  )
  return (
    <>
      <Reveal className="lg:col-span-3"><CostPile price={price} ingredients={result.ingredient_cost_paisa} packaging={packaging} other={OTHER_COST} /></Reveal>
      <div className="min-w-0 lg:col-span-5">
        <div aria-live="polite" className="mb-6">
          <StatRow>
            <StatNumber large label={result.is_loss ? 'Loss on one portion' : 'Profit on one portion'} tone={result.is_loss ? 'bad' : 'good'}><Money paisa={result.profit_paisa} /></StatNumber>
            <StatNumber large label="Margin">{formatPercent(result.margin_percent)}</StatNumber>
            <StatNumber large label="On 40 portions" tone={result.is_loss ? 'bad' : 'plain'}><Money paisa={result.profit_paisa * 40} /></StatNumber>
          </StatRow>
        </div>
        <PriceBar large price={price} ingredients={result.ingredient_cost_paisa} packaging={packaging} other={OTHER_COST} />
        <p className="mt-4 text-muted">
          {result.is_loss
            ? 'This price does not cover the cost. The website warns you before you sell it.'
            : 'Other cost is an estimate of gas and electricity: Rs 15 for a portion here.'}
        </p>
      </div>
    </>
  )
}
