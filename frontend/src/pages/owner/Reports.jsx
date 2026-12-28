import { Suspense, lazy, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Download, Printer } from 'lucide-react'
import { plans } from '@shared/plans.js'
import { Button } from '../../components/Button.jsx'
import { Card } from '../../components/Card.jsx'
import { Money } from '../../components/Money.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { PriceBar } from '../../components/PriceBar.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState, Skeleton } from '../../components/States.jsx'
import { StatNumber, StatRow } from '../../components/StatNumber.jsx'
import { Table } from '../../components/Table.jsx'
import { TextLink } from '../../components/TextLink.jsx'
import { useToast } from '../../components/Toast.jsx'
import { WeekSwitch } from '../../components/WeekSwitch.jsx'
import { download } from '../../lib/api.js'
import { cx } from '../../lib/cx.js'
import { dateParam, mondayOf, todayInPakistan } from '../../lib/dates.js'
import { formatPercent } from '../../lib/money.js'
import { useMe, useReport } from '../../lib/queries.js'

// The chart library is large, so it is downloaded only on this page.
const ProfitChart = lazy(() => import('./ProfitChart.jsx'))

export default function Reports() {
  const [params, setParams] = useSearchParams()
  const thisWeek = mondayOf(todayInPakistan())
  const week = mondayOf(dateParam(params, 'week') ?? thisWeek)
  const report = useReport(week)
  const { kitchen } = useMe().data
  const hasDishes = report.data?.dishes.length > 0

  return (
    <>
      <PageTitle title="Profit report" action={hasDishes && <><CsvButton week={week} allowed={plans[kitchen.plan].has_csv} /><Button look="quiet" icon={Printer} onClick={() => window.print()}>Print</Button></>}>
        <span className="hidden print:inline">{kitchen.name}. </span>Delivered orders only, without delivery fees.
      </PageTitle>
      <div className="mb-6"><WeekSwitch start={week} onChange={(start) => setParams(start === thisWeek ? {} : { week: start })} /></div>
      <QueryView query={report} rows={6}>
        {(data) => (data.dishes.length === 0 ? (
          <EmptyState plate="dal" title="No delivered orders in this week" action={<Button to="/app/orders">Open orders</Button>}>
            Profit is counted when you mark an order as delivered. Or look at another week.
          </EmptyState>
        ) : <Report data={data} />)}
      </QueryView>
    </>
  )
}

function CsvButton({ week, allowed }) {
  const toast = useToast()
  const [isLoading, setIsLoading] = useState(false)
  if (!allowed) return <p className="self-center"><TextLink to="/app/settings#plan">Get the spreadsheet with Pro</TextLink></p>
  const save = async () => {
    setIsLoading(true)
    try {
      await download(`/reports/weekly.csv?week=${week}`, `profit-${week}.csv`)
    } catch (error) {
      toast.bad(error.message)
    } finally {
      setIsLoading(false)
    }
  }
  return <Button look="quiet" icon={Download} loading={isLoading} loadingText="Preparing…" onClick={save}>Download CSV</Button>
}

function Report({ data }) {
  const { totals, dishes } = data
  const isLoss = totals.profit_paisa < 0
  // The numbers come first. The chart starts to load when they are on the screen.
  const [canLoadChart, setCanLoadChart] = useState(false)
  useEffect(() => {
    const afterPaint = setTimeout(() => setCanLoadChart(true), 100)
    return () => clearTimeout(afterPaint)
  }, [])
  const placeholder = <Skeleton rows={dishes.length} />
  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Totals of the week" className="grid gap-6 lg:grid-cols-12">
        <div className={cx('flex flex-col justify-between gap-6 rounded-dialog p-6 text-surface md:p-8 lg:col-span-5 print:bg-surface print:p-0 print:text-ink', isLoss ? 'bg-danger' : 'bg-coriander')}>
          <p className="text-lg">{isLoss ? 'Loss this week' : 'Profit this week'}</p>
          <Money paisa={Math.abs(totals.profit_paisa)} className="text-4xl font-medium tracking-tight xl:text-5xl" />
        </div>
        <div className="flex flex-col justify-between gap-6 rounded-dialog bg-surface p-6 md:p-8 lg:col-span-7">
        <StatRow>
          <StatNumber label="Sales" note={`${totals.portions} portions in ${totals.orders_count} ${totals.orders_count === 1 ? 'order' : 'orders'}`}><Money paisa={totals.revenue_paisa} /></StatNumber>
          <StatNumber label="Cost"><Money paisa={totals.cost_paisa} /></StatNumber>
          <StatNumber label="Margin">{formatPercent(totals.margin_percent)}</StatNumber>
        </StatRow>
        <PriceBar large price={totals.revenue_paisa} cost={totals.cost_paisa} priceLabel="sales" />
        </div>
      </section>
      <Card title="Profit by dish" className="md:p-8">{canLoadChart ? <Suspense fallback={placeholder}><ProfitChart dishes={dishes} /></Suspense> : placeholder}</Card>
      <div className="rounded-card bg-surface px-4 py-2 md:p-8"><Table
        caption="Profit by dish"
        rows={dishes}
        rowKey={(dish) => dish.dish_id}
        columns={[
          { key: 'dish_name', label: 'Dish', lead: true, render: (dish) => <span dir="auto">{dish.dish_name}</span> },
          { key: 'portions', label: 'Portions', number: true },
          { key: 'revenue', label: 'Sales', number: true, render: (dish) => <Money paisa={dish.revenue_paisa} /> },
          { key: 'cost', label: 'Cost', number: true, render: (dish) => <Money paisa={dish.cost_paisa} /> },
          { key: 'profit', label: 'Profit', number: true, render: (dish) => <Money paisa={dish.profit_paisa} className={dish.is_loss ? 'font-semibold text-danger' : 'font-semibold'} /> },
          { key: 'margin', label: 'Margin', number: true, render: (dish) => formatPercent(dish.margin_percent) },
        ]}
      /></div>
    </div>
  )
}
