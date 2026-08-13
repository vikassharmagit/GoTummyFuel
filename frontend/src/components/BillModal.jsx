import { useEffect } from 'react';
import './BillModal.css';

export default function BillModal({ billData, tableLabel, onClose, onPay, paying }) {
  const { orders = [], total = 0 } = billData || {};

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose} id="bill-modal-overlay">
      <div className="modal-box" onClick={(e) => e.stopPropagation()} id="bill-modal">
        <div className="modal-header">
          <div>
            <h2>🧾 Bill</h2>
            <p className="modal-subtitle">{tableLabel}</p>
          </div>
          <button className="modal-close-btn" onClick={onClose} id="bill-modal-close">✕</button>
        </div>

        <div className="bill-items">
          {orders.length === 0 ? (
            <p className="no-orders">No items yet.</p>
          ) : (
            <>
              <div className="bill-header-row">
                <span>Item</span>
                <span>Qty</span>
                <span>Price</span>
                <span>Total</span>
              </div>
              {orders.map((order) => (
                <div key={order.id} className="bill-row">
                  <span>{order.menuItem?.name}</span>
                  <span>×{order.quantity}</span>
                  <span>₹{order.priceAtOrder}</span>
                  <span className="bill-row-total">₹{(order.priceAtOrder * order.quantity).toFixed(2)}</span>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="bill-total-row">
          <span>Total</span>
          <span className="bill-grand-total">₹{Number(total).toFixed(2)}</span>
        </div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose} id="bill-cancel-btn">Cancel</button>
          <button
            className="btn btn-success btn-lg"
            onClick={onPay}
            disabled={paying || orders.length === 0}
            id="bill-pay-btn"
          >
            {paying ? '⏳ Processing...' : '✅ Confirm Payment'}
          </button>
        </div>
      </div>
    </div>
  );
}
