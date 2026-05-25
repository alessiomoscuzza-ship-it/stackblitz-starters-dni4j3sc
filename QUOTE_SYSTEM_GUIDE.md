# Sistema Preventivi Professionale - Guida Completa

## Panoramica

Il sistema di preventivazione è stato aggiornato per offrire funzionalità professionali complete per la creazione, modifica e stampa di preventivi fotovoltaici.

## Funzionalità Principali

### 1. Intestazione e Numerazione

#### Numero Preventivo Auto-incrementale
- Formato: `PP-YYYY-#####` (es. PP-2025-00001)
- Generato automaticamente dal database
- Editabile manualmente se necessario
- Univoco per anno

#### Campi Intestazione
- **Stato Preventivo**: Bozza, Inviato, Accettato, Scaduto
- **Validità Offerta**: Giorni di validità (default: 30)
- **Data Emissione**: Data di creazione del preventivo
- **Data Scadenza**: Calcolata automaticamente da data emissione + validità

### 2. Riepilogo Impianto/Sito

Box informativo che può essere mostrato/nascosto nel PDF con:
- Potenza moduli (kWp)
- Potenza inverter (kW)
- Capacità batteria (kWh)
- Tipologia tetto/struttura
- Indirizzo completo sito
- Comune, provincia
- Altitudine (opzionale)
- Coordinate geografiche (opzionali)

**Toggle**: "Mostra/nascondi nel PDF"

### 3. Tabella Righe Avanzata

#### Colonne Disponibili
- **Codice/SKU**: Codice articolo produttore
- **Descrizione**: Nome e dettagli prodotto
- **Quantità**: Numero unità
- **Unità di Misura**: pz, kW, kWh, h, lotto, m
- **Prezzo Unitario**: Costo per unità
- **Sconto % Riga**: Sconto specifico per riga
- **Totale**: Calcolato automaticamente
- **Note Riga**: Testo piccolo grigio sotto descrizione

#### Azioni Riga
- **Duplica Riga**: Copia veloce di una riga esistente
- **Sposta Su/Giù**: Riordina le righe con drag & drop visuale
- **Aggiungi Sottotitolo**: Crea sezione non prezzata per organizzare il preventivo
- **Blocca Riga**: Impedisce modifiche durante riallineamento con analisi

#### Subtotali per Categoria
Ogni categoria mostra automaticamente:
- Somma delle righe
- Sempre visibile a fondo sezione

### 4. Riepilogo Economico Professionale

#### Pannello Calcoli
Tutti i calcoli sono **deterministici** e seguono questa formula:

```
Totale Riga = qty × unitPrice × (1 - scontoRiga/100)
Totale Righe = Σ(Totale Riga)
Dopo Sconto Globale = Totale Righe - Sconto Globale
Imponibile = Dopo Sconto Globale × (1 + Margine/100)
IVA = Imponibile × (IVA%/100)
TOTALE = Imponibile + IVA
```

#### Parametri
- **Sconto Globale**: Applicabile in % o € fisso
- **Margine Commerciale**: Percentuale applicata su (materiali+manodopera - sconto)
- **IVA**: Selezionabile tra 10% (agevolata) o 22% (ordinaria)

#### Output
- **Imponibile**: Base imponibile
- **IVA**: Importo IVA calcolato
- **TOTALE**: Somma finale con IVA

### 5. Clausole/Condizioni Editabili

Sezione "Condizioni Generali" completamente personalizzabile:

#### Clausole Predefinite (ON/OFF)
1. **Validità Offerta**: Giorni validità automatici
2. **Pagamenti**: Es. 30% ordine, 60% SAL, 10% collaudo
3. **Tempi Consegna/Posa**: Tempistiche installazione
4. **Garanzie**: Moduli/inverter/strutture/manodopera
5. **Conformità**: CE, CEI 0-21/0-16, DM 37/08
6. **Esclusioni**: Opere murarie, linea vita, pratiche edilizie
7. **Pratiche Amministrative**: Cosa è incluso
8. **Privacy**: GDPR compliance
9. **Accettazione**: Firma cliente

#### Funzionalità Editor
- **Toggle ON/OFF**: Attiva/disattiva clausole
- **Riordina**: Sposta clausole con frecce
- **Modifica Testo**: Editor WYSIWYG inline
- **Variabili**: Usa `{validity_days}`, `{company_name}`
- **Clausole Custom**: Aggiungi nuove clausole personalizzate
- **Ripristina Default**: Torna alle clausole standard

### 6. Allineamento con Analisi

Quando i costi in "Configurazione" cambiano:

**Banner di Avviso**: "Sono cambiati i dati di configurazione"

#### Azioni Disponibili
- **[Allinea]**: Aggiorna righe preventivo con nuovi dati
- **[Ignora]**: Mantieni valori attuali preventivo

#### Righe Bloccate
- Le righe modificate manualmente possono essere "bloccate"
- Le righe bloccate NON vengono sovrascritte durante l'allineamento
- Icona lucchetto visibile sulle righe bloccate

### 7. PDF Professionale Multipagina

#### Caratteristiche Layout
- **Intestazioni Ripetute**: Su ogni pagina
- **Tabella Multipagina**: Wrapping automatico testo e note
- **Paginazione**: Numero pagina in footer
- **Riepilogo Evidenziato**: Box TOTALE COMPLESSIVO con breakdown IVA

#### Branding
- **Logo Azienda**: Dal profilo o override per singolo preventivo
- **Dati Azienda**: Automatici da profilo utente
- **Footer Editabile**: IBAN, PEC, sito web (da profilo)

