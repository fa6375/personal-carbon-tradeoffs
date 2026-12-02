import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { useI18n } from '../../../i18n'
import type { ComparisonResult } from '../types'

interface NewComparisonDialogProps {
  open: boolean
  result: ComparisonResult | null
  /** The current comparison is already saved in the account. */
  saved: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** UX-04: asks before "New comparison" clears the current comparison. */
export function NewComparisonDialog({ open, result, saved, onConfirm, onCancel }: NewComparisonDialogProps) {
  const { t } = useI18n()
  if (!result) return null
  const { from, to } = result.input.journey
  return (
    <ConfirmDialog
      open={open}
      title={t('compare.newComparisonConfirm.title')}
      message={`${t('compare.newComparisonConfirm.message', { from, to })} ${
        saved ? t('compare.newComparisonConfirm.saved') : t('compare.newComparisonConfirm.notSaved')
      }`}
      confirmLabel={t('compare.newComparisonConfirm.confirm')}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}
