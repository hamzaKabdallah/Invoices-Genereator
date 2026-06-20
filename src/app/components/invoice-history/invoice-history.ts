import { Component, ChangeDetectionStrategy, inject, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DbService, Invoice } from '../../services/db.service';

@Component({
  selector: 'app-invoice-history',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="history-container">
      <div class="card">
        <div class="card-header">
          <h3>Invoice History ({{ dbService.invoices().length }})</h3>
          @if (dbService.isFirebaseConnected()) {
            <span class="sync-badge">Synced to Firestore</span>
          } @else {
            <span class="sync-badge local">Local Mode</span>
          }
        </div>

        <div class="table-container">
          @if (dbService.invoices().length === 0) {
            <div class="empty-state">
              No saved invoices found. Go to "Invoice Creator" to make one!
            </div>
          } @else {
            <table class="history-table">
              <thead>
                <tr>
                  <th>Quotation #</th>
                  <th>Bill To</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (inv of dbService.invoices(); track inv.id) {
                  <tr>
                    <td class="quotation-cell">{{ inv.quotationNumber }}</td>
                    <td class="client-cell arabic-text">{{ inv.billTo }}</td>
                    <td class="date-cell">{{ formatDate(inv.date) }}</td>
                    <td class="items-cell">{{ inv.items.length }} items</td>
                    <td class="total-cell">JOD {{ inv.total.toFixed(2) }}</td>
                    <td class="actions-cell">
                      <button class="btn btn-secondary btn-sm" (click)="onLoad(inv)">
                        📂 Load in Creator
                      </button>
                      <button class="btn btn-danger btn-sm" (click)="onDelete(inv.id)">
                        🗑️ Delete
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');

    .history-container {
      max-width: 1000px;
      margin: 0 auto;
    }
    .card {
      background: rgba(255, 255, 255, 0.08);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3);
      padding: 24px;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      padding-bottom: 16px;
      margin-bottom: 20px;
      flex-wrap: wrap;
      gap: 12px;
    }
    .card-header h3 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      color: #fff;
    }
    .sync-badge {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #34d399;
      font-size: 12px;
      font-weight: 500;
      padding: 4px 10px;
      border-radius: 20px;
    }
    .sync-badge.local {
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid rgba(245, 158, 11, 0.3);
      color: #fbbf24;
    }
    .table-container {
      width: 100%;
      max-width: 100%;
      overflow-x: auto;
    }
    .history-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    .history-table th {
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      padding: 14px 12px;
      color: #94a3b8;
      font-size: 13px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .history-table td {
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      padding: 14px 12px;
      color: #cbd5e1;
      font-size: 14px;
    }
    .history-table tr:hover td {
      background: rgba(255, 255, 255, 0.02);
      color: #fff;
    }
    .quotation-cell {
      font-weight: 600;
      color: #3b82f6;
    }
    .client-cell {
      font-weight: 600;
      font-family: 'Cairo', sans-serif;
    }
    .total-cell {
      font-family: monospace;
      font-weight: 700;
      color: #34d399;
    }
    .actions-cell {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .btn {
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.2s ease;
    }
    .btn-secondary {
      background: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
    }
    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.15);
      color: #fff;
    }
    .btn-danger {
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.2);
      color: #f87171;
    }
    .btn-danger:hover {
      background: rgba(239, 68, 68, 0.2);
      color: #fff;
    }
    .empty-state {
      text-align: center;
      padding: 60px 20px;
      color: #94a3b8;
      font-size: 16px;
    }
    .arabic-text {
      direction: rtl;
      text-align: left;
    }
    @media (max-width: 600px) {
      .history-table th, .history-table td {
        padding: 8px 6px !important;
        font-size: 12px !important;
      }
      .actions-cell {
        flex-direction: column !important;
        gap: 4px !important;
      }
      .btn {
        padding: 4px 8px !important;
        font-size: 11px !important;
        width: 100% !important;
        text-align: center !important;
        justify-content: center !important;
        display: flex;
        align-items: center;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InvoiceHistoryComponent {
  dbService = inject(DbService);

  @Output() loadInvoice = new EventEmitter<Invoice>();

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    try {
      const dateObj = new Date(dateStr);
      const day = dateObj.getDate();
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const month = months[dateObj.getMonth()];
      const year = dateObj.getFullYear();
      return `${day}-${month}-${year}`;
    } catch {
      return dateStr;
    }
  }

  onLoad(invoice: Invoice) {
    this.loadInvoice.emit(invoice);
  }

  async onDelete(id?: string) {
    if (!id) return;
    if (confirm('Are you sure you want to permanently delete this invoice from history?')) {
      try {
        await this.dbService.deleteInvoice(id);
      } catch (e) {
        console.error('Error deleting invoice:', e);
      }
    }
  }
}
