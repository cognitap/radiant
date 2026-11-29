import { Fragment, useEffect, useId, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Pagination,
  PaginationList,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationButton,
  PaginationUnavailable,
  PaginationEllipsis
} from '../../index.js'

const meta = {
  title: 'Components/Pagination',
  component: Pagination
} satisfies Meta<typeof Pagination>

export default meta
type Story = StoryObj

const pages = [1, 2, 3]

function LocalPages() {
  const [page, setPage] = useState(1)
  const numbered = useRef<(HTMLButtonElement | null)[]>([])
  const lastPage = pages.length

  function step(next: number) {
    setPage(next)
    if (next === 1 || next === lastPage) numbered.current[next]?.focus()
  }

  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      <output>
        Page {page} of {lastPage}
      </output>
      <Pagination aria-label="Result pages">
        <PaginationList>
          <PaginationItem>
            <PaginationButton
              disabled={page === 1}
              onClick={() => step(page - 1)}
            >
              Previous
            </PaginationButton>
          </PaginationItem>
          {pages.map(number => (
            <PaginationItem key={number}>
              <PaginationButton
                ref={button => {
                  numbered.current[number] = button
                }}
                current={page === number}
                aria-label={`Page ${number}`}
                onClick={() => setPage(number)}
              >
                {number}
              </PaginationButton>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationButton
              disabled={page === lastPage}
              onClick={() => step(page + 1)}
            >
              Next
            </PaginationButton>
          </PaginationItem>
        </PaginationList>
      </Pagination>
    </div>
  )
}

function LinkedPages() {
  const prefix = `${useId()}-page-`
  const [page, setPage] = useState(1)
  const lastPage = 8
  const nearby = [...new Set([1, page - 1, page, page + 1, lastPage])].filter(
    number => number >= 1 && number <= lastPage
  )
  const shown = nearby.flatMap((number, index) => {
    const previous = nearby[index - 1] ?? number
    return number - previous === 2 ? [previous + 1, number] : [number]
  })

  useEffect(() => {
    function readPage() {
      const hash = window.location.hash
      const next = hash.startsWith(`#${prefix}`) ? Number(hash.slice(prefix.length + 1)) : 1
      setPage(Number.isInteger(next) && next >= 1 && next <= lastPage ? next : 1)
    }

    readPage()
    window.addEventListener('hashchange', readPage)
    return () => window.removeEventListener('hashchange', readPage)
  }, [prefix])

  return (
    <Pagination aria-label="Result page links">
      <PaginationList>
        <PaginationItem>
          {page === 1 ? (
            <PaginationUnavailable>Previous</PaginationUnavailable>
          ) : (
            <PaginationPrevious href={`#${prefix}${page - 1}`} />
          )}
        </PaginationItem>
        {shown.map((number, index) => (
          <Fragment key={number}>
            {number - (shown[index - 1] ?? number) > 1 && (
              <PaginationItem>
                <PaginationEllipsis>
                  {/* Font Awesome Free 6.7.2 by Fonticons, Inc. (https://fontawesome.com), CC BY 4.0. */}
                  <svg
                    viewBox="0 0 448 512"
                    width="16"
                    height="16"
                    fill="currentColor"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d="M8 256a56 56 0 1 1 112 0A56 56 0 1 1 8 256zm160 0a56 56 0 1 1 112 0 56 56 0 1 1 -112 0zm216-56a56 56 0 1 1 0 112 56 56 0 1 1 0-112z" />
                  </svg>
                </PaginationEllipsis>
              </PaginationItem>
            )}
            <PaginationItem>
              <PaginationLink
                id={`${prefix}${number}`}
                href={`#${prefix}${number}`}
                current={page === number}
                aria-label={`Page ${number}`}
              >
                {number}
              </PaginationLink>
            </PaginationItem>
          </Fragment>
        ))}
        <PaginationItem>
          {page === lastPage ? (
            <PaginationUnavailable>Next</PaginationUnavailable>
          ) : (
            <PaginationNext href={`#${prefix}${page + 1}`} />
          )}
        </PaginationItem>
      </PaginationList>
    </Pagination>
  )
}

export const Default: Story = { render: () => <LocalPages /> }
export const PageLinks: Story = { render: () => <LinkedPages /> }
