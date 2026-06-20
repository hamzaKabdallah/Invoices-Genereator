import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InvoiceCreatorComponent } from './components/invoice-creator/invoice-creator';
import { ProductCatalogManagerComponent } from './components/product-manager/product-manager';
import { InvoiceHistoryComponent } from './components/invoice-history/invoice-history';
import { DbConfigComponent } from './components/db-config/db-config';
import { DbService, Invoice } from './services/db.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule, 
    InvoiceCreatorComponent, 
    ProductCatalogManagerComponent, 
    InvoiceHistoryComponent, 
    DbConfigComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  dbService = inject(DbService);
  activeTab = signal<string>('creator');

  setTab(tab: string) {
    this.activeTab.set(tab);
  }

  onLoadInvoice(invoice: Invoice) {
    // Save invoice to the service shared state draft
    this.dbService.currentDraft.set(invoice);
    // Switch to invoice creator tab
    this.activeTab.set('creator');
  }
}
