import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Matrix,
  MatrixCell,
  MatrixColumnHeader,
  MatrixCorner,
  MatrixRegion,
  MatrixRow,
  MatrixRowHeader
} from './Matrix.js'

const label = 'Cinema seats'
const rows = ['A', 'B', 'C']
const seats = [1, 2, 3, 4, 5, 6]
const reserved = new Set(['A3', 'C4'])

const meta = {
  title: 'Components/Matrix',
  component: Matrix,
  args: { 'aria-label': label, columns: seats.length },
  parameters: { controls: { disable: true } }
} satisfies Meta<typeof Matrix>

export default meta

export const Default: StoryObj<typeof meta> = {
  render: ({ 'aria-label': name = label, columns }) => (
    <div style={{ width: 'min(28rem, calc(100vw - 2rem))', maxWidth: '100%', minWidth: 0 }}>
      <Matrix
        aria-label={name}
        columns={columns}
        type="multiple"
        defaultValue={['B2']}
      >
        <MatrixRow>
          <MatrixCorner />
          {seats.map(seat => (
            <MatrixColumnHeader key={seat}>{seat}</MatrixColumnHeader>
          ))}
        </MatrixRow>
        {rows.map(row => (
          <MatrixRow key={row}>
            <MatrixRowHeader>Row {row}</MatrixRowHeader>
            {seats.map(seat => {
              const id = `${row}${seat}`
              return (
                <MatrixCell
                  key={id}
                  value={id}
                  disabled={reserved.has(id)}
                >
                  {id}
                </MatrixCell>
              )
            })}
          </MatrixRow>
        ))}
        <MatrixRegion
          row={3}
          column={1}
          columnSpan={2}
          label="Extra legroom"
          series={3}
        />
      </Matrix>
    </div>
  )
}
