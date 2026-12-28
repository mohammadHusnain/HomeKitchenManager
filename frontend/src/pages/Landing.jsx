import { PageHead } from '../components/PageHead.jsx'
import { Closing } from './landing/Closing.jsx'
import { CostDemo } from './landing/CostDemo.jsx'
import { DishRow } from './landing/DishRow.jsx'
import { Hero } from './landing/Hero.jsx'
import { Plans } from './landing/Plans.jsx'
import { SampleMenu } from './landing/SampleMenu.jsx'
import { WeekStrip } from './landing/WeekStrip.jsx'

export default function Landing() {
  return (
    <>
      <PageHead description="For home cooks who sell food: plan a weekly menu, take orders from one link and see the real profit on every dish." />
      <Hero />
      <CostDemo />
      <WeekStrip />
      <SampleMenu />
      <DishRow />
      <Plans />
      <Closing />
    </>
  )
}
