import { afterEach, describe, expect, it, vi } from 'vitest'
import { trapTab } from './useModalLayer'

const tab = (shiftKey = false) => ({ shiftKey, preventDefault: vi.fn() }) as unknown as KeyboardEvent

function card(): HTMLElement {
  const el = document.createElement('div')
  el.tabIndex = -1
  el.innerHTML = '<button>Skip</button><button>Back</button><button>Next</button>'
  document.body.append(el)
  return el
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('trapTab', () => {
  it('wraps from the last control to the first', () => {
    const el = card()
    const [first, , last] = el.querySelectorAll('button')
    last.focus()
    const event = tab()
    trapTab(event, el)
    expect(document.activeElement).toBe(first)
    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('wraps backwards from the first control, or from the card itself, to the last', () => {
    const el = card()
    const [first, , last] = el.querySelectorAll('button')
    first.focus()
    trapTab(tab(true), el)
    expect(document.activeElement).toBe(last)
    el.focus()
    trapTab(tab(true), el)
    expect(document.activeElement).toBe(last)
  })

  it('leaves Tab alone in the middle of the card', () => {
    const el = card()
    el.querySelectorAll('button')[1].focus()
    const event = tab()
    trapTab(event, el)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })
})
