import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class PdfService {
  async downloadPdf(element: HTMLElement, filename: string): Promise<void> {
    try {
      const html2pdfModule = await import('html2pdf.js/dist/html2pdf.bundle.min.js');
      const html2pdf = (html2pdfModule && (html2pdfModule as any).default) 
        ? (html2pdfModule as any).default 
        : html2pdfModule;

      if (!html2pdf) throw new Error('html2pdf library could not be resolved.');

      const cleanFilename = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;

      const opt = {
        margin: [10, 10, 10, 10],
        filename: cleanFilename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 3,
          dpi: 300,
          useCORS: true,
          letterRendering: true,
          logging: false
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: {
          mode: ['css', 'legacy'],
          after: '.invoice-sheet',
          avoid: ['.invoice-sheet', '.invoice-table-container', '.totals-section']
        }
      };

      console.log(`PdfService: Generating Blob for ${cleanFilename}...`);

      // 1. Generate the PDF as a Blob instead of relying on the library's .save()
      const pdfBlob = await html2pdf().set(opt).from(element).output('blob');

      // 2. Create a temporary URL for the Blob
      const url = window.URL.createObjectURL(pdfBlob);

      // 3. Create a temporary anchor tag to force the download
      const a = document.createElement('a');
      a.href = url;
      a.download = cleanFilename; // This forces the browser to use your filename

      // 4. Append to DOM, click, and clean up (required for Firefox/Edge compatibility)
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }, 100);

      console.log(`PdfService: Successfully triggered download for ${cleanFilename}`);

    } catch (error) {
      console.error('Error generating PDF:', error);
      throw error;
    }
  }

  print(): void {
    window.print();
  }
}