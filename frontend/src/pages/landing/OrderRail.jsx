/** Order tickets on the rail of a kitchen, beside the headline. They swing in once and then follow the mouse a little. */
const tickets = [['Monday', 'Chicken biryani', 14], ['Tuesday', 'Daal tadka', 9]]

export function OrderRail() {
  return (
    <div aria-hidden="true" className="rail">
      {tickets.map(([day, dish, count]) => (
        <div key={day} className="rail-ticket">
          <p className="text-sm text-muted">Example order</p>
          <p className="mt-2 font-semibold">{day}</p>
          <p className="border-b border-line pb-3">{dish}</p>
          <p className="mt-3 flex items-baseline justify-between gap-2"><span className="text-3xl font-medium tabular-nums">{count}</span><span className="text-sm text-muted">portions</span></p>
        </div>
      ))}
    </div>
  )
}
