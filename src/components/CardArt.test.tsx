import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CardArt } from './CardArt'

describe('CardArt', () => {
  it('draws one shape per filled cell, skips gaps, and stays hidden from screen readers', () => {
    const { container } = render(<CardArt card="sched" />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg?.querySelectorAll('path')).toHaveLength(7)
    expect(svg?.querySelector('path')).toHaveAttribute('transform', 'translate(0 0)')
    expect(svg?.querySelectorAll('path')[4]).toHaveAttribute('transform', 'translate(40 40)')
  })
})
