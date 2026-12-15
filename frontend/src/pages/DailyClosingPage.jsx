import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import './DailyClosingPage.css';

const dateToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const money = (value) => `₹${Number(value || 0).toFixed(2)}`;

export default function DailyClosingPage() {
  const navigate = useNavigate();
  const [date, setDate] = useState(dateToday);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refundOrder, setRefundOrder] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [message, setMessage] = useState(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/closing', { params: { date } });
      setReport(response.data);
      setMessage(null);
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Unable to load this day’s report.' });
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { loadReport(); }, [loadReport]);

  const closeDay = async () => {
    if (!window.confirm(`Close the report for ${date}? Unpaid orders must be settled first.`)) return;
    setBusy(true);
    try {
      const response = await api.post('/closing/close', null, { params: { date } });
      setReport(response.data);
      setMessage({ type: 'success', text: 'Day closed. The report is saved.' });
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Could not close the day.' });
    } finally {
      setBusy(false);
    }
  };

  const reopenDay = async () => {
    if (!window.confirm(`Reopen ${date} to correct the report?`)) return;
    setBusy(true);
    try {
      const response = await api.post('/closing/reopen', null, { params: { date } });
      setReport(response.data);
      setMessage({ type: 'success', text: 'Day reopened. You can make corrections and close it again.' });
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Could not reopen the day.' });
    } finally {
      setBusy(false);
    }
  };

  const submitRefund = async (event) => {
    event.preventDefault();
    if (!refundOrder) return;
    setBusy(true);
    try {
      const response = await api.post(`/closing/orders/${refundOrder.orderId}/refund`, {
        amount: Number(refundAmount),
        reason: refundReason,
      });
      setReport(response.data);
      setRefundOrder(null);
      setRefundAmount('');
      setRefundReason('');
      setMessage({ type: 'success', text: 'Refund recorded in the daily report.' });
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Could not record the refund.' });
    } finally {
      setBusy(false);
    }
  };

  const canRecordRefund = date === dateToday() && !report?.closed;

  return (
    <div className="daily-closing-page">
      <header className="daily-closing-header no-print">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>← Floor</button>
          <h1>Daily Closing</h1>
          <p>Review collections and refunds, then save the day’s closing report.</p>
        </div>
        <div className="daily-closing-actions">
          <label>Date<input className="input" type="date" value={date} max={dateToday()} onChange={(event) => setDate(event.target.value)} /></label>
          <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print report</button>
          {report?.closed && date === dateToday() ? (
            <button className="btn btn-ghost btn-sm" onClick={reopenDay} disabled={busy}>Reopen day</button>
          ) : !report?.closed ? (
            <button className="btn btn-primary btn-sm" onClick={closeDay} disabled={busy || loading || date !== dateToday()}>
              {busy ? 'Saving…' : 'Close day'}
            </button>
          ) : null}
        </div>
      </header>

      <main className="daily-closing-content">
        {message && <p className={`closing-message ${message.type}`} role="status">{message.text}</p>}
        {loading ? <p className="closing-empty">Loading report…</p> : report && (
          <>
            <section className="closing-status-line">
              <div>
                <h2>{new Date(`${report.businessDate}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h2>
                {report.closed
                  ? <p>Closed by {report.closedBy} · {new Date(report.closedAt).toLocaleString('en-IN')}</p>
                  : <p>Open report · collections update as payments are confirmed</p>}
              </div>
              <span className={`closing-state ${report.closed ? 'is-closed' : ''}`}>{report.closed ? 'Closed' : 'Open'}</span>
            </section>

            <section className="closing-totals" aria-label="Daily totals">
              <div className="closing-total"><span>Cash</span><strong>{money(report.cashSales)}</strong></div>
              <div className="closing-total"><span>UPI</span><strong>{money(report.upiSales)}</strong></div>
              <div className="closing-total"><span>Card</span><strong>{money(report.cardSales)}</strong></div>
              {Number(report.unspecifiedSales) > 0 && <div className="closing-total"><span>Method not recorded</span><strong>{money(report.unspecifiedSales)}</strong></div>}
              <div className="closing-total"><span>Gross sales</span><strong>{money(report.grossSales)}</strong></div>
              <div className="closing-total"><span>Refunds</span><strong className="closing-refunds">−{money(report.refunds)}</strong></div>
              <div className="closing-total net-total"><span>Net sales</span><strong>{money(report.netSales)}</strong></div>
            </section>

            {report.closed && <p className="closing-note">This saved report is a snapshot. Reopen the day before making corrections.</p>}

            <section className="closing-section">
              <div className="closing-section-heading"><h2>Payments</h2><span>{report.payments.length} line items</span></div>
              {report.payments.length === 0 ? <p className="closing-empty">No paid orders for this date.</p> : (
                <div className="closing-table-wrap"><table className="closing-table">
                  <thead><tr><th>Time</th><th>Table</th><th>Item</th><th>Method</th><th>Sale</th><th>Refunded</th><th>Remaining</th><th className="no-print">Action</th></tr></thead>
                  <tbody>{report.payments.map((payment) => (
                    <tr key={payment.orderId}>
                      <td>{new Date(payment.paidAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td>
                      <td>{payment.tableNumber === 0 ? 'Takeaway' : `T${payment.tableNumber}`}</td>
                      <td>{payment.itemName}</td>
                      <td>{payment.paymentMethod === 'UNSPECIFIED' ? 'Not recorded' : payment.paymentMethod}</td>
                      <td>{money(payment.amount)}</td>
                      <td>{money(payment.refunded)}</td>
                      <td>{money(payment.refundable)}</td>
                      <td className="no-print">{canRecordRefund && Number(payment.refundable) > 0 && (
                        <button className="btn btn-ghost btn-sm" onClick={() => { setRefundOrder(payment); setRefundAmount(payment.refundable); }}>
                          Record refund
                        </button>
                      )}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </section>

            {refundOrder && canRecordRefund && (
              <form className="refund-form no-print" onSubmit={submitRefund}>
                <div><h2>Record refund · {refundOrder.itemName}</h2><p>Enter the refund already issued to the customer.</p></div>
                <label>Amount (INR)<input className="input" type="number" min="0.01" max={refundOrder.refundable} step="0.01" value={refundAmount} onChange={(event) => setRefundAmount(event.target.value)} required /></label>
                <label>Reason<input className="input" value={refundReason} onChange={(event) => setRefundReason(event.target.value)} maxLength="240" placeholder="e.g. Item returned" required /></label>
                <div className="refund-actions">
                  <button className="btn btn-ghost btn-sm" type="button" onClick={() => setRefundOrder(null)}>Cancel</button>
                  <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>Save refund</button>
                </div>
                <p className="refund-disclaimer">This records the refund in the report; process the actual payment refund separately.</p>
              </form>
            )}

            <section className="closing-section">
              <div className="closing-section-heading"><h2>Refunds recorded</h2><span>{report.refundEntries.length} entries</span></div>
              {report.refundEntries.length === 0 ? <p className="closing-empty">No refunds recorded for this date.</p> : (
                <div className="closing-table-wrap"><table className="closing-table">
                  <thead><tr><th>Time</th><th>Table</th><th>Item</th><th>Reason</th><th>Amount</th><th>Recorded by</th></tr></thead>
                  <tbody>{report.refundEntries.map((refund) => (
                    <tr key={refund.id}><td>{new Date(refund.refundedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td><td>{refund.tableNumber === 0 ? 'Takeaway' : `T${refund.tableNumber}`}</td><td>{refund.itemName}</td><td>{refund.reason}</td><td>{money(refund.amount)}</td><td>{refund.recordedBy}</td></tr>
                  ))}</tbody>
                </table></div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
