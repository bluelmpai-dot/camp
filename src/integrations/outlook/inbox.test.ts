import { describe, expect, it, vi } from 'vitest'
import { GraphError } from '../teams/graph'
import { describeOutlookError } from './errors'
import { fetchInbox, INBOX_PATH, MESSAGES_PATH, parseMessages, receivedLabel, safeOutlookLink } from './inbox'

const rawMessage = (overrides: Record<string, unknown> = {}) => ({
  id: 'm-1',
  subject: 'Lab 7 feedback',
  from: { emailAddress: { name: 'Dr. Tan', address: 'tan@uni.edu' } },
  receivedDateTime: '2026-12-12T05:30:00Z',
  isRead: false,
  webLink: 'https://outlook.office365.com/owa/?ItemID=m-1',
  ...overrides,
})

describe('parseMessages', () => {
  it('keeps well-formed messages and drops anything it cannot show', () => {
    const messages = parseMessages({
      value: [
        rawMessage(),
        rawMessage({ id: 'm-2', subject: '', isRead: true, from: { emailAddress: { address: 'noreply@uni.edu' } } }),
        rawMessage({ id: 'bad-date', receivedDateTime: 'yesterday' }),
        rawMessage({ id: null }),
        'not a message',
      ],
    })
    expect(messages.map((m) => m.id)).toEqual(['m-1', 'm-2'])
    expect(messages[0]).toMatchObject({ subject: 'Lab 7 feedback', from: 'Dr. Tan', unread: true })
    expect(messages[1]).toMatchObject({ subject: '(no subject)', from: 'noreply@uni.edu', unread: false })
  })

  it('caps long subjects and sender names', () => {
    const [message] = parseMessages({ value: [rawMessage({ subject: 'x'.repeat(500) })] })
    expect(message.subject.length).toBeLessThanOrEqual(200)
  })
})

describe('safeOutlookLink', () => {
  it('only links to Outlook on the web over https', () => {
    expect(safeOutlookLink('https://outlook.office365.com/owa/?ItemID=1')).toBe('https://outlook.office365.com/owa/?ItemID=1')
    expect(safeOutlookLink('https://outlook.office.com/mail/id/1')).toBe('https://outlook.office.com/mail/id/1')
    expect(safeOutlookLink('https://outlook.live.com/mail/0/id/1')).toBe('https://outlook.live.com/mail/0/id/1')
    expect(safeOutlookLink('http://outlook.office.com/mail')).toBeNull()
    expect(safeOutlookLink('https://outlook.office.com.evil.example/mail')).toBeNull()
    expect(safeOutlookLink('javascript:alert(1)')).toBeNull()
    expect(safeOutlookLink(42)).toBeNull()
  })
})

describe('fetchInbox', () => {
  it('reads the unread count and the newest messages', async () => {
    const get = vi.fn(async (path: string) => (path === INBOX_PATH ? { unreadItemCount: 3 } : { value: [rawMessage()] }))
    const inbox = await fetchInbox(get)
    expect(get).toHaveBeenCalledWith(INBOX_PATH)
    expect(get).toHaveBeenCalledWith(MESSAGES_PATH)
    expect(inbox.unread).toBe(3)
    expect(inbox.messages).toHaveLength(1)
  })

  it('falls back to counting unread messages when the folder count is missing', async () => {
    const get = vi.fn(async (path: string) =>
      path === INBOX_PATH ? {} : { value: [rawMessage(), rawMessage({ id: 'm-2', isRead: true })] },
    )
    expect((await fetchInbox(get)).unread).toBe(1)
  })
})

describe('receivedLabel', () => {
  const now = new Date(2026, 11, 12, 14, 0)
  it('shows the time today, the weekday this week, and the date before that', () => {
    expect(receivedLabel(new Date(2026, 11, 12, 9, 5), now)).toBe('09:05')
    expect(receivedLabel(new Date(2026, 11, 10, 9, 5), now)).toMatch(/Thu/)
    expect(receivedLabel(new Date(2026, 10, 2, 9, 5), now)).toMatch(/2/)
  })
})

describe('describeOutlookError', () => {
  it('says what happened in one plain sentence', () => {
    expect(describeOutlookError(new GraphError('x', 401))).toMatch(/session expired/)
    expect(describeOutlookError(new GraphError('x', 403))).toMatch(/Mail.ReadBasic/)
    expect(describeOutlookError(new GraphError('x', null))).toMatch(/Couldn't reach Microsoft/)
    expect(describeOutlookError(new GraphError('x', 500))).toMatch(/500/)
    expect(describeOutlookError({ errorCode: 'user_cancelled' })).toBe('Sign-in was cancelled.')
    expect(describeOutlookError({ errorCode: 'popup_window_error' })).toMatch(/blocked/)
    expect(describeOutlookError(new Error('boom'))).toMatch(/Outlook/)
  })
})
