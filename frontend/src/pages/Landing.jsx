import { useEffect } from 'react'
import { PageHead } from '../components/PageHead.jsx'
import { useForSale } from '../lib/useForSale.js'
import { Catalog } from './landing/Catalog.jsx'
import { Closing } from './landing/Closing.jsx'
import { CostDemo } from './landing/CostDemo.jsx'
import { DishLine } from './landing/DishLine.jsx'
import { Hero } from './landing/Hero.jsx'
import { MostOrdered } from './landing/MostOrdered.jsx'
import { Plans } from './landing/Plans.jsx'
import { Places } from './landing/Places.jsx'
import { ProductFilm } from './landing/ProductFilm.jsx'
import { ShortQuestions } from './landing/ShortQuestions.jsx'
import { WeekStory } from './landing/WeekStory.jsx'

export default function Landing() {
  const forSale = useForSale()
  // A link such as /#dishes from another page: this page is downloaded first, then it scrolls.
  useEffect(() => { document.getElementById(window.location.hash.slice(1))?.scrollIntoView() }, [])
  return (
    <div className="bg-surface">
      <div aria-hidden="true" className="read-line" />
      <PageHead description="For home cooks who sell food: plan a weekly menu, take orders from one link and see the real profit on every dish." />
      <Hero />
      <DishLine />
      <ProductFilm />
      <Places forSale={forSale} />
      <Catalog forSale={forSale} />
      <MostOrdered forSale={forSale} />
      <CostDemo />
      <WeekStory />
      <Plans />
      <ShortQuestions />
      <Closing />
    </div>
  )
}
