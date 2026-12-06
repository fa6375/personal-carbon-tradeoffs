import { useState, type Dispatch } from 'react'
import { Button } from '../../../components/Button'
import { t, useI18n } from '../../../i18n'
import { roundKg, splitKg } from '../budget'
import { formatDateTime, formatKg, formatPercentValue } from '../format'
import { canUndoAdjustment, type GoalPlanAction } from '../goalPlanReducer'
import { CATEGORIES, getCategoryLabel } from '../sampleData'
import type { BudgetAdjustment, GoalPlan } from '../types'
import { Panel } from './GoalsUi'

interface AdjustmentDetailsProps {
  plan: GoalPlan
  selectedId: string | null
  onSelect: (id: string) => void
  dispatch: Dispatch<GoalPlanAction>
}

function summary(adjustment: BudgetAdjustment): string {
  return adjustment.kind === 'reallocate'
    ? t('goals.details.summaryMove', {
        from: getCategoryLabel(adjustment.from),
        to: getCategoryLabel(adjustment.to),
        percent: formatPercentValue(adjustment.percentPoints),
      })
    : t('goals.details.summaryGoal', {
        before: formatPercentValue(adjustment.reductionBefore),
        after: formatPercentValue(adjustment.reductionAfter),
      })
}

/** Screen 9 – Budget adjustment details. */
export function AdjustmentDetails({ plan, selectedId, onSelect, dispatch }: AdjustmentDetailsProps) {
  const { t } = useI18n()
  const [undone, setUndone] = useState(false)
  const selected = plan.adjustments.find((adjustment) => adjustment.id === selectedId) ?? plan.adjustments[0]

  return (
    <Panel id="goals-adjust-details-title" title={t('goals.details.title')} description={t('goals.details.description')}>
      {plan.adjustments.length === 0 ? (
        <p className="goals-empty">{t('goals.details.empty')}</p>
      ) : (
        <div className="goals-adjustments">
          <ul className="goals-adjustments__list" aria-label={t('goals.details.listLabel')}>
            {plan.adjustments.map((adjustment) => (
              <li key={adjustment.id}>
                <button
                  type="button"
                  className="goals-adjustments__button"
                  aria-current={adjustment.id === selected?.id ? 'true' : undefined}
                  onClick={() => onSelect(adjustment.id)}
                >
                  <span>{summary(adjustment)}</span>
                  <span className="goals-hint">{formatDateTime(adjustment.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
          {selected && (
            <AdjustmentDetail
              adjustment={selected}
              canUndo={canUndoAdjustment(plan, selected.id)}
              onUndo={() => {
                dispatch({ type: 'undoAdjustment', id: selected.id })
                setUndone(true)
              }}
            />
          )}
        </div>
      )}
      <p className="goals-success" role="status">
        {undone ? t('goals.adjust.undone') : ''}
      </p>
    </Panel>
  )
}

interface AdjustmentDetailProps {
  adjustment: BudgetAdjustment
  /** Only the newest adjustment, while the plan still has its values (UX-06). */
  canUndo: boolean
  onUndo: () => void
}

function AdjustmentDetail({ adjustment, canUndo, onUndo }: AdjustmentDetailProps) {
  const { t } = useI18n()
  const before = splitKg(adjustment.budgetBefore, adjustment.allocationBefore)
  const after = splitKg(adjustment.budgetAfter, adjustment.allocationAfter)
  const budgetChange = roundKg(adjustment.budgetAfter - adjustment.budgetBefore)

  return (
    <div className="goals-adjustment-detail">
      <h4 className="goals-subheading">{summary(adjustment)}</h4>
      <dl className="goals-detail-list">
        {adjustment.kind === 'reallocate' ? (
          <>
            <div>
              <dt>{t('goals.details.moved')}</dt>
              <dd>
                {t('goals.details.movedValue', {
                  percent: formatPercentValue(adjustment.percentPoints),
                  kg: formatKg(roundKg(after[adjustment.to] - before[adjustment.to])),
                })}
              </dd>
            </div>
            <div>
              <dt>{t('goals.details.fromTo')}</dt>
              <dd>
                {getCategoryLabel(adjustment.from)} → {getCategoryLabel(adjustment.to)}
              </dd>
            </div>
          </>
        ) : (
          <>
            <div>
              <dt>{t('goals.details.reductionGoal')}</dt>
              <dd>
                {formatPercentValue(adjustment.reductionBefore)} → {formatPercentValue(adjustment.reductionAfter)}
              </dd>
            </div>
            <div>
              <dt>{t('goals.details.monthlyBudget')}</dt>
              <dd>
                {formatKg(adjustment.budgetBefore)} → {formatKg(adjustment.budgetAfter)} ({budgetChange > 0 ? '+' : ''}
                {formatKg(budgetChange)})
              </dd>
            </div>
          </>
        )}
        <div>
          <dt>{t('goals.details.when')}</dt>
          <dd>{formatDateTime(adjustment.createdAt)}</dd>
        </div>
        <div>
          <dt>{t('goals.details.reason')}</dt>
          <dd>{adjustment.reason || t('goals.details.noReason')}</dd>
        </div>
      </dl>

      <div className="goals-table-wrap">
        <table className="goals-table">
          <caption className="goals-table__caption">{t('goals.details.caption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('goals.details.category')}</th>
              <th scope="col">{t('goals.details.before')}</th>
              <th scope="col">{t('goals.details.after')}</th>
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((category) => {
              const percentBefore = adjustment.allocationBefore[category.id]
              const percentAfter = adjustment.allocationAfter[category.id]
              const changed = before[category.id] !== after[category.id]
              return (
                <tr key={category.id} className={changed ? 'goals-table__row--changed' : undefined}>
                  <th scope="row">{category.label}</th>
                  <td>
                    {formatPercentValue(percentBefore)} · {formatKg(before[category.id])}
                  </td>
                  <td>
                    {formatPercentValue(percentAfter)} · {formatKg(after[category.id])}
                    {changed && <span className="visually-hidden"> {t('goals.details.changed')}</span>}
                  </td>
                </tr>
              )
            })}
            <tr className="goals-table__total">
              <th scope="row">{t('goals.details.total')}</th>
              <td>{formatKg(adjustment.budgetBefore)}</td>
              <td>{formatKg(adjustment.budgetAfter)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {canUndo && (
        <div className="goals-undo">
          <Button variant="secondary" aria-describedby="goals-undo-hint" onClick={onUndo}>
            {t('goals.details.undo')}
          </Button>
          <p id="goals-undo-hint" className="goals-hint">
            {t('goals.details.undoHint')}
          </p>
        </div>
      )}
    </div>
  )
}
