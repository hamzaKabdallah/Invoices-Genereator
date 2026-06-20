import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DbService, FirebaseConfig } from '../../services/db.service';

@Component({
  selector: 'app-db-config',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="config-container">
      <div class="card">
        <div class="card-header">
          <h2>Database Configuration</h2>
          <div class="status-badge" [class.connected]="dbService.isFirebaseConnected()">
            <span class="status-dot"></span>
            {{ dbService.isFirebaseConnected() ? 'Firebase Firestore Connected' : 'Local Storage Mode' }}
          </div>
        </div>
        
        <div class="card-body">
          <p class="description">
            By default, this application stores all products and invoice history locally in your browser (Local Storage). 
            To sync and store data securely in the cloud, enter your Firebase project credentials below.
          </p>

          @if (dbService.connectionError()) {
            <div class="alert alert-danger">
              <strong>Connection Error:</strong> {{ dbService.connectionError() }}
            </div>
          }

          <form (submit)="saveConfig()">
            <div class="form-grid">
              <div class="form-group">
                <label for="apiKey">API Key</label>
                <input 
                  type="text" 
                  id="apiKey" 
                  [(ngModel)]="config.apiKey" 
                  name="apiKey" 
                  placeholder="AIzaSy..."
                  required
                />
              </div>

              <div class="form-group">
                <label for="projectId">Project ID</label>
                <input 
                  type="text" 
                  id="projectId" 
                  [(ngModel)]="config.projectId" 
                  name="projectId" 
                  placeholder="my-billing-app"
                  required
                />
              </div>

              <div class="form-group">
                <label for="authDomain">Auth Domain</label>
                <input 
                  type="text" 
                  id="authDomain" 
                  [(ngModel)]="config.authDomain" 
                  name="authDomain" 
                  placeholder="my-billing-app.firebaseapp.com"
                />
              </div>

              <div class="form-group">
                <label for="storageBucket">Storage Bucket</label>
                <input 
                  type="text" 
                  id="storageBucket" 
                  [(ngModel)]="config.storageBucket" 
                  name="storageBucket" 
                  placeholder="my-billing-app.appspot.com"
                />
              </div>

              <div class="form-group">
                <label for="messagingSenderId">Messaging Sender ID</label>
                <input 
                  type="text" 
                  id="messagingSenderId" 
                  [(ngModel)]="config.messagingSenderId" 
                  name="messagingSenderId" 
                  placeholder="1234567890"
                />
              </div>

              <div class="form-group">
                <label for="appId">App ID</label>
                <input 
                  type="text" 
                  id="appId" 
                  [(ngModel)]="config.appId" 
                  name="appId" 
                  placeholder="1:12345:web:abcd123"
                />
              </div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary">Connect & Save Credentials</button>
              @if (dbService.firebaseConfig()) {
                <button type="button" class="btn btn-secondary" (click)="resetToLocal()">
                  Disconnect & Use Local Storage
                </button>
              }
            </div>
          </form>
        </div>
      </div>
      
      <div class="info-card">
        <h3>How to setup Firebase?</h3>
        <ol>
          <li>Go to the <a href="https://console.firebase.google.com/" target="_blank" rel="noopener">Firebase Console</a>.</li>
          <li>Create a new project (or use an existing one).</li>
          <li>Enable **Cloud Firestore** in test mode or with rules allowing read/write on 'products' and 'invoices'.</li>
          <li>Add a web app to your Firebase project to get the Configuration object.</li>
          <li>Copy the values and paste them into the fields above.</li>
        </ol>
      </div>
    </div>
  `,
  styles: [`
    .config-container {
      max-width: 800px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 24px;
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
    .card-header h2 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
      color: #fff;
    }
    .status-badge {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #f87171;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 500;
    }
    .status-badge.connected {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #34d399;
    }
    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background-color: currentColor;
    }
    .description {
      color: #cbd5e1;
      margin-bottom: 24px;
      line-height: 1.5;
    }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 24px;
    }
    @media (max-width: 600px) {
      .form-grid {
        grid-template-columns: 1fr;
      }
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .form-group label {
      color: #94a3b8;
      font-size: 14px;
      font-weight: 500;
    }
    .form-group input {
      background: rgba(0, 0, 0, 0.2);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #fff;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 15px;
      transition: all 0.2s ease;
    }
    .form-group input:focus {
      outline: none;
      border-color: #3b82f6;
      box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
    }
    .form-actions {
      display: flex;
      gap: 12px;
      margin-top: 24px;
      flex-wrap: wrap;
    }
    .btn {
      padding: 10px 20px;
      border-radius: 8px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.2s ease;
    }
    .btn-primary {
      background: #3b82f6;
      color: #fff;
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
    .alert {
      padding: 12px 16px;
      border-radius: 8px;
      margin-bottom: 20px;
      font-size: 14px;
    }
    .alert-danger {
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: #f87171;
    }
    .info-card {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-radius: 12px;
      padding: 20px;
    }
    .info-card h3 {
      margin-top: 0;
      margin-bottom: 12px;
      color: #fff;
    }
    .info-card ol {
      margin: 0;
      padding-left: 20px;
      color: #cbd5e1;
      line-height: 1.6;
    }
    .info-card a {
      color: #60a5fa;
      text-decoration: none;
    }
    .info-card a:hover {
      text-decoration: underline;
    }
    @media (max-width: 600px) {
      .form-actions {
        flex-direction: column !important;
        gap: 10px !important;
      }
      .form-actions .btn {
        width: 100% !important;
        justify-content: center;
        display: flex;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DbConfigComponent {
  dbService = inject(DbService);

  config: FirebaseConfig = {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  };

  constructor() {
    const currentConfig = this.dbService.firebaseConfig();
    if (currentConfig) {
      this.config = { ...currentConfig };
    }
  }

  saveConfig() {
    this.dbService.saveConfig({ ...this.config });
  }

  resetToLocal() {
    this.dbService.saveConfig(null);
    this.config = {
      apiKey: '',
      authDomain: '',
      projectId: '',
      storageBucket: '',
      messagingSenderId: '',
      appId: ''
    };
  }
}
