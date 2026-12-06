// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { TrackingPage } from '../../pages/TrackingPage'
import { setupTestEnvironment } from '../../test/dom'
import { useActivities } from './useActivities'
import type { Activity } from './types'

vi.mock('./useActivities')
setupTestEnvironment()
afterEach(() => vi.restoreAllMocks())
const activity: Activity = {
  id: 'one', date: '2026-01-02', note: 'Lunch',
  details: { category: 'food', item: 'vegan', servings: 1 },
  createdAt: '2026-01-02T12:00:00Z', updatedAt: '2026-01-02T12:00:00Z',
}
function setup() {
  const state = {
    status: 'ready' as const, activities: [activity], error: null,
    reload: vi.fn(), create: vi.fn().mockResolvedValue(activity),
    update: vi.fn().mockResolvedValue(activity), remove: vi.fn().mockResolvedValue(undefined),
    restore: vi.fn().mockResolvedValue(activity),
  }
  vi.mocked(useActivities).mockReturnValue(state)
  const view = render(<TrackingPage />)
  fireEvent.click(screen.getByRole('button', { name: 'History' }))
  fireEvent.click(screen.getByRole('button', { name: /Lunch/ }))
  return { state, view }
}

it('leaves the edit form after saving without prompting', async () => {
  const { state } = setup()
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  fireEvent.click(screen.getByRole('button', { name: 'Edit activity' }))
  fireEvent.change(screen.getByRole('textbox', { name: /Note/ }), { target: { value: 'New note' } })
  fireEvent.click(screen.getByRole('button', { name: 'History' }))
  expect(confirm).toHaveBeenCalledOnce()
  expect(screen.getByRole('textbox', { name: /Note/ })).toBeTruthy()
  confirm.mockClear()
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(state.update).toHaveBeenCalledOnce())
  await waitFor(() => expect(screen.queryByRole('textbox', { name: /Note/ })).toBeNull())
  expect(confirm).not.toHaveBeenCalled()
})

it('offers Undo even after deleting the last activity and retains it on restore failure', async () => {
  const { state, view } = setup()
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
  fireEvent.click(screen.getByRole('button', { name: 'Delete activity' }))
  await waitFor(() => expect(state.remove).toHaveBeenCalledWith(activity.id))
  state.activities = []
  view.rerender(<TrackingPage />)
  state.restore.mockRejectedValueOnce(new Error('Restore failed'))
  fireEvent.click(await screen.findByRole('button', { name: 'Undo' }))
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(state.restore).toHaveBeenCalledWith(activity)
  fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull())
  state.activities = [activity]
  view.rerender(<TrackingPage />)
  expect(screen.getByRole('button', { name: /Lunch/ })).toBeTruthy()
})
