import { Component, ChangeDetectionStrategy, inject, signal, computed, effect, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DbService, Product, InvoiceItem, Invoice } from '../../services/db.service';
import { PdfService } from '../../services/pdf.service';

@Component({
  selector: 'app-invoice-creator',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './invoice-creator.component.html',
  styleUrls: ['./invoice-creator.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InvoiceCreatorComponent {
  dbService = inject(DbService);
  pdfService = inject(PdfService);

  @ViewChild('invoiceSheet') invoiceSheet!: ElementRef<HTMLElement>;

  // Form State Signals
  billTo = signal<string>('');
  dateStr = signal<string>(new Date().toISOString().substring(0, 10));
  quotationNumber = signal<string>('');
  discountPercentage = signal<number>(0);
  items = signal<InvoiceItem[]>([]);
  showDelIcon = signal<boolean>(true);
  documentType = signal<string>('Offer Letter');
  showValidationErrors = signal<boolean>(false);

  // Computed Values
  subtotal = computed(() => {
    return this.items().reduce((sum, item) => sum + item.amount, 0);
  });

  discountAmount = computed(() => {
    return (this.subtotal() * this.discountPercentage()) / 100;
  });

  total = computed(() => {
    return this.subtotal() - this.discountAmount();
  });

  // Calculate dummy blank rows to keep table design filled (standard 12 rows overall)
  dummyRows = computed(() => {
    const itemCount = this.items().length;
    const minRows = 10;
    if (itemCount < minRows) {
      return Array(minRows - itemCount).fill(0);
    }
    return [];
  });

  constructor() {
    // Check if there's a draft to load
    const draft = this.dbService.currentDraft();
    if (draft) {
      this.billTo.set(draft.billTo);
      this.dateStr.set(draft.date);
      this.quotationNumber.set(draft.quotationNumber);
      this.discountPercentage.set(draft.discountPercentage);
      this.items.set(draft.items.map(item => ({ ...item })));
      this.dbService.currentDraft.set(null); // Clear draft
    } else {
      // Generate default Quotation Number
      this.generateQuotationNumber();

      // Load default seeded invoice items
      this.seedDefaultInvoiceItems();
    }
  }

  private generateQuotationNumber() {
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    this.quotationNumber.set(`MS-${year}-${rand}`);
  }

  private seedDefaultInvoiceItems() {
    this.items.set([
      { n: 1, quantity: 1, description: 'NVR 32ch', um: '', rate: 280.00, amount: 280.00 },
      { n: 2, quantity: 20, description: 'IP Camera 2mp', um: '', rate: 25.00, amount: 500.00 },
      { n: 3, quantity: 1, description: 'Hard Disk 2TB', um: '', rate: 65.00, amount: 65.00 },
      { n: 4, quantity: 1, description: 'Cable Cat6 305m', um: '', rate: 105.00, amount: 105.00 },
      { n: 5, quantity: 1, description: 'installaion charges', um: '', rate: 250.00, amount: 250.00 }
    ]);
  }

  // Formatting date to matching PDF layout style (e.g. 22-Apr-2026)
  getFormattedDate(): string {
    const rawDate = this.dateStr();
    if (!rawDate) return '';
    const dateObj = new Date(rawDate);

    const day = dateObj.getDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[dateObj.getMonth()];
    const year = dateObj.getFullYear();

    return `${day}-${month}-${year}`;
  }

  updateItemCalculations(item: InvoiceItem) {
    const qty = item.quantity || 0;
    const rate = item.rate || 0;
    item.amount = qty * rate;
    // Trigger signal update
    this.items.set([...this.items()]);
  }

  addBlankItem() {
    const currentItems = this.items();
    const nextN = currentItems.length + 1;
    const newItem: InvoiceItem = {
      n: nextN,
      quantity: 1,
      description: '',
      um: '',
      rate: 0,
      amount: 0
    };
    this.items.set([...currentItems, newItem]);
  }

  addCatalogItem(productId: string) {
    if (!productId) return;
    const product = this.dbService.products().find(p => p.id === productId);
    if (!product) return;

    const currentItems = this.items();
    const nextN = currentItems.length + 1;
    const newItem: InvoiceItem = {
      n: nextN,
      quantity: 1,
      description: product.description,
      um: product.um,
      rate: product.rate,
      amount: product.rate
    };
    this.items.set([...currentItems, newItem]);
  }

  removeItem(n: number) {
    const filtered = this.items().filter(item => item.n !== n);
    // Re-index remaining items
    const reindexed = filtered.map((item, index) => ({
      ...item,
      n: index + 1
    }));
    this.items.set(reindexed);
  }

  resetForm() {
    if (confirm('Are you sure you want to clear the form?')) {
      this.billTo.set('');
      this.dateStr.set(new Date().toISOString().substring(0, 10));
      this.generateQuotationNumber();
      this.discountPercentage.set(0);
      this.items.set([]);
      this.showValidationErrors.set(false);
    }
  }

  async saveInvoice() {
    if (!this.billTo().trim()) {
      this.showValidationErrors.set(true);
      alert('Client Name (Bill To) is mandatory.');
      return;
    }

    if (this.items().length === 0) {
      alert('Invoice must contain at least one item.');
      return;
    }

    const invoiceData: Omit<Invoice, 'id'> = {
      billTo: this.billTo().trim(),
      date: this.dateStr(),
      quotationNumber: this.quotationNumber().trim(),
      items: this.items(),
      subtotal: this.subtotal(),
      discountPercentage: this.discountPercentage(),
      discountAmount: this.discountAmount(),
      total: this.total(),
      createdAt: new Date().toISOString()
    };

    try {
      await this.dbService.saveInvoice(invoiceData);
      alert('Invoice saved successfully to database!');
      this.showValidationErrors.set(false);
    } catch (e) {
      console.error('Error saving invoice:', e);
      alert('Failed to save invoice.');
    }
  }

  async downloadPdf() {
    this.showDelIcon.set(false);
    if (!this.billTo().trim()) {
      this.showValidationErrors.set(true);
      alert('Client Name (Bill To) is mandatory before downloading PDF.');
      return;
    }

    const filename = this.billTo().trim() + '_Quotation_' + this.quotationNumber();
    const element = this.invoiceSheet.nativeElement;

    try {
      element.classList.add('html2pdf-active');
      await this.pdfService.downloadPdf(element, filename);
    } catch (e) {
      console.error('PDF generation failed:', e);
      alert('Could not download PDF. Try printing instead.');
    } finally {
      element.classList.remove('html2pdf-active');
      this.showDelIcon.set(true);
    }
  }

  printInvoice() {
    this.showDelIcon.set(false);
    if (!this.billTo().trim()) {
      this.showValidationErrors.set(true);
      alert('Client Name (Bill To) is mandatory before printing.');
      return;
    }
    this.pdfService.print();
    this.showDelIcon.set(true);
  }
}
