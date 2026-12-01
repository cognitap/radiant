import { useId, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableFoot,
  TableHead,
  TableHeader,
  TableRow,
  type TableProps
} from './Table.js'

type TableStoryArgs = Pick<TableProps, 'density'> & { wide: boolean }

const members = [
  { name: 'Jordan Rivera', role: 'Designer', email: 'jordan@example.com' },
  { name: 'Sam Lee', role: 'Engineer', email: 'sam@example.com' }
]
const controls = ['Density', 'Wide columns']

const meta = {
  title: 'Components/Table',
  component: Table,
  args: { density: 'normal', wide: false },
  argTypes: {
    density: { name: 'Density', control: 'inline-radio', options: ['tight', 'normal', 'airy'] },
    wide: { name: 'Wide columns', control: 'boolean' }
  },
  parameters: { controls: { include: controls }, docs: { controls: { include: controls } } }
} satisfies Meta<TableStoryArgs>

export default meta

export const Default: StoryObj<TableStoryArgs> = {
  render: function TeamDirectory({ density, wide }) {
    const caption = useId()
    const [email, setEmail] = useState('')

    return (
      <div
        className="grid min-w-0 gap-3"
        style={{ width: 'min(32rem, calc(100vw - 2rem))', maxWidth: '100%' }}
      >
        <TableContainer aria-labelledby={caption}>
          <Table
            density={density}
            style={{ minWidth: wide ? '42rem' : undefined }}
          >
            <TableCaption id={caption}>Team members</TableCaption>
            <TableHead>
              <TableRow>
                <TableHeader>Name</TableHeader>
                <TableHeader>Role</TableHeader>
                <TableHeader>Contact</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {members.map(member => (
                <TableRow key={member.name}>
                  <TableHeader scope="row">{member.name}</TableHeader>
                  <TableCell className="whitespace-nowrap">{member.role}</TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      controlSize="small"
                      className="whitespace-nowrap"
                      aria-label={`Show email for ${member.name}`}
                      onClick={() => setEmail(member.email)}
                    >
                      Show email
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFoot>
              <TableRow>
                <TableCell colSpan={3}>{members.length} members</TableCell>
              </TableRow>
            </TableFoot>
          </Table>
        </TableContainer>
        <output aria-label="Member email">{email}</output>
      </div>
    )
  }
}
