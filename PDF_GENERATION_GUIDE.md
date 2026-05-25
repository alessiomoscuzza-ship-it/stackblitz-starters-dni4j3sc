# Sistema di Generazione PDF - Guida Completa

## ✅ Implementazione Completata

Il sistema di generazione e gestione PDF è stato completamente implementato per risolvere i problemi di stampa su mobile.

## Come Funziona

### Desktop (Generazione Automatica)

Quando un utente apre l'analisi tecnico-economica o il preventivo da **desktop**:

1. Il componente `PrintableReport` o `ProfessionalQuotePDF` viene renderizzato
2. Dopo 1 secondo (per completare il rendering), viene automaticamente generato il PDF
3. L'HTML viene catturato e inviato all'Edge Function `generate-pdf`
4. L'Edge Function salva il PDF in Supabase Storage bucket `pdfs`
5. Il database viene aggiornato con:
   - `analysis_pdf_url` o `quote_pdf_url`
   - `analysis_pdf_generated_at` o `quote_pdf_generated_at`
6. L'utente può stampare normalmente tramite il browser

### Mobile (Download PDF Pre-generato)

Quando un utente clicca "Stampa" da **mobile**:

1. Il sistema controlla se esiste un PDF pre-generato nel database
2. Se esiste:
   - Scarica il PDF da Supabase Storage
   - Lo apre automaticamente nel browser/app
3. Se NON esiste:
   - Mostra messaggio: "PDF non disponibile. Genera prima l'analisi da desktop."

## Struttura File

```
/services/pdfGenerationService.ts    # Servizio client per PDF
/hooks/usePDFGeneration.ts           # Hook React per gestione PDF
/supabase/functions/generate-pdf/    # Edge Function per generazione
/supabase/migrations/20251022_*.sql  # Migration database
```

## Database

### Tabella `quotes` - Nuovi Campi

```sql
analysis_pdf_url           TEXT        # URL del PDF analisi
analysis_pdf_generated_at  TIMESTAMPTZ # Timestamp generazione analisi
quote_pdf_url              TEXT        # URL del PDF preventivo
quote_pdf_generated_at     TIMESTAMPTZ # Timestamp generazione preventivo
```

### Tabella `site_surveys` - Nuovi Campi

```sql
pdf_url           TEXT        # URL del PDF sopralluogo
pdf_generated_at  TIMESTAMPTZ # Timestamp generazione
```

## Supabase Storage

### Bucket: `pdfs`

- **Tipo**: Privato (non pubblico)
- **Struttura**: `{user_id}/{type}-{customerId}-{timestamp}.html`
- **RLS Policies**: 4 policies attive per CRUD (vedi `setup-pdf-storage.md`)

## Edge Function

### `generate-pdf`

**URL**: `{SUPABASE_URL}/functions/v1/generate-pdf`

**Input**:
```json
{
  "type": "analysis" | "quote" | "site_survey",
  "customerId": "uuid",
  "quoteId": "uuid",
  "html": "<html>...</html>"
}
```

**Output**:
```json
{
  "success": true,
  "url": "https://...",
  "fileName": "path/to/file.html"
}
```

## Componenti Modificati

### 1. `App.tsx`
- Importato hook `usePDFGeneration`
- Modificati handler `onPrintAnalysis` e `onPrintQuote`
- Aggiunti stati `reportQuoteId` e `reportCustomerId`
- Su mobile: controlla e scarica PDF pre-generato
- Su desktop: mostra componente per stampa

### 2. `PrintableReport.tsx`
- Genera automaticamente PDF quando caricato da desktop
- Salva in Storage tramite `generateAndSavePDF`
- Riceve props `quoteId` e `customerId`

### 3. `ProfessionalQuotePDF.tsx`
- Stessa logica di `PrintableReport`
- Genera PDF preventivo automaticamente

### 4. Nuovo Hook: `usePDFGeneration`
```typescript
const { handlePrint, checkPDF, isGenerating, error, isMobile } = usePDFGeneration();

// Controlla se esiste PDF
const pdfCheck = await checkPDF(quoteId, 'analysis');

// Scarica o genera PDF
await handlePrint({
  type: 'analysis',
  customerId: 'uuid',
  quoteId: 'uuid',
}, printableRef);
```

## Setup Manuale Richiesto

**IMPORTANTE**: Prima di usare il sistema, completa questi step nel Supabase Dashboard:

### 1. Crea Bucket Storage

```
Storage → New bucket
- Nome: pdfs
- Public: NO (privato)
```

### 2. Applica RLS Policies

Vai su `Storage → Policies → pdfs` e applica le 4 policies in `setup-pdf-storage.md`:

- Users can upload own PDFs
- Users can read own PDFs
- Users can update own PDFs
- Users can delete own PDFs

## Testing

### Test Desktop

1. Accedi all'app da desktop
2. Apri un'analisi esistente → bottone "Stampa analisi"
3. Verifica che si apra la finestra di stampa browser
4. Controlla console: "PDF analisi generato e salvato"
5. Controlla database: campo `analysis_pdf_url` popolato

### Test Mobile

1. Accedi all'app da mobile
2. Clicca "📊 Stampa analisi" su un cliente con analisi già generata da desktop
3. Verifica che il PDF venga scaricato/aperto
4. Prova su cliente senza PDF: verifica messaggio errore

## Limitazioni Attuali

1. **Formato HTML**: Per ora salviamo HTML invece di vero PDF
   - In produzione: sostituire con libreria PDF (es. Puppeteer, jsPDF)

2. **Storage Pubblico**: Gli URL sono signed, non veramente pubblici
   - Sicuro grazie alle RLS policies

3. **Sopralluogo**: Non ancora implementato (solo analisi e preventivo)

## Miglioramenti Futuri

1. Conversione HTML → PDF reale tramite Puppeteer in Edge Function
2. Preview PDF in-app invece di download
3. Cache e invalidazione automatica quando si modifica preventivo
4. Compressione PDF per ridurre dimensioni
5. Watermark e firma digitale PDF

## Troubleshooting

### "PDF non disponibile"
→ Il PDF non è stato ancora generato da desktop. Apri l'analisi/preventivo da desktop prima.

### "Failed to upload PDF"
→ Verifica che il bucket `pdfs` esista e le policies siano attive.

### PDF non si scarica
→ Controlla la console browser per errori di fetch/CORS.

### PDF vuoto o corrotto
→ Il rendering potrebbe non essere completo. Aumenta il timeout in `useEffect` dei componenti.

## File di Riferimento

- `setup-pdf-storage.md` - Setup manuale Storage e Policies
- `PDF_GENERATION_GUIDE.md` - Questa guida
- Edge Function: `supabase/functions/generate-pdf/index.ts`
- Service: `services/pdfGenerationService.ts`
- Hook: `hooks/usePDFGeneration.ts`
