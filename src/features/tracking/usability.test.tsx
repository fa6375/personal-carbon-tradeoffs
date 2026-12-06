// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { setupTestEnvironment } from '../../test/dom'
import { localActivityRepository } from './activityRepository'
import { ActivityHistory } from './components/ActivityHistory'
import { ActivityForm } from './components/ActivityForm'
import type { Activity } from './types'
import { emptyForm } from './validation'

setupTestEnvironment()
afterEach(() => vi.restoreAllMocks())
const activities: Activity[] = [
  { id: 'one', date: '2026-01-02', note: 'Lunch', details: { category: 'food', item: 'vegan', servings: 1 }, createdAt: '2026-01-02T12:00:00Z', updatedAt: '2026-01-02T12:00:00Z' },
  { id: 'two', date: '2026-01-03', note: 'Dinner', details: { category: 'food', item: 'beef', servings: 2 }, createdAt: '2026-01-03T12:00:00Z', updatedAt: '2026-01-03T12:00:00Z' },
]

it('combines exact date with search, category and period, and clears the date', () => {
  render(<ActivityHistory activities={activities} onOpen={() => undefined} />)
  fireEvent.change(screen.getByLabelText('Exact date'), { target: { value: '2026-01-02' } })
  expect(screen.queryByText('Dinner')).toBeNull()
  expect(screen.getByText('Lunch')).toBeTruthy()
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Dinner' } })
  expect(screen.getByText(/No activities match/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  expect(screen.getByText('Dinner')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Exact date'), { target: { value: '2026-01-02' } })
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'transport' } })
  expect(screen.queryByText('Lunch')).toBeNull()
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'all' } })
  fireEvent.change(screen.getByLabelText('Period'), { target: { value: '7d' } })
  expect(screen.queryByText('Lunch')).toBeNull()
  fireEvent.change(screen.getByLabelText('Period'), { target: { value: 'all' } })
  fireEvent.click(screen.getByRole('button', { name: 'Clear date' }))
  expect(screen.getByText('Dinner')).toBeTruthy()
})

it('guards dirty forms and permits staying, discarding and reverting changes', () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  render(<ActivityForm initialValues={emptyForm('food')} submitLabel="Save" onSubmit={async () => undefined} onCancel={() => undefined} />)
  const leave = () => window.dispatchEvent(new Event('tracking:beforeleave', { cancelable: true }))
  expect(leave()).toBe(true)
  const note = screen.getByRole('textbox', { name: /Note/ })
  fireEvent.change(note, { target: { value: 'Unsaved' } })
  expect(leave()).toBe(false)
  const unload = new Event('beforeunload', { cancelable: true })
  expect(window.dispatchEvent(unload)).toBe(false)
  const router = vi.fn()
  window.addEventListener('hashchange', router)
  window.history.replaceState(null, '', '#/compare')
  window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: 'http://localhost:3000/#/tracking' }))
  expect(router).not.toHaveBeenCalled()
  expect(window.location.hash).toBe('#/tracking')
  window.removeEventListener('hashchange', router)
  confirm.mockReturnValue(true)
  expect(leave()).toBe(true)
  fireEvent.change(note, { target: { value: '' } })
  confirm.mockClear()
  expect(leave()).toBe(true)
  expect(confirm).not.toHaveBeenCalled()
})

it('restores deleted activity data and makes it available to history', async () => {
  const activity = await localActivityRepository.restore(activities[0])
  await localActivityRepository.remove(activity.id)
  expect(await localActivityRepository.list()).toEqual([])
  await localActivityRepository.restore(activity)
  const restored = await localActivityRepository.list()
  expect(restored).toEqual([activity])
  render(<ActivityHistory activities={restored} onOpen={() => undefined} />)
  expect(screen.getByText('Lunch')).toBeTruthy()
})
