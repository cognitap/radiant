'use client'
import { useId, useLayoutEffect, useState, type ComponentProps, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from 'cn'
import { joinIds } from '../internal/ids.js'
import {
  chartGeometry,
  chartMinimumWidth,
  validateChart,
  type ChartDatum,
  type ChartSeries,
  type ChartKind
} from '../internal/charts.js'
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent
} from '../components/Collapsible/Collapsible.js'
import { ScrollArea } from '../components/ScrollArea/ScrollArea.js'
import { Tooltip, TooltipTrigger, TooltipContent } from '../components/Tooltip/Tooltip.js'
import {
  Table,
  TableCaption,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
  type TableProps
} from '../components/Table/Table.js'
import { TableContainer } from '../components/Table/TableContainer.js'
import type { PartStyle } from '../presentation.js'
import type { ThemeStyle } from '../themes/defineTheme.js'
export type { ChartDatum, ChartSeries } from '../internal/charts.js'
import { focusRingClass } from '../components/shared/focusStyles.js'
export type ChartProps = Omit<
  ComponentProps<'figure'>,
  'children' | 'style' | 'aria-labelledby' | 'aria-label' | 'role'
> & {
  label: ReactNode
  description?: ReactNode
  data: readonly ChartDatum[]
  series: readonly ChartSeries[]
  formatValue?: (value: number, series: ChartSeries) => string
  categoryLabel?: string
  legendLabel?: string
  tableLabel?: string
  emptyText?: string
  style?: ThemeStyle
  parts?: {
    caption?: PartStyle
    description?: PartStyle
    plot?: PartStyle
    legend?: PartStyle
    point?: PartStyle
    tooltip?: PartStyle
    table?: PartStyle
  }
  'data-slot'?: string
}
export type LineChartProps = ChartProps
export type BarChartProps = ChartProps
export type AreaChartProps = ChartProps
export type PieChartProps = Omit<ChartProps, 'series'> & { series: readonly [ChartSeries] }
const colors = Array.from(
  { length: 8 },
  (_, index) => `var(--rad-chart-series${index + 1},var(--rad-series-${index + 1}-solid))`
)
const color = (index: number) => colors[index % colors.length]!
const dashes = ['', '8 4', '2 4', '10 3 2 3', '4 3', '12 6', '6 2 2 2', '12 3 3 3 3 3']
const format = (value: number) => String(value)
const pointClass = [
  'box-border inline-flex size-6 cursor-pointer select-none items-center justify-center rounded-full border-0 bg-transparent p-0 [color:inherit] hover:bg-[color-mix(in_oklch,currentColor_8%,transparent)] forced-colors:text-[CanvasText]',
  focusRingClass
].join(' ')
export type ChartDataTableProps = Omit<TableProps, 'children'> &
  Pick<ChartProps, 'data' | 'series' | 'formatValue' | 'categoryLabel'> & { label: ReactNode }
