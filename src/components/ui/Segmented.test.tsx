import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Segmented } from './Segmented'

function Harness() {
  const [value, setValue] = useState<'Day' | 'Week'>('Day')
  return <Segmented options={['Day', 'Week'] as const} value={value} onChange={setValue} label="Range" />
}

const thumbIn = (name: string) => screen.getByRole('button', { name }).querySelector('.segmented-thumb')

describe('Segmented', () => {
  it('slides one highlight to the chosen option', async () => {
    render(<Harness />)
    expect(thumbIn('Day')).not.toBeNull()
    expect(thumbIn('Week')).toBeNull()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Week' }))
    expect(screen.getByRole('button', { name: 'Week' })).toHaveAttribute('aria-pressed', 'true')
    expect(thumbIn('Week')).not.toBeNull()
    expect(document.querySelectorAll('.segmented-thumb')).toHaveLength(1)
  })
})