#### Opzioni Stampa
- **Toggle Prezzi Unitari**: Mostra/nascondi colonna prezzi unitari
- **Mostra Riepilogo Impianto**: Toggle box specifiche tecniche
- **Note Cliente**: Stampate in evidenza
- **Clausole Attive**: Solo quelle abilitate

### 8. Integrazioni Esistenti

#### Dati Cliente
- Nome, contatti, indirizzo
- Precompilati dal database clienti
- Editabili a documento

#### Dati Azienda
- Ragione sociale, P.IVA, recapiti
- Logo aziendale
- Dal profilo utente/azienda

#### Dati Impianto/Sito
- Potenze, batteria
- Tilt, azimut
- Indirizzo sito
- Dall'analisi tecnico-economica

### 9. Funzionalità Avanzate (P3)

#### Template Preventivo
- **Salva come Modello**: Es. "6 kW residenziale con 10 kWh"
- **Riapplica Template**: Velocizza preventivi simili

#### Allegati
- **Sezione Allegati**: Elenco PDF/URL
- **Schede Prodotti**: Moduli, inverter
- **Solo Elenco in PDF**: Non stampa allegati completi

#### Versioning
- **Salva Versione**: Snapshot con data/nota
- **Restore Versione**: Ripristina versione precedente
- **Confronto**: Vedi differenze tra versioni

#### Multilingua
- **Struttura Pronta**: Label preparati per EN
- **Attualmente**: Solo IT implementato

## Come Usare il Sistema

### Workflow Tipico

1. **Crea Analisi Tecnica**: Pagine 1-5 configurazione impianto
2. **Calcola Risultati**: Pagina 6 genera risultati economici
3. **Vai a Configurazione**: Clicca "Configura Dettagli Impianto"
4. **Compila Righe**: Aggiungi componenti nelle categorie
5. **Imposta Calcoli**: Sconto globale, margine, IVA
6. **Personalizza Clausole**: Tab "Condizioni Generali"
7. **Aggiungi Note**: Tab "Anteprima e Note"
8. **Genera PDF**: Scarica preventivo professionale

### Best Practices

#### Organizzazione Righe
- Usa **sottotitoli** per separare sezioni logiche
- Esempio: "Moduli Premium" e "Moduli Standard"
- Mantieni coerenza tra categorie

#### Pricing
- Imposta **margine commerciale** centralizzato
- Usa **sconti riga** per promozioni specifiche
- Sconto globale per negoziazioni finali

#### Documentazione
- **Note Interne**: Appunti, calcoli, promemoria
- **Note Cliente**: Informazioni importanti visibili
- **Clausole**: Personalizza per ogni tipo di cliente

#### Versionamento
- Salva versione prima di modifiche importanti
- Usa note versione descrittive
- Mantieni storia preventivi accettati

## Database Schema

### Nuovi Campi Tabella `quotes`

```sql
-- Numerazione e Stato
quote_number TEXT UNIQUE
quote_status TEXT (draft|sent|accepted|expired)
validity_days INTEGER DEFAULT 30
issue_date DATE
expiry_date DATE

-- Identità Visiva
custom_logo_url TEXT
show_company_logo BOOLEAN DEFAULT true

-- Riepilogo Impianto
site_summary JSONB
show_site_summary BOOLEAN DEFAULT true

-- Calcoli Economici
global_discount_type TEXT (percentage|fixed)
global_discount_value DECIMAL(10,2)
profit_margin_percentage DECIMAL(5,2)
vat_rate DECIMAL(5,2) DEFAULT 22
subtotal DECIMAL(12,2)
vat_amount DECIMAL(12,2)
total_amount DECIMAL(12,2)

-- Condizioni Generali
terms_and_conditions JSONB
payment_terms TEXT
delivery_terms TEXT
warranties TEXT
exclusions TEXT

-- Versioning
quote_version INTEGER DEFAULT 1
parent_quote_id UUID

-- Note e Allegati
internal_notes TEXT
customer_notes TEXT
attachments JSONB
```

### Trigger Automatici

1. **generate_quote_number()**: Genera numero progressivo formato PP-YYYY-#####
2. **set_expiry_date()**: Calcola data scadenza da issue_date + validity_days

## Componenti React

### AdvancedQuoteEditor
Editor principale righe e calcoli economici

### TermsEditor
Gestione clausole/condizioni editabili

### ProfessionalQuotePDF
Generazione PDF multipagina professionale

### QuoteEditorModal
Modal wrapper con tabs per tutte le sezioni

## API Service

### quotesService
Tutti i metodi supportano i nuovi campi:
- `createQuote()`
- `updateQuote()`
- `getQuote()`
- `getUserQuotes()`

## Tips & Tricks

### Performance
- Il calcolo è real-time ma non rallenta l'UI
- PDF generato client-side (no server)
- Cache profilo utente per branding rapido

### Personalizzazione
- Salva clausole frequenti come template
- Usa variabili per dati dinamici
- Crea righe "master" da duplicare

### Troubleshooting
- Se totali non corrispondono: verifica sconti riga
- Se PDF non genera: controlla console browser
- Se numero duplicato: contatta supporto DB

## Roadmap Futura

- [ ] Editor WYSIWYG avanzato (TipTap/Quill)
- [ ] Libreria snippet riutilizzabili
- [ ] Template preventivi salvabili
- [ ] Allegati con upload file
- [ ] Invio email integrato
- [ ] Firma digitale cliente
- [ ] Multilingua completo (EN, DE, FR)
- [ ] API export contabilità

---

**Versione**: 1.0
**Data**: Gennaio 2025
**Autore**: PV Planner PRO Development Team
