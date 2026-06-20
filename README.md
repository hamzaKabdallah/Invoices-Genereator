# InvoiceForge

Welcome to **InvoiceForge** — a fun and friendly Angular app for creating and managing invoices, tracking products, and saving your work with easy-to-use components.

## What is InvoiceForge?

InvoiceForge is an invoice helper app built in Angular. It includes:

- invoice creation tools
- a product manager for keeping items organized
- invoice history tracking
- PDF generation support via a service

The goal is to make billing feel less like paperwork and more like a simple workflow.

## Why this README?

If you'd like to use or explore this project, here's what to do:

1. clone the repository
2. install dependencies
3. run it locally
4. check the components and services in `src/app`
5. change the logo "src/assets/images/logo.jpeg"

## Run locally

From the project root, install packages and start the development server:

```bash
npm install
ng serve
```

Then open:

```bash
http://localhost:4200/
```

The app refreshes automatically when you change source files.

## Firebase configuration

InvoiceForge supports syncing data to Firebase Firestore. If you want cloud storage instead of browser Local Storage, follow these steps:

1. Go to the Firebase Console: https://console.firebase.google.com/
2. Create a new project or open an existing one.
3. Add a web app to the Firebase project.
4. Enable **Cloud Firestore** and allow read/write access for collections `products` and `invoices` (for development/test mode).
5. Copy the Firebase web config values and paste them into the app's Database Configuration form.

Required fields:

- `apiKey`
- `authDomain`
- `projectId`
- `storageBucket`
- `messagingSenderId`
- `appId`

Once saved, the app will connect to Firestore and sync invoices and products automatically.

## Project structure

Key folders:

- `src/app/components` — invoice creator, invoice history, product manager
- `src/app/services` — database service, PDF service
- `src/types` — custom type definitions
- `public/assets/images` — app images used in the UI

## Build for production

To build the project for production use:

```bash
ng build
```

The compiled files will go to the `dist/` folder.

## Tests

Run unit tests with:

```bash
ng test
```

Run end-to-end tests with:

```bash
ng e2e
```

## Notes

This project was created with Angular CLI version 21.0.4. It is a good starter app for learning Angular component structure, service logic, and basic invoicing workflow.
