import { cx } from '../lib/cx.js'

/**
 * A table on computers and a list of labelled cards on phones.
 * columns: [{ key, label, render(row), number, lead, hideLabel }]. phoneLabel replaces a label that is not plain text.
 * The roles are written out because phone styles would otherwise hide them from screen readers.
 */
export function Table({ caption, columns, rows, rowKey = (row) => row.id, footer }) {
  const cell = (column) => cx('md:py-row md:pr-4 md:align-middle md:last:pr-0', column.number && 'tabular-nums md:text-right', column.lead && 'lead font-semibold')
  return (
    <table role="table" className="stack-table w-full border-collapse text-left">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup">
        <tr role="row" className="border-b border-control">
          {columns.map((column) => (
            <th key={column.key} role="columnheader" scope="col" className={cx('pb-2 pr-4 text-sm font-medium text-muted last:pr-0', column.number && 'text-right')}>{column.label}</th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row) => (
          <tr key={rowKey(row)} role="row" className="border-b border-line last:border-0">
            {columns.map((column) => (
              <td key={column.key} role="cell" data-label={column.hideLabel ? '' : column.phoneLabel ?? column.label} className={cell(column)}>
                {column.render ? column.render(row) : row[column.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {footer}
    </table>
  )
}
