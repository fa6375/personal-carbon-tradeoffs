import { describe, expect, it } from 'vitest'
import { canUndoAdjustment, createInitialPlan, goalPlanReducer } from './goalPlanReducer'

describe('undo the newest budget adjustment (UX-06)', () => {
  const createdAt = '2026-12-05T10:00:00.000Z'

  it('puts the allocation back and removes a category move', () => {
    const start = createInitialPlan()
    const moved = goalPlanReducer(start, {
      type: 'reallocate', id: 'a1', createdAt, from: 'transport', to: 'food', percentPoints: 5, reason: '',
    })
    expect(canUndoAdjustment(moved, 'a1')).toBe(true)
    const undone = goalPlanReducer(moved, { type: 'undoAdjustment', id: 'a1' })
    expect(undone.allocation).toEqual(start.allocation)
    expect(undone.adjustments).toEqual([])
  })

  it('puts the reduction goal back after a goal change', () => {
    const start = createInitialPlan()
    const changed = goalPlanReducer(start, { type: 'changeGoal', id: 'g1', createdAt, reductionPercent: 35, reason: '' })
    const undone = goalPlanReducer(changed, { type: 'undoAdjustment', id: 'g1' })
    expect(undone.reductionPercent).toBe(start.reductionPercent)
    expect(undone.adjustments).toHaveLength(0)
  })

  it('only undoes the newest adjustment, and not after later changes', () => {
    let plan = createInitialPlan()
    plan = goalPlanReducer(plan, { type: 'changeGoal', id: 'g1', createdAt, reductionPercent: 30, reason: '' })
    plan = goalPlanReducer(plan, { type: 'changeGoal', id: 'g2', createdAt, reductionPercent: 40, reason: '' })
    expect(canUndoAdjustment(plan, 'g1')).toBe(false)
    expect(goalPlanReducer(plan, { type: 'undoAdjustment', id: 'g1' })).toBe(plan)

    plan = goalPlanReducer(plan, { type: 'setReduction', percent: 15 })
    expect(canUndoAdjustment(plan, 'g2')).toBe(false)
    expect(goalPlanReducer(plan, { type: 'undoAdjustment', id: 'g2' })).toBe(plan)
  })
})
