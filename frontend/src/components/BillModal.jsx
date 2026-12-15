import { useEffect, useState } from 'react';
import './BillModal.css';

const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

export default function BillModal({ billData, tableLabel, onClose, onPay, paying, readOnly = false }) {
  const { orders = [], total = 0 } = billData || {};
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const receiptMethod = orders.find((order) => order.paymentMethod)?.paymentMethod || paymentMethod;
  const savedCustomerName = orders.find((order) => order.customerName)?.customerName || '';
  const savedCustomerMobile = orders.find((order) => order.customerMobile)?.customerMobile || '';
  const receiptName = readOnly ? savedCustomerName : customerName.trim();
  const receiptMobile = readOnly ? savedCustomerMobile : customerMobile.trim();
  const methodLabels = { CASH: 'Cash', UPI: 'UPI', CARD: 'Card' };
  const receiptMethodLabel = methodLabels[receiptMethod] || 'Not recorded';

  const handlePrint = () => {
    const receiptWindow = window.open('', '_blank', 'width=480,height=720');
    if (!receiptWindow) return;

    const orderRows = orders.map((order) => {
      const quantity = Number(order.quantity) || 0;
      const price = Number(order.priceAtOrder) || 0;
      return `
        <tr>
          <td>${escapeHtml(order.menuItem?.name)}</td>
          <td>${quantity}</td>
          <td>Rs. ${price.toFixed(2)}</td>
          <td>Rs. ${(price * quantity).toFixed(2)}</td>
        </tr>`;
    }).join('');
    const customerLines = [
      receiptName ? `Hello, ${escapeHtml(receiptName)}` : '',
      receiptMobile ? `Mob: ${escapeHtml(receiptMobile)}` : '',
    ].filter(Boolean).join('<br />');

    receiptWindow.document.write(`<!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <title>FACADE - Cafe & More Receipt</title>
          <style>
            @page { margin: 12mm; }
            * { box-sizing: border-box; }
            body { margin: 0; color: #111; font-family: Arial, sans-serif; font-size: 12px; }
            .receipt { max-width: 720px; margin: 0 auto; }
            h1 { margin: 0 0 6px; font-size: 22px; }
            .meta { margin: 0 0 18px; color: #444; }
            table { width: 100%; border-collapse: collapse; }
            th, td { padding: 9px 6px; border-bottom: 1px solid #ddd; text-align: right; }
            th:first-child, td:first-child { text-align: left; }
            th { background: #f2f2f2; font-size: 10px; text-transform: uppercase; }
            .total { display: flex; justify-content: flex-end; gap: 32px; margin-top: 16px; font-size: 18px; font-weight: 700; }
          </style>
        </head>
        <body>
          <main class="receipt">
            <h1>FACADE - Cafe &amp; More</h1>
            <p class="meta">${customerLines ? `${customerLines}<br />` : ''}Bill for ${escapeHtml(tableLabel)}<br />Payment: ${escapeHtml(receiptMethodLabel)}<br />Printed ${escapeHtml(new Date().toLocaleString('en-IN'))}</p>
            <table>
              <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
              <tbody>${orderRows}</tbody>
            </table>
            <div class="total"><span>Total</span><span>Rs. ${Number(total).toFixed(2)}</span></div>
          </main>
          <script>window.addEventListener('load', () => { window.print(); window.onafterprint = () => window.close(); });</script>
        </body>
      </html>`);
    receiptWindow.document.close();
  };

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

        {readOnly ? (
          (savedCustomerName || savedCustomerMobile) && (
            <div className="bill-customer-receipt">
              {savedCustomerName && <strong>Hello, {savedCustomerName}</strong>}
              {savedCustomerMobile && <span>Mob: {savedCustomerMobile}</span>}
            </div>
          )
        ) : (
          <div className="bill-customer-fields">
            <label>
              <span className="bill-customer-label">Customer name <em>Optional</em></span>
              <input
                className="bill-customer-input"
                type="text"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                maxLength={100}
                autoComplete="name"
                placeholder="Name for the bill"
              />
            </label>
            <label>
              <span className="bill-customer-label">Mobile number <em>Optional</em></span>
              <input
                className="bill-customer-input"
                type="tel"
                value={customerMobile}
                onChange={(event) => setCustomerMobile(event.target.value)}
                maxLength={20}
                autoComplete="tel"
                inputMode="tel"
                placeholder="Mobile number"
              />
            </label>
          </div>
        )}

        {readOnly ? (
          <p className="bill-history-payment">Paid via <strong>{receiptMethodLabel}</strong></p>
        ) : (
          <label className="bill-payment-method">
            Payment method
            <select className="bill-payment-select" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
            </select>
          </label>
        )}

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose} id="bill-cancel-btn">Cancel</button>
          <button
            className="btn btn-ghost"
            onClick={handlePrint}
            disabled={orders.length === 0}
            id="bill-print-btn"
          >
            🖨️ Print
          </button>
          {!readOnly && (
            <button
              className="btn btn-success btn-lg"
              onClick={() => onPay(paymentMethod, customerName, customerMobile)}
              disabled={paying || orders.length === 0}
              id="bill-pay-btn"
            >
              {paying ? '⏳ Processing...' : '✅ Confirm Payment'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
