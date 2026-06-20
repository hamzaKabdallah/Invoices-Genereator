import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DbService, Product } from '../../services/db.service';

@Component({
  selector: 'app-product-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="manager-container">
      <!-- Add / Edit Product Card -->
      <div class="card form-card">
        <h3>{{ editingId() ? 'Edit Product' : 'Add New Product' }}</h3>
        <form (submit)="saveProduct()">
          <div class="form-group">
            <label for="desc">Description</label>
            <input 
              type="text" 
              id="desc" 
              [(ngModel)]="formProduct.description" 
              name="description" 
              placeholder="e.g., NVR 32ch, IP Camera 5mp" 
              required
            />
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="rate">Rate (JOD)</label>
              <input 
                type="number" 
                id="rate" 
                [(ngModel)]="formProduct.rate" 
                name="rate" 
                placeholder="0.00" 
                step="0.01" 
                min="0" 
                required
              />
            </div>

            <div class="form-group">
              <label for="um">U/M (Unit of Measure)</label>
              <input 
                type="text" 
                id="um" 
                [(ngModel)]="formProduct.um" 
                name="um" 
                placeholder="e.g., Pcs, Coil, Job" 
                list="um-suggestions"
                required
              />
              <datalist id="um-suggestions">
                <option value="Pcs"></option>
                <option value="Coil"></option>
                <option value="Job"></option>
                <option value="Set"></option>
                <option value="m"></option>
                <option value="Hour"></option>
              </datalist>
            </div>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary">
              {{ editingId() ? 'Update Product' : 'Add Product' }}
            </button>
            @if (editingId()) {
              <button type="button" class="btn btn-secondary" (click)="cancelEdit()">
                Cancel
              </button>
            }
          </div>
        </form>
      </div>

      <!-- Products List Card -->
      <div class="card list-card">
        <div class="list-header">
          <h3>Products Catalog ({{ dbService.products().length }})</h3>
          @if (dbService.isFirebaseConnected()) {
            <span class="sync-badge">Synced to Firestore</span>
          } @else {
            <span class="sync-badge local">Local Mode</span>
          }
        </div>

        <div class="table-container">
          @if (dbService.products().length === 0) {
            <div class="empty-state">
              No products in catalog. Add one above!
            </div>
          } @else {
            <table class="product-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>U/M</th>
                  <th>Rate</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (prod of dbService.products(); track prod.id) {
                  <tr>
                    <td class="description-cell">{{ prod.description }}</td>
                    <td class="um-cell">{{ prod.um }}</td>
                    <td class="rate-cell">JOD {{ prod.rate.toFixed(2) }}</td>
                    <td class="actions-cell">
                      <button class="btn-icon btn-edit" (click)="startEdit(prod)" title="Edit">
                        ✏️
                      </button>
                      <button class="btn-icon btn-delete" (click)="deleteProduct(prod.id)" title="Delete">
                        🗑️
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
    .manager-container {
      display: grid;
      grid-template-columns: 320px 1fr;
      gap: 24px;
      align-items: start;
    }
    .manager-container > * {
      min-width: 0;
    }
    @media (max-width: 800px) {
      .manager-container {
        grid-template-columns: 1fr;
      }
    }
    .card {
      background: rgba(255, 255, 255, 0.08);
      backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3);
      padding: 24px;
    }
    .form-card h3, .list-card h3 {
      margin-top: 0;
      margin-bottom: 20px;
      color: #fff;
      font-size: 18px;
      font-weight: 600;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 16px;
    }
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    label {
      color: #94a3b8;
      font-size: 13px;
      font-weight: 500;
    }
    input {
      background: rgba(0, 0, 0, 0.2);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #fff;
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 14px;
      transition: all 0.2s ease;
    }
    input:focus {
      outline: none;
      border-color: #3b82f6;
      box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
    }
    .form-actions {
      display: flex;
      gap: 8px;
      margin-top: 20px;
    }
    .btn {
      padding: 8px 16px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.2s ease;
    }
    .btn-primary {
      background: #3b82f6;
      color: #fff;
      flex: 1;
    }
    .btn-primary:hover {
      background: #2563eb;
    }
    .btn-secondary {
      background: rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
    }
    .btn-secondary:hover {
      background: rgba(255, 255, 255, 0.15);
      color: #fff;
    }
    .list-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      flex-wrap: wrap;
      gap: 8px;
    }
    .list-header h3 {
      margin-bottom: 0;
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
    .product-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    .product-table th {
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      padding: 12px;
      color: #94a3b8;
      font-size: 13px;
      font-weight: 600;
      text-transform: uppercase;
    }
    .product-table td {
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      padding: 12px;
      color: #cbd5e1;
      font-size: 14px;
    }
    .product-table tr:hover td {
      background: rgba(255, 255, 255, 0.02);
      color: #fff;
    }
    .description-cell {
      font-weight: 500;
    }
    .rate-cell {
      font-family: monospace;
      font-weight: 600;
      color: #34d399;
    }
    .actions-cell {
      display: flex;
      gap: 8px;
    }
    .btn-icon {
      background: transparent;
      border: none;
      cursor: pointer;
      font-size: 16px;
      padding: 4px;
      border-radius: 4px;
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .btn-icon:hover {
      background: rgba(255, 255, 255, 0.1);
    }
    .empty-state {
      text-align: center;
      padding: 40px;
      color: #94a3b8;
      font-size: 15px;
    }
    @media (max-width: 600px) {
      .form-actions {
        flex-direction: column !important;
      }
      .form-actions .btn {
        width: 100% !important;
      }
      .product-table th, .product-table td {
        padding: 8px 6px !important;
        font-size: 13px !important;
      }
    }
    @media (max-width: 500px) {
      .form-row {
        grid-template-columns: 1fr !important;
        gap: 16px !important;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductCatalogManagerComponent {
  dbService = inject(DbService);

  editingId = signal<string | null>(null);

  formProduct = {
    description: '',
    rate: null as number | null,
    um: 'Pcs'
  };

  async saveProduct() {
    if (this.formProduct.rate === null) return;
    
    const prodData: Omit<Product, 'id'> = {
      description: this.formProduct.description.trim(),
      rate: this.formProduct.rate,
      um: this.formProduct.um.trim()
    };

    try {
      const editId = this.editingId();
      if (editId) {
        await this.dbService.updateProduct(editId, prodData);
      } else {
        await this.dbService.addProduct(prodData);
      }
      this.resetForm();
    } catch (e) {
      console.error('Error saving product:', e);
    }
  }

  startEdit(prod: Product) {
    if (!prod.id) return;
    this.editingId.set(prod.id);
    this.formProduct = {
      description: prod.description,
      rate: prod.rate,
      um: prod.um
    };
  }

  cancelEdit() {
    this.resetForm();
  }

  async deleteProduct(id?: string) {
    if (!id) return;
    if (confirm('Are you sure you want to delete this product from the catalog?')) {
      try {
        await this.dbService.deleteProduct(id);
        if (this.editingId() === id) {
          this.resetForm();
        }
      } catch (e) {
        console.error('Error deleting product:', e);
      }
    }
  }

  private resetForm() {
    this.editingId.set(null);
    this.formProduct = {
      description: '',
      rate: null,
      um: 'Pcs'
    };
  }
}
