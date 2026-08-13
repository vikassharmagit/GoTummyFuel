import { useNavigate } from 'react-router-dom';
import './TableBlock.css';

export default function TableBlock({ table }) {
  const navigate = useNavigate();
  const isOccupied = table.status === 'OCCUPIED';
  const isTakeaway = table.tableNumber === 0;

  const label = isTakeaway ? '🛵 Takeaway' : `Table ${table.tableNumber}`;
  const statusLabel = isOccupied ? 'Occupied' : 'Free';

  return (
    <div
      className={`table-block ${isOccupied ? 'occupied' : 'free'}`}
      onClick={() => navigate(`/order/${table.tableNumber}`)}
      role="button"
      aria-label={`${label} - ${statusLabel}`}
      id={`table-block-${table.tableNumber}`}
    >
      <div className="table-icon">
        {isTakeaway ? '🛵' : '🪑'}
      </div>
      <div className="table-label">{isTakeaway ? 'Takeaway' : `Table ${table.tableNumber}`}</div>
      <div className={`table-status-badge ${isOccupied ? 'badge-red' : 'badge-green'} badge`}>
        {statusLabel}
      </div>
      {isOccupied && <div className="occupied-pulse" />}
    </div>
  );
}