export function ChartDataTable({
  data,
  series,
  label,
  formatValue = format,
  categoryLabel = 'Category',
  ...props
}: ChartDataTableProps) {
  const captionId = useId()
  validateChart(data, series)
  return (
    <TableContainer aria-labelledby={captionId}>
      <Table
        {...props}
        data-slot={joinIds('chart-data-table', props['data-slot'])}
      >
        <TableCaption id={captionId}>{label}</TableCaption>
        <TableHead>
          <TableRow>
            <TableHeader scope="col">{categoryLabel}</TableHeader>
            {series.map(item => (
              <TableHeader
                key={item.key}
                scope="col"
              >
                {item.label}
              </TableHeader>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {data.map(row => (
            <TableRow key={row.key}>
              <TableHeader scope="row">{row.label}</TableHeader>
              {series.map(item => (
                <TableCell key={item.key}>
                  {row.values[item.key] == null ? '—' : formatValue(row.values[item.key]!, item)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
function Chart({
  kind,
  label,
  description,
  data,
  series,
  formatValue = format,
  categoryLabel = 'Category',
  legendLabel = 'Chart legend',
  tableLabel = 'View chart data',
  emptyText = 'No chart data to display.',
  parts,
  className,
  'aria-describedby': describedBy,
  ...props
}: ChartProps & { kind: ChartKind }) {
  if (label == null || label === false || label === '')
    throw new TypeError('Charts require a visible label.')
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const nativeProps = { ...props, role: undefined }
  const id = useId(),
    captionId = `${id}-caption`,
    descriptionId = description ? `${id}-description` : undefined,
    model = chartGeometry(kind, data, series, size),
    [plot, setPlot] = useState<HTMLDivElement | null>(null),
    [focused, setFocused] = useState<{ key: string; index: number } | null>(null)
  const ordered = [...model.marks].sort((a, b) => a.row - b.row || a.series - b.series)
  const pointKeys = ordered.map(mark =>
    JSON.stringify([data[mark.row]!.key, series[mark.series]!.key])
  )
  const tabStop =
    focused && pointKeys.includes(focused.key)
      ? focused.key
      : pointKeys[Math.min(focused?.index ?? 0, pointKeys.length - 1)]
  useLayoutEffect(() => {
    const node = plot
    if (!node) return
    const view = node.ownerDocument.defaultView!
    const measure = () => {
      const width = node.clientWidth,
        height = node.clientHeight
      setSize(previous =>
        previous?.width === width && previous.height === height ? previous : { width, height }
      )
    }
    measure()
    const observer = new view.ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [plot])
  return (
    <figure
      {...nativeProps}
      aria-labelledby={captionId}
      aria-describedby={joinIds(descriptionId, describedBy)}
      data-slot={joinIds('chart', `${kind}-chart`, props['data-slot'])}
      data-kind={kind}
      className={cn(
        'grid min-w-0 gap-[var(--rad-chart-gap,var(--rad-spacing-group-gap,1rem))] text-[var(--rad-color-foreground)] font-[family-name:var(--rad-typography-roles-ui-body-family,system-ui,sans-serif)] text-[length:var(--rad-typography-roles-ui-body-size,0.875rem)] leading-[var(--rad-typography-roles-ui-body-line-height,1.5)]',
        className
      )}
    >
      <figcaption
        id={captionId}
        data-slot="chart-caption"
        className={cn(
          'font-[family-name:var(--rad-typography-roles-ui-title-family,system-ui,sans-serif)] font-[number:var(--rad-typography-roles-ui-title-weight,600)]',
          parts?.caption?.className
        )}
        style={parts?.caption?.style}
      >
        {label}
      </figcaption>
      {description && (
        <div
          id={descriptionId}
          data-slot="chart-description"
          className={parts?.description?.className}
          style={parts?.description?.style}
        >
          {description}
        </div>
      )}
      {ordered.length ? (
        <ScrollArea
          aria-labelledby={captionId}
          orientation="horizontal"
        >
          <div
            ref={setPlot}
            data-slot="chart-plot"
            className={cn('relative h-[var(--rad-chart-height,20rem)]', parts?.plot?.className)}
            style={{
              minWidth: chartMinimumWidth(kind, data, series.length),
              ...parts?.plot?.style
            }}
          >
            <svg
              aria-hidden="true"
              focusable="false"
              viewBox={`0 0 ${model.width} ${model.height}`}
              preserveAspectRatio="none"
              className="block size-full overflow-visible"
            >
              {model.ticks.map((tick, index) => (
                <g key={index}>
                  <line
                    x1={48}
                    x2={model.width - 24}
                    y1={tick.y}
                    y2={tick.y}
                    stroke="var(--rad-chart-grid-color,var(--rad-color-border))"
                    className="forced-colors:stroke-[CanvasText]"
                  />
                  <text
                    x={40}
                    y={tick.y + 4}
                    textAnchor="end"
                    fill="var(--rad-color-muted-foreground)"
                    fontSize={12}
                  >
                    {formatValue(tick.value, series[0]!)}
                  </text>
                </g>
              ))}
              {model.labels.map((item, index) => (
                <text
                  key={index}
                  x={item.x}
                  y={model.height - 16}
                  textAnchor="middle"
                  fill="var(--rad-color-foreground)"
                  fontSize={12}
                >
                  {item.label}
                </text>
              ))}
              {model.paths.map((path, index) => (
                <g key={index}>
                  {kind === 'area' && (
                    <path
                      d={path.area}
                      fill={color(path.series)}
                      opacity={0.15}
                      className="forced-colors:fill-[Canvas]"
                    />
                  )}
                  {kind !== 'bar' && (
                    <path
                      d={path.line}
                      fill="none"
                      stroke={color(path.series)}
                      strokeWidth="var(--rad-chart-stroke-width,2)"
                      strokeDasharray={dashes[path.series]}
                      className="forced-colors:stroke-[CanvasText]"
                    />
                  )}
                </g>
              ))}
              {ordered.map(mark => {
                const index = kind === 'pie' ? mark.row : mark.series
                return kind === 'pie' ? (
                  <path
                    key={`${mark.row}-${mark.series}`}
                    d={mark.path}
                    fill={color(index)}
                    stroke="var(--rad-color-surface)"
                    strokeWidth={2}
                    className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
                  />
                ) : kind === 'bar' ? (
                  <rect
                    key={`${mark.row}-${mark.series}`}
                    x={mark.x - mark.width! / 2}
                    y={mark.top}
                    width={mark.width}
                    height={mark.height}
                    fill={color(index)}
                    stroke={color(index)}
                    className="forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
                  />
                ) : (
                  <circle
                    key={`${mark.row}-${mark.series}`}
                    cx={mark.x}
                    cy={mark.y}
                    r={3}
                    fill={color(index)}
                    className="forced-colors:fill-[CanvasText]"
                  />
                )
              })}
            </svg>
            {ordered.map((mark, index) => {
              const row = data[mark.row]!,
                item = series[mark.series]!,
                text = `${row.label}, ${item.label}: ${formatValue(mark.value, item)}`
              const pointKey = pointKeys[index]!
              // Native popovers close when their DOM subtree is moved. Keep the
              // panel in the plot while React reorders its inspection target.
              const tooltip = (
                <TooltipContent
                  data-slot="chart-tooltip"
                  className={parts?.tooltip?.className}
                  style={parts?.tooltip?.style}
                >
                  {text}
                </TooltipContent>
              )
              // Keep the trigger out of the inline line box so its center matches the SVG mark.
              return (
                <div
                  key={pointKey}
                  className="absolute grid -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${(mark.x / model.width) * 100}%`,
                    top: `${(mark.y / model.height) * 100}%`
                  }}
                >
                  <Tooltip openDelay={150}>
                    <TooltipTrigger
                      aria-label={text}
                      data-slot="chart-point"
                      tabIndex={tabStop === pointKey ? 0 : -1}
                      motion="off"
                      style={parts?.point?.style}
                      // A point is an inspection target, not an action, so none of Button's look applies.
                      render={native => (
                        <button
                          {...native}
                          className={cn(pointClass, parts?.point?.className)}
                        />
                      )}
                      onClick={event => event.preventDefault()}
                      onFocus={() => setFocused({ key: pointKey, index })}
                      onKeyDown={event => {
                        if (event.altKey || event.ctrlKey || event.metaKey) return
                        const rtl =
                          event.currentTarget.ownerDocument.defaultView!.getComputedStyle(
                            event.currentTarget
                          ).direction === 'rtl'
                        let next: number | undefined
                        if (event.key === 'Home') next = 0
                        else if (event.key === 'End') next = ordered.length - 1
                        else if (event.key === 'ArrowRight') next = index + (rtl ? -1 : 1)
                        else if (event.key === 'ArrowLeft') next = index + (rtl ? 1 : -1)
                        else if (event.key === 'ArrowDown') next = index + 1
                        else if (event.key === 'ArrowUp') next = index - 1
                        if (next !== undefined) {
                          event.preventDefault()
                          plot
                            ?.querySelectorAll<HTMLButtonElement>('[data-slot~="chart-point"]')
                            [Math.max(0, Math.min(ordered.length - 1, next))]?.focus()
                        }
                      }}
                    />
                    {plot ? createPortal(tooltip, plot) : tooltip}
                  </Tooltip>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      ) : (
        <p data-slot="chart-empty">{emptyText}</p>
      )}
      <ul
        data-slot="chart-legend"
        className={cn('m-0 flex list-none flex-wrap gap-4 p-0', parts?.legend?.className)}
        style={parts?.legend?.style}
        aria-label={legendLabel}
      >
        {(kind === 'pie' ? data.map(row => ({ key: row.key, label: row.label })) : series).map(
          (item, index) => (
            <li
              key={item.key}
              className="flex items-center gap-2"
            >
              <svg
                aria-hidden="true"
                width={28}
                height={12}
              >
                <line
                  x1={0}
                  x2={28}
                  y1={6}
                  y2={6}
                  stroke={color(index)}
                  strokeWidth={3}
                  strokeDasharray={dashes[index % dashes.length]}
                  className="forced-colors:stroke-[CanvasText]"
                />
              </svg>
              {index + 1}. {item.label}
            </li>
          )
        )}
      </ul>
      <Collapsible data-slot="chart-disclosure">
        <CollapsibleTrigger
          className={cn(
            'justify-between px-3 py-2 [&>[data-slot=collapsible-marker]]:order-last',
            '[details[open]>&]:rounded-b-none [details[open]>&]:active:bg-[color-mix(in_oklch,var(--rad-color-foreground)_8%,transparent)]'
          )}
        >
          {tableLabel}
        </CollapsibleTrigger>
        <CollapsibleContent
          className={cn(
            'overflow-hidden rounded-b-[max(0px,calc(var(--rad-collapsible-radius,var(--rad-surface-radius,0.75rem))-var(--rad-collapsible-border-width,var(--rad-surface-border-width,1px))))] [corner-shape:var(--rad-collapsible-corner-shape,var(--rad-surface-corner-shape,round))]',
            'border-t border-t-[var(--rad-collapsible-border-color,var(--rad-color-border))] p-0 forced-colors:border-t-[CanvasText]',
            '*:rounded-none *:border-0 *:shadow-none *:focus-visible:outline-offset-[calc(-1*var(--rad-focus-width,2px))]'
          )}
        >
          <ChartDataTable
            label={label}
            data={data}
            series={series}
            formatValue={formatValue}
            categoryLabel={categoryLabel}
            className={parts?.table?.className}
            style={parts?.table?.style}
          />
        </CollapsibleContent>
      </Collapsible>
    </figure>
  )
}
export function LineChart(props: ChartProps) {
  return (
    <Chart
      {...props}
      kind="line"
    />
  )
}
export function BarChart(props: ChartProps) {
  return (
    <Chart
      {...props}
      kind="bar"
    />
  )
}
export function AreaChart(props: ChartProps) {
  return (
    <Chart
      {...props}
      kind="area"
    />
  )
}
export function PieChart(props: PieChartProps) {
  return (
    <Chart
      {...props}
      kind="pie"
    />
  )
}
