import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import './DailyClosingPage.css';

const dateToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const monthToday = () => dateToday().slice(0, 7);
const pad = (value) => String(value).padStart(2, '0');
const formatDateKey = (year, monthIndex, day) => `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
const money = (value) => `₹${Number(value || 0).toFixed(2)}`;

export default function DailyClosingPage() {
  const navigate = useNavigate();
  const [date, setDate] = useState(dateToday);
  const [calendarMonth, setCalendarMonth] = useState(monthToday);
  const [calendarSales, setCalendarSales] = useState({});
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refundOrder, setRefundOrder] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [message, setMessage] = useState(null);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [confirmReopenOpen, setConfirmReopenOpen] = useState(false);
  const datePickerRef = useRef(null);
  const closeDialogRef = useRef(null);
  const reopenDialogRef = useRef(null);

  const [calendarYear, calendarMonthNumber] = calendarMonth.split('-').map(Number);
  const calendarMonthIndex = calendarMonthNumber - 1;
  const calendarDayCount = new Date(calendarYear, calendarMonthNumber, 0).getDate();
  const calendarStartOffset = (new Date(calendarYear, calendarMonthIndex, 1).getDay() + 6) % 7;
  const calendarCells = useMemo(() => [
    ...Array(calendarStartOffset).fill(null),
    ...Array.from({ length: calendarDayCount }, (_, index) => index + 1),
  ], [calendarDayCount, calendarStartOffset]);
  const currentMonth = monthToday();

  useEffect(() => {
    let active = true;
    setCalendarLoading(true);
    setCalendarError(false);
    api.get('/closing/calendar', { params: { month: calendarMonth } })
      .then((response) => {
        if (!active) return;
        setCalendarSales(Object.fromEntries(response.data.map((day) => [day.date, day.hasSales])));
      })
      .catch(() => {
        if (!active) return;
        setCalendarSales({});
        setCalendarError(true);
      })
      .finally(() => {
        if (active) setCalendarLoading(false);
      });
    return () => { active = false; };
  }, [calendarMonth]);

  useEffect(() => {
    if (!calendarOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!datePickerRef.current?.contains(event.target)) setCalendarOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setCalendarOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [calendarOpen]);

  useEffect(() => {
    const dialog = closeDialogRef.current;
    if (!dialog) return;
    if (confirmCloseOpen && !dialog.open) dialog.showModal();
    if (!confirmCloseOpen && dialog.open) dialog.close();
  }, [confirmCloseOpen]);

  useEffect(() => {
    const dialog = reopenDialogRef.current;
    if (!dialog) return;
    if (confirmReopenOpen && !dialog.open) dialog.showModal();
    if (!confirmReopenOpen && dialog.open) dialog.close();
  }, [confirmReopenOpen]);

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
    setConfirmCloseOpen(false);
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
    setConfirmReopenOpen(false);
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
  const shiftCalendarMonth = (offset) => {
    const next = new Date(calendarYear, calendarMonthIndex + offset, 1);
    setCalendarMonth(`${next.getFullYear()}-${pad(next.getMonth() + 1)}`);
  };
  const selectedDateLabel = new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <div className="daily-closing-page">
      <header className="daily-closing-header no-print">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>← Floor</button>
          <h1>Daily Closing</h1>
          <p>Review collections and refunds, then save the day’s closing report.</p>
        </div>
        <div className="daily-closing-actions">
          <div className="closing-date-picker" ref={datePickerRef}>
            <span className="closing-date-label" id="closing-date-label">Date</span>
            <button
              className="input closing-date-trigger"
              type="button"
              aria-label={`Date, ${selectedDateLabel}`}
              aria-haspopup="dialog"
              aria-expanded={calendarOpen}
              aria-controls="closing-date-calendar"
              onClick={() => {
                setCalendarMonth(date.slice(0, 7));
                setCalendarOpen((open) => !open);
              }}
            >
              <span>{selectedDateLabel}</span><span className="closing-date-trigger-icon" aria-hidden="true">▾</span>
            </button>
            {calendarOpen && (
              <div className="closing-calendar" id="closing-date-calendar" role="dialog" aria-label="Choose report date">
                <div className="closing-calendar-header">
                  <button
                    className="closing-calendar-nav"
                    type="button"
                    aria-label="Previous month"
                    onClick={() => shiftCalendarMonth(-1)}
                  >‹</button>
                  <h2>{new Date(calendarYear, calendarMonthIndex, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h2>
                  <button
                    className="closing-calendar-nav"
                    type="button"
                    aria-label="Next month"
                    disabled={calendarMonth >= currentMonth}
                    onClick={() => shiftCalendarMonth(1)}
                  >›</button>
                </div>
                <div className="closing-calendar-grid closing-calendar-weekdays" aria-hidden="true">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <span key={day}>{day}</span>)}
                </div>
                <div className="closing-calendar-grid">
                  {calendarCells.map((day, index) => {
                    if (day === null) return <span className="closing-calendar-empty-cell" key={`empty-${index}`} />;
                    const dayDate = formatDateKey(calendarYear, calendarMonthIndex, day);
                    const hasSales = calendarSales[dayDate];
                    const isFuture = dayDate > dateToday();
                    const salesClass = isFuture || hasSales === undefined ? 'status-unknown' : hasSales ? 'has-sales' : 'no-sales';
                    const salesLabel = isFuture ? 'future date' : hasSales === undefined ? 'sales status unavailable' : hasSales ? 'sales recorded' : 'no sales';
                    return (
                      <button
                        className={`closing-calendar-day ${salesClass} ${date === dayDate ? 'is-selected' : ''}`}
                        key={dayDate}
                        type="button"
                        disabled={isFuture}
                        aria-label={`${new Date(`${dayDate}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${salesLabel}`}
                        aria-pressed={date === dayDate}
                        onClick={() => { setDate(dayDate); setCalendarOpen(false); }}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
                <div className="closing-calendar-footer">
                  <span className="closing-calendar-legend"><i className="has-sales" />Sales</span>
                  <span className="closing-calendar-legend"><i className="no-sales" />No sales</span>
                  <span className="closing-calendar-fetch-status" aria-live="polite">
                    {calendarLoading ? 'Loading…' : calendarError ? 'Status unavailable' : ''}
                  </span>
                </div>
              </div>
            )}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print report</button>
          {report?.closed && date === dateToday() ? (
            <button className="btn btn-ghost btn-sm" onClick={() => setConfirmReopenOpen(true)} disabled={busy}>Reopen day</button>
          ) : !report?.closed ? (
            <button className="btn btn-primary btn-sm" onClick={() => setConfirmCloseOpen(true)} disabled={busy || loading || date !== dateToday()}>
              {busy ? 'Saving…' : 'Close day'}
            </button>
          ) : null}
        </div>
      </header>

      <dialog
        ref={closeDialogRef}
        className="closing-confirm-dialog no-print"
        aria-labelledby="closing-confirm-title"
        aria-describedby="closing-confirm-description"
        onClose={() => setConfirmCloseOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setConfirmCloseOpen(false);
        }}
      >
        <h2 id="closing-confirm-title">Close day?</h2>
        <p id="closing-confirm-description">
          Once the day is closed, you will not be able to add orders or take payments until it is reopened. Are you sure you want to close the day?
        </p>
        <div className="closing-confirm-actions">
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => setConfirmCloseOpen(false)}>
            No
          </button>
          <button className="btn btn-primary btn-sm" type="button" onClick={closeDay}>
            Yes, close day
          </button>
        </div>
      </dialog>

      <dialog
        ref={reopenDialogRef}
        className="closing-confirm-dialog no-print"
        aria-labelledby="reopen-confirm-title"
        aria-describedby="reopen-confirm-description"
        onClose={() => setConfirmReopenOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setConfirmReopenOpen(false);
        }}
      >
        <h2 id="reopen-confirm-title">Reopen day?</h2>
        <p id="reopen-confirm-description">
          Reopen {selectedDateLabel} to correct the report?
        </p>
        <div className="closing-confirm-actions">
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => setConfirmReopenOpen(false)}>
            No
          </button>
          <button className="btn btn-primary btn-sm" type="button" onClick={reopenDay}>
            Yes
          </button>
        </div>
      </dialog>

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
