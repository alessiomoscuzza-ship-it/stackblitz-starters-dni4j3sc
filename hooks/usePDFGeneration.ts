import { useState, useCallback } from 'react';
import { useDeviceLayout } from './useDeviceLayout';
import {
  generateAndSavePDF,
  downloadPDF,
  checkPDFExists,
  captureAnalysisHTML,
} from '../services/pdfGenerationService';

interface UsePDFGenerationOptions {
  type: 'analysis' | 'quote';
  customerId: string;
  quoteId?: string;
}

export function usePDFGeneration() {
  const { isMobile } = useDeviceLayout();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Gestisce la stampa/download del PDF
   * - Desktop: genera HTML, salva in storage, apre finestra stampa browser
   * - Mobile: scarica PDF pre-generato se esiste
   */
  const handlePrint = useCallback(
    async (options: UsePDFGenerationOptions, printableRef?: HTMLElement) => {
      setError(null);
      setIsGenerating(true);

      try {
        if (isMobile) {
          // Mobile: scarica PDF pre-generato
          const pdfCheck = await checkPDFExists(options.quoteId!, options.type);

          if (!pdfCheck.exists || !pdfCheck.url) {
            setError(
              'PDF non disponibile. Genera prima l\'analisi da desktop.'
            );
            setIsGenerating(false);
            return false;
          }

          // Scarica il PDF
          const fileName = `${options.type}-${options.customerId}.html`;
          await downloadPDF(pdfCheck.url, fileName);
          setIsGenerating(false);
          return true;
        } else {
          // Desktop: genera PDF e salva
          if (!printableRef) {
            throw new Error('Elemento da stampare non trovato');
          }

          // Cattura HTML
          const htmlContent = captureAnalysisHTML(printableRef);

          // Salva in Supabase Storage
          await generateAndSavePDF({
            type: options.type,
            customerId: options.customerId,
            quoteId: options.quoteId,
            htmlContent,
          });

          // Apri finestra stampa browser
          window.print();
          setIsGenerating(false);
          return true;
        }
      } catch (err) {
        console.error('Errore generazione PDF:', err);
        setError(
          err instanceof Error ? err.message : 'Errore durante la generazione del PDF'
        );
        setIsGenerating(false);
        return false;
      }
    },
    [isMobile]
  );

  /**
   * Controlla se esiste un PDF pre-generato
   */
  const checkPDF = useCallback(
    async (quoteId: string, type: 'analysis' | 'quote') => {
      return await checkPDFExists(quoteId, type);
    },
    []
  );

  return {
    handlePrint,
    checkPDF,
    isGenerating,
    error,
    isMobile,
  };
}
