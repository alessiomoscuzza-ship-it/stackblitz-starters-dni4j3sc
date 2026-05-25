import { supabase } from './authService';

export interface PDFGenerationOptions {
  type: 'analysis' | 'quote' | 'site_survey';
  customerId: string;
  quoteId?: string;
  htmlContent: string;
}

/**
 * Genera un PDF server-side e lo salva in Supabase Storage
 */
export async function generateAndSavePDF(options: PDFGenerationOptions): Promise<string> {
  try {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      throw new Error('User not authenticated');
    }

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const response = await fetch(`${supabaseUrl}/functions/v1/generate-pdf`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: options.type,
        customerId: options.customerId,
        quoteId: options.quoteId,
        html: options.htmlContent,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate PDF');
    }

    const result = await response.json();
    return result.url;
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
}

/**
 * Scarica un PDF pre-generato
 */
export async function downloadPDF(url: string, fileName: string): Promise<void> {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Failed to download PDF');
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  } catch (error) {
    console.error('Error downloading PDF:', error);
    throw error;
  }
}

/**
 * Controlla se esiste un PDF pre-generato per un preventivo
 */
export async function checkPDFExists(
  quoteId: string,
  type: 'analysis' | 'quote'
): Promise<{ exists: boolean; url?: string; generatedAt?: string }> {
  try {
    const { data, error } = await supabase
      .from('quotes')
      .select(
        type === 'analysis'
          ? 'analysis_pdf_url, analysis_pdf_generated_at'
          : 'quote_pdf_url, quote_pdf_generated_at'
      )
      .eq('id', quoteId)
      .single();

    if (error) throw error;

    const urlField = type === 'analysis' ? 'analysis_pdf_url' : 'quote_pdf_url';
    const dateField = type === 'analysis' ? 'analysis_pdf_generated_at' : 'quote_pdf_generated_at';

    return {
      exists: !!data[urlField],
      url: data[urlField] || undefined,
      generatedAt: data[dateField] || undefined,
    };
  } catch (error) {
    console.error('Error checking PDF existence:', error);
    return { exists: false };
  }
}

/**
 * Controlla se esiste un PDF del sopralluogo
 */
export async function checkSiteSurveyPDFExists(
  customerId: string
): Promise<{ exists: boolean; url?: string; generatedAt?: string }> {
  try {
    const { data, error } = await supabase
      .from('site_surveys')
      .select('pdf_url, pdf_generated_at')
      .eq('customer_id', customerId)
      .single();

    if (error) throw error;

    return {
      exists: !!data.pdf_url,
      url: data.pdf_url || undefined,
      generatedAt: data.pdf_generated_at || undefined,
    };
  } catch (error) {
    console.error('Error checking site survey PDF existence:', error);
    return { exists: false };
  }
}

/**
 * Genera l'HTML per il PDF dell'analisi da un elemento DOM
 */
export function captureAnalysisHTML(printableRef: HTMLElement): string {
  if (!printableRef) {
    throw new Error('Printable element not found');
  }

  // Clona l'elemento per non modificare l'originale
  const clone = printableRef.cloneNode(true) as HTMLElement;

  // Raccogli tutti gli stili inline e dei fogli CSS
  const styles = Array.from(document.styleSheets)
    .map(sheet => {
      try {
        return Array.from(sheet.cssRules)
          .map(rule => rule.cssText)
          .join('\n');
      } catch (e) {
        // Ignora fogli di stile esterni (CORS)
        return '';
      }
    })
    .join('\n');

  // Crea documento HTML completo
  return `
    <!DOCTYPE html>
    <html lang="it">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Analisi Tecnico-Economica</title>
      <style>
        ${styles}

        /* Stili aggiuntivi per la stampa */
        @media print {
          body { margin: 0; padding: 20px; }
          .no-print { display: none !important; }
        }
      </style>
    </head>
    <body>
      ${clone.innerHTML}
    </body>
    </html>
  `;
}
