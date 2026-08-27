import { Order, User } from '@/types';
import { formatKES } from './currency';

/**
 * Build a printable HTML receipt for an order.
 * Styled to match the Text Book Centre emerald/gold theme.
 */
export function buildReceiptHtml(order: Order, user: User | null): string {
  const dateStr = new Date(order.createdAt).toLocaleString('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const rows = order.items
    .map(
      (item) => `
        <tr>
          <td class="title">${escapeHtml(item.bookTitle)}</td>
          <td class="num">${item.quantity}</td>
          <td class="num">${formatKES(item.price)}</td>
          <td class="num">${formatKES(item.price * item.quantity)}</td>
        </tr>`
    )
    .join('');

  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);
  const paidBadge = order.paymentStatus === 'paid' ? 'PAID' : 'UNPAID';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Text Book Centre Receipt</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, "Helvetica Neue", Arial, sans-serif;
    background: #FAF7F2;
    margin: 0;
    padding: 24px;
    color: #1A1A1A;
  }
  .receipt {
    max-width: 560px;
    margin: 0 auto;
    background: #FFFFFF;
    border-radius: 14px;
    border: 1px solid #E8E2D8;
    overflow: hidden;
  }
  .header {
    background: linear-gradient(135deg, #1B4332 0%, #2D6A4F 100%);
    color: #FFFFFF;
    padding: 28px 24px;
  }
  .brand {
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 1px;
  }
  .brand-sub {
    font-size: 12px;
    opacity: 0.85;
    margin-top: 4px;
    letter-spacing: 2px;
    text-transform: uppercase;
  }
  .receipt-title {
    margin-top: 18px;
    font-size: 14px;
    text-transform: uppercase;
    letter-spacing: 3px;
    opacity: 0.9;
  }
  .body { padding: 24px; }
  .meta {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 20px;
    font-size: 13px;
    color: #6B6359;
  }
  .meta .label {
    display: block;
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #9B9389;
    margin-bottom: 3px;
  }
  .meta .value { color: #1A1A1A; font-weight: 600; }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  th {
    text-align: left;
    padding: 10px 8px;
    border-bottom: 2px solid #1B4332;
    color: #1B4332;
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  th.num, td.num { text-align: right; }
  td {
    padding: 12px 8px;
    border-bottom: 1px solid #F0EBE3;
  }
  td.title { color: #1A1A1A; font-weight: 600; }
  .totals { margin-top: 18px; }
  .totals .row {
    display: flex;
    justify-content: space-between;
    padding: 6px 0;
    font-size: 14px;
    color: #6B6359;
  }
  .totals .grand {
    border-top: 2px solid #1B4332;
    margin-top: 10px;
    padding-top: 14px;
    font-size: 20px;
    font-weight: 700;
    color: #1B4332;
  }
  .paid-badge {
    display: inline-block;
    margin-top: 16px;
    padding: 6px 14px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 2px;
    background: ${order.paymentStatus === 'paid' ? '#E8F5E9' : '#FFF8E7'};
    color: ${order.paymentStatus === 'paid' ? '#1B4332' : '#E67E22'};
  }
  .footer {
    text-align: center;
    padding: 22px 24px 28px;
    color: #9B9389;
    font-size: 12px;
    border-top: 1px solid #F0EBE3;
  }
  .footer .accent { color: #D4A843; font-weight: 600; }
  @media print {
    body { background: #fff; padding: 0; }
    .receipt { border: none; border-radius: 0; }
  }
</style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <div class="brand">TEXT BOOK CENTRE</div>
      <div class="brand-sub">Read. Learn. Excel.</div>
      <div class="receipt-title">Payment Receipt</div>
    </div>
    <div class="body">
      <div class="meta">
        <div>
          <span class="label">Receipt No.</span>
          <span class="value">#${escapeHtml(order.id.slice(-8).toUpperCase())}</span>
        </div>
        <div>
          <span class="label">Date</span>
          <span class="value">${dateStr}</span>
        </div>
        <div>
          <span class="label">Customer</span>
          <span class="value">${escapeHtml(user?.name ?? order.userName)}</span>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Book</th>
            <th class="num">Qty</th>
            <th class="num">Unit Price</th>
            <th class="num">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
      <div class="totals">
        <div class="row"><span>Items</span><span>${itemCount}</span></div>
        <div class="row grand"><span>Total Paid</span><span>${formatKES(order.total)}</span></div>
        <span class="paid-badge">${paidBadge}</span>
      </div>
    </div>
    <div class="footer">
      Thank you for shopping at <span class="accent">Text Book Centre</span>.<br/>
      Keep this receipt for your records.<br/>
      Questions? support@textbookcentre.com
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
