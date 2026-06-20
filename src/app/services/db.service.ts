import { Injectable, signal, effect } from '@angular/core';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  Firestore,
  query,
  orderBy
} from 'firebase/firestore';

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export interface Product {
  id?: string;
  description: string;
  rate: number;
  um: string;
}

export interface InvoiceItem {
  n: number;
  quantity: number;
  description: string;
  um: string;
  rate: number;
  amount: number;
}

export interface Invoice {
  id?: string;
  billTo: string;
  date: string;
  quotationNumber: string;
  items: InvoiceItem[];
  subtotal: number;
  discountPercentage: number;
  discountAmount: number;
  total: number;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class DbService {
  // Signals
  firebaseConfig = signal<FirebaseConfig | null>(null);
  isFirebaseConnected = signal<boolean>(false);
  products = signal<Product[]>([]);
  invoices = signal<Invoice[]>([]);
  connectionError = signal<string | null>(null);
  currentDraft = signal<Invoice | null>(null);

  private app: FirebaseApp | null = null;
  private db: Firestore | null = null;
  private unsubProducts: (() => void) | null = null;
  private unsubInvoices: (() => void) | null = null;

  constructor() {
    // Load config from LocalStorage on init
    this.loadConfig();
    
    // Automatically initialize/re-initialize DB when config changes
    effect(() => {
      const config = this.firebaseConfig();
      this.initDatabase(config);
    });
  }

  private loadConfig() {
    try {
      const saved = localStorage.getItem('firebase_config');
      if (saved) {
        this.firebaseConfig.set(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Error loading Firebase config from LocalStorage', e);
    }
  }

  saveConfig(config: FirebaseConfig | null) {
    try {
      if (config) {
        localStorage.setItem('firebase_config', JSON.stringify(config));
      } else {
        localStorage.removeItem('firebase_config');
      }
      this.firebaseConfig.set(config);
    } catch (e) {
      console.error('Error saving Firebase config', e);
    }
  }

  private initDatabase(config: FirebaseConfig | null) {
    // Unsubscribe from previous listeners
    if (this.unsubProducts) {
      this.unsubProducts();
      this.unsubProducts = null;
    }
    if (this.unsubInvoices) {
      this.unsubInvoices();
      this.unsubInvoices = null;
    }

    if (!config || !config.apiKey || !config.projectId) {
      // Run in Local Mode
      this.app = null;
      this.db = null;
      this.isFirebaseConnected.set(false);
      this.connectionError.set(null);
      this.loadLocalData();
      return;
    }

    try {
      // Check if already initialized
      const apps = getApps();
      if (apps.length > 0) {
        this.app = apps[0];
      } else {
        this.app = initializeApp(config);
      }
      this.db = getFirestore(this.app);
      this.isFirebaseConnected.set(true);
      this.connectionError.set(null);

      // Setup real-time listeners for Firestore
      this.setupFirestoreListeners();
    } catch (error: any) {
      console.error('Firebase initialization failed, falling back to Local Mode', error);
      this.connectionError.set(error.message || 'Firebase Connection Error');
      this.isFirebaseConnected.set(false);
      this.loadLocalData();
    }
  }

  private setupFirestoreListeners() {
    if (!this.db) return;

    // Listen for Products
    const productsRef = collection(this.db, 'products');
    this.unsubProducts = onSnapshot(productsRef, (snapshot) => {
      const items: Product[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Product);
      });
      // Sort products alphabetically
      items.sort((a, b) => a.description.localeCompare(b.description));
      this.products.set(items);
    }, (error) => {
      console.error('Firestore products listener error:', error);
      this.connectionError.set('Error loading products from Firebase');
    });

    // Listen for Invoices (ordered by date or creation time)
    const invoicesRef = collection(this.db, 'invoices');
    this.unsubInvoices = onSnapshot(invoicesRef, (snapshot) => {
      const items: Invoice[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Invoice);
      });
      // Sort invoices by date descending
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      this.invoices.set(items);
    }, (error) => {
      console.error('Firestore invoices listener error:', error);
    });
  }

  // --- Local Mode Storage ---
  private loadLocalData() {
    // Load Products
    const localProducts = localStorage.getItem('local_products');
    if (localProducts) {
      const parsed = JSON.parse(localProducts) as Product[];
      parsed.sort((a, b) => a.description.localeCompare(b.description));
      this.products.set(parsed);
    } else {
      // Seed default products if empty
      const defaultProducts: Product[] = [
        { description: 'NVR 32ch', rate: 280.00, um: 'Pcs' },
        { description: 'IP Camera 2mp', rate: 25.00, um: 'Pcs' },
        { description: 'Hard Disk 2TB', rate: 65.00, um: 'Pcs' },
        { description: 'Cable Cat6 305m', rate: 105.00, um: 'Coil' },
        { description: 'installation charges', rate: 250.00, um: 'Job' }
      ];
      // Generate temp IDs
      const seeded = defaultProducts.map((p, idx) => ({ id: `p_${idx}`, ...p }));
      localStorage.setItem('local_products', JSON.stringify(seeded));
      this.products.set(seeded);
    }

    // Load Invoices
    const localInvoices = localStorage.getItem('local_invoices');
    if (localInvoices) {
      const parsed = JSON.parse(localInvoices) as Invoice[];
      parsed.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      this.invoices.set(parsed);
    } else {
      this.invoices.set([]);
    }
  }

  private saveLocalProducts(items: Product[]) {
    localStorage.setItem('local_products', JSON.stringify(items));
    items.sort((a, b) => a.description.localeCompare(b.description));
    this.products.set([...items]);
  }

  private saveLocalInvoices(items: Invoice[]) {
    localStorage.setItem('local_invoices', JSON.stringify(items));
    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    this.invoices.set([...items]);
  }

  // --- API Methods ---

  async addProduct(product: Omit<Product, 'id'>): Promise<void> {
    if (this.isFirebaseConnected() && this.db) {
      const productsRef = collection(this.db, 'products');
      await addDoc(productsRef, product);
    } else {
      const current = this.products();
      const newProduct: Product = {
        id: 'p_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        ...product
      };
      this.saveLocalProducts([...current, newProduct]);
    }
  }

  async updateProduct(id: string, product: Partial<Product>): Promise<void> {
    if (this.isFirebaseConnected() && this.db) {
      const docRef = doc(this.db, 'products', id);
      await updateDoc(docRef, product as any);
    } else {
      const current = this.products();
      const updated = current.map(item => item.id === id ? { ...item, ...product } : item);
      this.saveLocalProducts(updated);
    }
  }

  async deleteProduct(id: string): Promise<void> {
    if (this.isFirebaseConnected() && this.db) {
      const docRef = doc(this.db, 'products', id);
      await deleteDoc(docRef);
    } else {
      const current = this.products();
      const filtered = current.filter(item => item.id !== id);
      this.saveLocalProducts(filtered);
    }
  }

  async saveInvoice(invoice: Omit<Invoice, 'id'>): Promise<void> {
    if (this.isFirebaseConnected() && this.db) {
      const invoicesRef = collection(this.db, 'invoices');
      await addDoc(invoicesRef, invoice);
    } else {
      const current = this.invoices();
      const newInvoice: Invoice = {
        id: 'inv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        ...invoice
      };
      this.saveLocalInvoices([...current, newInvoice]);
    }
  }

  async deleteInvoice(id: string): Promise<void> {
    if (this.isFirebaseConnected() && this.db) {
      const docRef = doc(this.db, 'invoices', id);
      await deleteDoc(docRef);
    } else {
      const current = this.invoices();
      const filtered = current.filter(item => item.id !== id);
      this.saveLocalInvoices(filtered);
    }
  }
}
