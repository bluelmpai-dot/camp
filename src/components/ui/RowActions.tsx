import { Icon } from './Icon'

interface Props {
  readonly editLabel: string
  readonly deleteLabel: string
  readonly onEdit: () => void
  readonly onDelete: () => void
}

/** Edit and delete for one row. Quiet until the row is hovered or focused; always visible on touch. */
export function RowActions({ editLabel, deleteLabel, onEdit, onDelete }: Props) {
  return (
    <span className="row-actions">
      <button type="button" className="icon-btn subtle neutral pressable" aria-label={editLabel} onClick={onEdit}>
        <Icon name="pencil" size={15} />
      </button>
      <button type="button" className="icon-btn subtle pressable" aria-label={deleteLabel} onClick={onDelete}>
        <Icon name="trash" size={15} />
      </button>
    </span>
  )
}
