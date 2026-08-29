import { useNavigate } from 'react-router-dom';
import './TableBlock.css';

export default function TableBlock({ table, canManage = false, onEdit, onRemove }) {
  const navigate = useNavigate();
  const isOccupied = table.status === 'OCCUPIED';
  const isTakeaway = table.tableNumber === 0;

  const displayName = table.displayName || (isTakeaway ? 'Takeaway' : `Table ${table.tableNumber}`);
  const label = `${isTakeaway ? '🛵' : '🪑'} ${displayName}`;
  const statusLabel = isOccupied ? 'Occupied' : 'Free';

  return (
    <div
      className={`table-block ${isOccupied ? 'occupied' : 'free'}`}
      onClick={() => navigate(`/order/${table.tableNumber}`)}
      role="button"
      aria-label={`${label} - ${statusLabel}`}
      id={`table-block-${table.tableNumber}`}
    >
      {canManage && (
        <div className="table-actions" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            className="table-action-btn"
            onClick={() => onEdit(table)}
            aria-label={`Rename ${displayName}`}
            title="Rename table"
          >
            ✎
          </button>
          {!isTakeaway && (
            <button
              type="button"
              className="table-action-btn table-remove-btn"
              onClick={() => onRemove(table)}
              disabled={isOccupied}
              aria-label={`Remove ${displayName}`}
              title={isOccupied ? 'Finish the open order before removing this table' : 'Remove table'}
            >
              ×
            </button>
          )}
        </div>
      )}
      <div className="table-icon">
        {isTakeaway ? '🛵' : '🪑'}
      </div>
      <div className="table-label">{displayName}</div>
      <div className={`table-status-badge ${isOccupied ? 'badge-red' : 'badge-green'} badge`}>
        {statusLabel}
      </div>
      {isOccupied && <div className="occupied-pulse" />}
    </div>
  );
}
