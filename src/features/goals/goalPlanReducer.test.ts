import { describe, expect, it } from 'vitest'
import { getAllocationTotal, rebalanceAllocation } from './budget'
import { createInitialPlan, goalPlanReducer } from './goalPlanReducer'

describe('allocation always adds up to 100% (UX-05)', () => {
  it('shares the rest between the other categories in their current proportions', () => {
    const next = rebalanceAllocation({ transport: 40, food: 40, home: 20 }, 'transport', 70)
    expect(next).toEqual({ transport: 70, food: 20, home: 10 })
  })

  it('splits the rest evenly when the other categories are all 0', () => {
    const next = rebalanceAllocation({ transport: 100, food: 0, home: 0 }, 'transport', 40)
    expect(next).toEqual({ transport: 40, food: 30, home: 30 })
  })

  it('keeps whole percentages that add up to 100 after rounding', () => {
    for (let percent = 0; percent <= 100; percent += 1) {
      const next = rebalanceAllocation({ transport: 41, food: 33, home: 26 }, 'food', percent)
      expect(getAllocationTotal(next)).toBe(100)
      expect(next.food).toBe(percent)
      expect(Object.values(next).every((value) => Number.isInteger(value) && value >= 0)).toBe(true)
    }
  })

  it('clamps out-of-range values and repairs a plan that did not add up', () => {
    expect(rebalanceAllocation({ transport: 60, food: 40, home: 15 }, 'home', 150)).toEqual({
      transport: 0,
      food: 0,
      home: 100,
    })
    expect(getAllocationTotal(rebalanceAllocation({ transport: 60, food: 40, home: 15 }, 'home', 15))).toBe(100)
  })

  it('setAllocation in the reducer never leaves the total above or below 100%', () => {
    let plan = createInitialPlan()
    plan = goalPlanReducer(plan, { type: 'setAllocation', category: 'transport', percent: 56 })
    expect(plan.allocation.transport).toBe(56)
    expect(getAllocationTotal(plan.allocation)).toBe(100)
    plan = goalPlanReducer(plan, { type: 'setAllocation', category: 'home', percent: 5 })
    expect(plan.allocation.home).toBe(5)
    expect(getAllocationTotal(plan.allocation)).toBe(100)
  })
})
