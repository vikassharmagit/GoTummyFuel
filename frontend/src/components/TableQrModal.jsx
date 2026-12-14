import { useEffect, useMemo, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import './TableQrModal.css';

export default function TableQrModal({ onClose }) {
  const qrRef = useRef(null);
  const configuredMenuUrl = import.meta.env.VITE_PUBLIC_MENU_URL?.trim();
  const menuUrl = useMemo(
    () => configuredMenuUrl || `${window.location.origin}/menu`,
    [configuredMenuUrl],
  );

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=500,height=700');
    const svgMarkup = qrRef.current?.outerHTML;
    if (!printWindow || !svgMarkup) return;

    printWindow.document.write(`<!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <title>FACADE Menu QR</title>
          <style>
            @page { margin: 18mm; }
            * { box-sizing: border-box; }
            body { margin: 0; color: #181818; font-family: Arial, sans-serif; }
            main { display: grid; justify-items: center; gap: 18px; text-align: center; }
            h1 { margin: 0; font-size: 28px; }
            h2 { margin: 0; font-size: 20px; font-weight: 500; }
            svg { width: 280px; height: 280px; }
          </style>
        </head>
        <body>
          <main>
            <h1>FACADE - Cafe &amp; More</h1>
            <h2>Scan for Menu</h2>
            ${svgMarkup}
          </main>
          <script>window.addEventListener('load', () => window.print());</script>
        </body>
      </html>`);
    printWindow.document.close();
  };

  return (
    <div className="qr-modal-overlay" onClick={onClose}>
      <section className="qr-modal" onClick={(event) => event.stopPropagation()} aria-label="Menu QR code">
        <button className="qr-modal-close" type="button" onClick={onClose} aria-label="Close menu QR code">×</button>
        <p className="qr-modal-kicker">FACADE - Cafe &amp; More</p>
        <h2>Scan for Menu</h2>
        <div className="qr-code-frame">
          <QRCodeSVG ref={qrRef} value={menuUrl} size={240} level="M" includeMargin />
        </div>
        <button className="btn btn-primary qr-print-btn" type="button" onClick={handlePrint}>Print</button>
      </section>
    </div>
  );
}
