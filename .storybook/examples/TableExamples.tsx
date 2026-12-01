import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TableProps
} from '../../src/index.js'
export type TableTaskOptions = Pick<TableProps, 'className' | 'style' | 'density'>
const frame = { width: '32rem', maxWidth: '100%' }
const members = [
  { name: 'Jordan Rivera', role: 'Researcher', location: 'Lisbon' },
  { name: 'Sam Lee', role: 'Designer', location: 'Seoul' },
  { name: 'Ade Okafor', role: 'Engineer', location: 'Lagos' }
]
export function TeamTable(props: TableTaskOptions) {
  return (
    <div style={frame}>
      <Table {...props}>
        <TableCaption>Team members</TableCaption>
        <TableHead>
          <TableRow>
            <TableHeader>Name</TableHeader>
            <TableHeader>Role</TableHeader>
            <TableHeader>Location</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {members.map(member => (
            <TableRow key={member.name}>
              <TableHeader scope="row">{member.name}</TableHeader>
              <TableCell>{member.role}</TableCell>
              <TableCell>{member.location}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
