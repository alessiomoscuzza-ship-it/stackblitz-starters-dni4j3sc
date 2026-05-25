# PV PLANNER PRO - Descrizione Completa dell'Applicativo

## 🎯 Panoramica Generale

**PV Planner Pro** è una piattaforma web professionale all-in-one per progettare, analizzare e preventivare impianti fotovoltaici con precisione ingegneristica. Sviluppato specificamente per installatori, progettisti e aziende del settore fotovoltaico, combina calcoli tecnici avanzati, analisi economiche dettagliate e generazione automatica di preventivi professionali.

### Cosa fa l'applicativo
- ✅ **Dimensiona** impianti fotovoltaici ottimali in base ai consumi reali
- ✅ **Calcola** produzioni energetiche certificate da database PVGIS europeo
- ✅ **Analizza** la convenienza economica con indicatori finanziari professionali (VAN, TIR, Payback)
- ✅ **Genera** analisi tecnico-economiche complete con grafici e mappe
- ✅ **Crea** preventivi professionali multipagina personalizzabili
- ✅ **Gestisce** clienti, preventivi e sopralluoghi in un'unica piattaforma

---

## 🏗️ Architettura della Piattaforma

### Stack Tecnologico
- **Frontend**: React 19 + TypeScript + Vite
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Mappe**: Leaflet con OpenStreetMap
- **PDF**: React-to-Print con layout professionale multipagina
- **Grafici**: Recharts per visualizzazioni energetiche
- **API Esterne**:
  - PVGIS (JRC European Commission) - Dati irraggiamento solare
  - Nominatim/OpenStreetMap - Geocoding indirizzi

### Sicurezza e Autenticazione
- Autenticazione email/password via Supabase Auth
- Row Level Security (RLS) su tutti i dati
- Crittografia end-to-end dei dati sensibili
- Multi-tenancy: ogni utente vede solo i propri dati
- Backup automatici giornalieri

---

## 📊 Funzionalità Principali

### 1️⃣ GESTIONE CLIENTI

#### Database Clienti Centralizzato
- **Anagrafica completa**: Nome, contatti, indirizzo, P.IVA/CF
- **Storico progetti**: Tutti i preventivi e analisi per cliente
- **Note e tag**: Organizzazione e categorizzazione clienti
- **Importazione/Esportazione**: CSV per migrazione dati

#### Ricerca e Filtri
- Ricerca full-text per nome, città, email
- Filtri per stato progetto, data creazione
- Ordinamento personalizzabile

---

### 2️⃣ CONFIGURAZIONE IMPIANTO (Wizard 6 Pagine)

#### **PAGINA 1: Dati Cliente e Localizzazione**

**Dati Cliente**
- Nome/Ragione sociale
- Indirizzo completo installazione
- Contatti (email, telefono)
- P.IVA/Codice Fiscale
- Tipo cliente: Persona fisica / Persona giuridica

**Geolocalizzazione Avanzata**
- **Selezione su mappa interattiva** (Leaflet)
  - Click sulla mappa per posizionare impianto
  - Ricerca indirizzo con autocompletamento
  - Coordinate GPS automatiche (latitudine/longitudine)
- **Selezione provincia italiana** (dropdown con 110 province)
  - Dati irraggiamento specifici per macro-area
  - Temperature medie mensili per calcolo perdite termiche

**Validazione Automatica**
- Verifica formato email/telefono
- Controllo P.IVA italiana (11 cifre)
- Validazione coordinate geografiche in Italia

---

#### **PAGINA 2: Consumi e Tariffe Elettriche**

**Analisi Consumi Energetici**
- **Consumo annuo totale** (kWh/anno)
- **Profili di consumo predefiniti**:
  - 🏠 **Residenziale**:
    - Single/Coppia/Famiglia piccola/Famiglia numerosa
    - Con/senza pompa di calore
    - Con/senza scaldacqua elettrico
    - Ricarica auto elettrica (diurna/notturna/assente)
  - 🏢 **Ufficio**:
    - Profilo orario 8-18 lun-ven
    - Carichi termici opzionali
  - 🏪 **Negozi/Retail**:
    - Orario continuato 9-19
    - Orario spezzato 9-13 / 15-19
    - Aperture sabato/domenica configurabili
  - 🍽️ **Ristorazione**:
    - Solo pranzo / Solo cena / Pranzo e cena
    - Profili con picchi specifici
  - 🏭 **Industriale**:
    - 1 turno / 2 turni / 3 turni (H24)
    - Carichi costanti o variabili
  - 🌾 **Agricolo**:
    - Irrigazione / Allevamento / Serra
    - Profili stagionali
  - ✏️ **Personalizzato**:
    - Inserimento manuale profilo orario 24h
    - Percentuale consumo per ogni ora
    - Grafico di visualizzazione real-time

**Modelli Tariffari**
- ⚡ **Monoraria (Flat)**: Prezzo fisso €/kWh
- 📊 **Bioraria F1/F2/F3**:
  - F1: Lun-Ven 8-19 (alta)
  - F2: Lun-Ven 7-8, 19-23, Sab 7-23 (media)
  - F3: Notte, domenica, festivi (bassa)
  - Prezzi differenziati per fascia
- 📦 **A Pacchetto**: Costo annuo fisso

**Parametri Vendita Energia**
- Prezzo cessione energia alla rete (€/kWh)
- Modalità ritiro dedicato GSE
- Tassazione automatica:
  - Persone fisiche < 20 kW: IRPEF (aliquota selezionabile)
  - Persone giuridiche / ≥ 20 kW: IRES 24% + Ritenuta 4%

---

#### **PAGINA 3: Configurazione Array Fotovoltaico**

**Dimensionamento Impianto**
- **Potenza pannelli** (kWp): 1 - 1000 kWp
- **Potenza inverter** (kW): Tipicamente 80-110% della potenza pannelli
- **Rapporto di oversizing**: Calcolato automaticamente

**Configurazione Singola o Multi-Falda**

**Modalità Standard (Array Singolo)**
- **Inclinazione (tilt)**: 0° - 90°
  - Slider con feedback visivo
  - Suggerimento ottimale per latitudine
- **Orientamento (azimut)**: -180° ÷ +180°
  - 0° = Sud, -90° = Est, +90° = Ovest
  - Rosa dei venti grafica
- **Tipo installazione**:
  - Standard: Su tetto a falde
  - Integrato: Sostituzione copertura

**Modalità Multi-Array (Falde Multiple)**
- Gestione fino a **10 array indipendenti**
- Per ogni array:
  - Nome personalizzato (es. "Falda Sud", "Tettoia Est")
  - Potenza dedicata (kWp)
  - Inclinazione e azimut specifici
  - Calcolo produzione PVGIS individuale
  - Tipo installazione
- **Calcolo produzione pesata**: Media ponderata delle produzioni

**Ombreggiamento**
- **Percentuale perdite da ombra**: 0% - 50%
- **Mitigazione con ottimizzatori di potenza**:
  - Checkbox "Usa ottimizzatori"
  - Riduzione perdite del 70% (da 20% → 6%)
  - Costo ottimizzatore per pannello

**Perdite di Sistema**
- **Modalità semplificata**: Slider 5% - 20% (default 14%)
- **Modalità dettagliata** con breakdown:
  - Efficienza inverter: 1-5% (default 3%)
  - Resistenza cavi: 1-3% (default 2%)
  - Mismatch moduli: 1-3% (default 2%)
  - Sporcizia (soiling): 1-5% (default 2%)
  - Perdite termiche: 2-8% (default 4%)
  - Altre perdite: 0-5% (default 1%)
  - **Totale calcolato automaticamente**

**Calcolo Produzione Automatico**
- Interrogazione API PVGIS in tempo reale
- Parametri inviati:
  - Coordinate geografiche (lat/lon)
  - Potenza impianto (kWp)
  - Tilt e azimut
  - Perdite di sistema
  - Database: PVGIS-SARAH (migliore per Europa)
  - Mounting: Building (standard) o Free-standing
- **Output**:
  - Produzione specifica media annua (kWh/kWp)
  - Produzione totale annua (kWh)
  - Profilo mensile di produzione (12 valori)
  - Profilo orario giornaliero tipo

---

#### **PAGINA 4: Sistema di Accumulo (Batterie)**

**Configurazione Batteria**
- **Toggle batteria**: ON/OFF
- **Capacità batteria** (kWh): 1 - 100 kWh
- **Efficienza round-trip**: 85% - 95% (default 90%)
- **Profondità di scarica (DoD)**: 80% - 95% (default 90%)
- **Costo batteria** (€/kWh): Per calcolo economico

**Logica di Funzionamento Simulata**
1. Priorità autoconsumo diretto (FV → Carico)
2. Carica batteria con eccedenza
3. Immissione rete solo se batteria piena
4. Scarica batteria nelle ore senza sole
5. Prelievo rete solo se batteria scarica

**Calcolo Flussi Energetici**
- Simulazione oraria 8760 ore/anno
- Algoritmo deterministico:
  - Produzione FV oraria
  - Consumo carico orario
  - Stato batteria (charge/discharge)
  - Flussi rete (import/export)
- Output dettagliato:
  - Autoconsumo diretto (kWh)
  - Da batteria a carico (kWh)
  - Immissione rete (kWh)
  - Prelievo rete (kWh)

---

#### **PAGINA 5: Analisi Economica e Incentivi**

**Costi Investimento**

**Modalità Semplificata**
- **Costo impianto totale** (IVA esclusa): Inserimento manuale

**Modalità Avanzata (Preventivo Dettagliato)**
- Editor righe avanzato (vedi sezione Preventivi)
- Breakdown per categoria:
  - Moduli fotovoltaici
  - Inverter
  - Ottimizzatori
  - Batterie
  - Strutture di montaggio
  - Quadri elettrici
  - Cavi e materiale elettrico
  - Manodopera e servizi
  - Pratiche e progettazione
  - Altro
- Calcolo totale automatico con:
  - Sconti per riga
  - Sconto globale (% o €)
  - Margine commerciale
  - IVA (10% agevolata o 22% ordinaria)

**Parametri Finanziari**
- **Aliquota IVA**: 10% (residenziale) o 22% (altri)
- **Costi O&M annui**: 0.5% - 3% del CAPEX (default 1%)
- **Inflazione O&M**: 0% - 5% annuo (default 2%)
- **Crescita prezzo energia**: 0% - 10% annuo (default 2%)
- **Tasso di sconto (WACC)**: 1% - 10% (default 3%)
- **Degrado annuo pannelli**: 0.3% - 1% (default 0.5%)
- **Vita utile impianto**: 10 - 30 anni (default 25)
- **Valore residuo finale**: 0% - 30% (default 10%)

**Sostituzioni Programmate**
- **Inverter**: Anno e costo sostituzione
- **Batteria**: Anno e costo sostituzione (se presente)
- Impatto su flusso di cassa automatico

**Incentivi e Bonus**
- **Nessun incentivo**: Valutazione senza supporti
- **Detrazione fiscale**:
  - 50% in 10 anni (Bonus Ristrutturazioni)
  - 36% in 10 anni (Bonus Casa)
  - Personalizzabile: % e anni
- **Sconto in Fattura**: % di sconto immediato
- **Contributo a fondo perduto**: Importo fisso sottratto da CAPEX

**Calcoli Automatici**
- Investimento netto post-incentivi
- Risparmio annuo primo anno
- Ricavi vendita energia (netti da tasse)
- Utile netto annuo
- Flusso di cassa 25 anni
- **Payback Period** (anni per rientro investimento)
- **VAN** (Valore Attuale Netto)
- **TIR** (Tasso Interno di Rendimento)
- **Profitto totale cumulato** a fine vita

---

#### **PAGINA 6: Risultati e Report**

**Dashboard Risultati Interattivo**

**KPI Principali (Cards Visive)**
- 🔋 **Autosufficienza Energetica** (%): Quanto del tuo fabbisogno è coperto dal FV
- ♻️ **Autoconsumo** (%): Quanto della produzione FV utilizzi direttamente
- 💰 **Risparmio Annuo** (€): Risparmio in bolletta + ricavi vendita - O&M
- 📈 **Payback Period** (anni): Tempo di rientro investimento
- 💎 **VAN** (€): Valore attuale netto a 25 anni
- 📊 **TIR** (%): Rendimento percentuale annuo
- 🌍 **CO₂ Evitata** (kg/anno): Impatto ambientale positivo

**Grafici Interattivi**

1. **Pie Chart - Autosufficienza Energetica**
   - Verde: Energia autoprodotta
   - Grigio: Energia da rete
   - Percentuale centrale

2. **Pie Chart - Autoconsumo**
   - Blu: Autoconsumata
   - Arancione: Immessa in rete
   - Percentuale centrale

3. **Line Chart - Profilo Giornaliero Tipo**
   - Linea blu: Consumo orario
   - Linea gialla: Produzione FV oraria
   - Asse X: 24 ore
   - Asse Y: kW
   - Evidenzia quando produci più di quanto consumi

4. **Bar Chart - Produzione e Consumo Mensile**
   - Barre blu: Consumo per mese
   - Barre gialle: Produzione FV per mese
   - 12 mesi visualizzati

5. **Line Chart - Flusso di Cassa Cumulativo**
   - Parte da -CAPEX (investimento iniziale)
   - Sale anno dopo anno con i risparmi
   - Attraversa zero al payback
   - Valore finale = profitto totale
   - 25 anni visualizzati

**Tabelle Dettagliate**

**Flussi Energetici (kWh/anno)**
- Produzione FV totale
- Energia autoconsumata
- Energia immessa in rete
- Energia prelevata da rete
- Energia caricata in batteria
- Energia da batteria a carico

**Analisi Economica Dettagliata**
- CAPEX con IVA
- Incentivo/bonus applicato
- Investimento netto
- Risparmio bolletta anno 1
- Ricavi vendita energia (lordi/netti)
- Tasse su energia venduta
- Costi O&M anno 1
- Utile netto anno 1
- Tabella 25 anni con:
  - Anno
  - Produzione FV (con degrado)
  - Risparmio
  - Ricavi
  - O&M
  - Cash flow annuo
  - Cash flow cumulato

**Mappa Interattiva Installazione**
- Marker su coordinate impianto
- Mappa Leaflet/OpenStreetMap
- Zoom e pan
- Screenshot incluso in PDF

---

### 3️⃣ ANALISI TECNICO-ECONOMICA PDF

**Generazione Automatica Report Professionale**

**Pagina 1 - Copertina**
- Logo aziendale personalizzato
- Titolo "Analisi di Fattibilità Tecnico-Economica"
- Sottotitolo "Impianto di generazione fotovoltaica"
- Destinatario con tutti i dati cliente
- Data generazione
- Dati intestazione installatore (da profilo):
  - Ragione sociale
  - Indirizzo, CAP, città
  - P.IVA
  - Telefono, email

**Pagina 2 - Sintesi Investimento**
- **Box informativo**: Come leggere l'analisi
- **KPI Cards con spiegazioni**:
  - Payback con descrizione "Dopo X anni l'impianto si ripaga"
  - VAN con valutazione convenienza
  - TIR con confronto rendimenti bancari
  - Utile totale spiegato
- **Indicatori Energetici** con significato pratico
- **Box Impatto Ambientale**:
  - CO₂ evitata annua
  - Equivalente alberi piantati
  - Tonnellate CO₂ in 25 anni

**Pagina 3 - Configurazione Impianto**
- **Sezione Impianto**:
  - Potenza pannelli/inverter
  - Ottimizzatori (se presenti)
  - Batteria (se presente)
  - Provincia e coordinate
  - Inclinazione/azimut (o multi-array)
  - Tipo installazione
  - Perdite ombreggiamento (con mitigazione ottimizzatori)
  - Perdite sistema (breakdown dettagliato se usato)
  - Produzione specifica media
- **Sezione Utenza**:
  - Consumo annuo
  - Profilo di consumo descrittivo
  - Modello tariffario
- **Sezione Economica**:
  - Costo impianto (con breakdown avanzato se usato)
  - IVA applicata
  - Costo O&M annuo
  - Prezzo cessione energia

**Pagina 4 - Analisi Energetica Dettagliata**
- **Box informativo**: Cosa significano autosufficienza e autoconsumo
- **Mappa localizzazione impianto** (statica per PDF)
- **Grafici a torta**:
  - Autosufficienza con legenda
  - Autoconsumo con legenda
- **Flussi energetici annuali** (tabella):
  - Produzione FV
  - Autoconsumata
  - Immessa rete
  - Prelevata rete

**Pagina 5 - Profilo Carico e Produzione**
- **Box guida lettura grafico**
- **Grafico linee giornaliero tipo**:
  - Consumo orario
  - Produzione oraria
  - 24 ore asse X

**Pagina 6 - Analisi Economica Dettagliata**
- Investimento iniziale
- Contributi/bonus applicati
- Investimento netto
- Risparmio primo anno
- Ricavi vendita (lordi/netti con tasse)
- O&M primo anno
- Utile netto primo anno

**Pagina 7 - Flusso di Cassa Cumulativo**
- **Box interpretazione grafico**: Linea negativa → zero (payback) → profitto
- **Grafico cumulativo 25 anni**

**Pagina 8 - Dettaglio Analisi Economica**
- **Tassazione energia venduta**:
  - Spiegazione regime fiscale applicabile
  - Aliquote IRPEF o IRES+Ritenuta
  - Calcoli dettagliati
- **Spese O&M**:
  - Percentuale annua
  - Inflazione O&M
  - Cosa include (pulizia, verifiche, assicurazione, riparazioni)
- **Sostituzioni programmate**:
  - Anno sostituzione inverter/batteria
  - Costi previsti
- **Parametri finanziari**:
  - Vita utile
  - Tasso sconto
  - Degrado pannelli
  - Crescita prezzo energia
  - Valore residuo
  - Detrazione fiscale (se applicata)

**Pagina 9 - Glossario Indicatori**
Spiegazioni dettagliate in linguaggio semplice:
- **Tempo di Rientro (Payback)**: Definizione e interpretazione
- **VAN**: Cosa misura e come leggerlo
- **TIR**: Cosa rappresenta e confronto con altri investimenti
- **Autoconsumo e Autosufficienza**: Differenza e importanza economica
- **Risparmio Energetico Annuo**: Come è calcolato
- **Perdite di Sistema**: Cosa includono e range tipici
- **Degrado Pannelli**: Perdita efficienza nel tempo
- **Ottimizzatori di Potenza**: Come funzionano e quando servono
- **Sistema di Accumulo**: Vantaggi e dimensionamento

**Footer - Appendice Metodologica**
- Descrizione metodologia calcolo
- Simulazione oraria 8760h
- Parametri usati (degrado, inflazione, ecc.)
- Disclaimer: "Stima preliminare non vincolante"
- Data generazione report
- Powered by "PV Planner Pro"

**Caratteristiche PDF**
- Formato A4 portrait
- Multipagina con intestazioni ripetute
- Colori brand personalizzabili
- Font professionale (system sans-serif)
- Stampa ottimizzata (evita spezzature elementi)
- Nome file: `Analisi_FV_[NomeCliente]_[Data].pdf`

---

### 4️⃣ SISTEMA PREVENTIVI PROFESSIONALI

**Editor Preventivi Avanzato**

#### **Numerazione Automatica**
- Formato: `PP-YYYY-#####` (es. PP-2025-00001)
- Generato automaticamente da database con trigger PostgreSQL
- Progressivo annuale auto-incrementale
- Editabile manualmente se necessario
- Univoco e non duplicabile

#### **Gestione Stato Preventivo**
- **Bozza** (Draft): In lavorazione
- **Inviato** (Sent): Mandato al cliente
- **Accettato** (Accepted): Confermato
- **Scaduto** (Expired): Oltre validità
- **Rifiutato** (Rejected): Non accettato

#### **Intestazione Preventivo**
- **Numero preventivo**: Auto-generato o manuale
- **Data emissione**: Data corrente o personalizzata
- **Validità offerta** (giorni): Default 30, personalizzabile
- **Data scadenza**: Calcolata automaticamente
- **Stato**: Dropdown con icone colorate
- **Cliente**: Precompilato da database clienti

#### **Riepilogo Impianto/Sito (Toggle ON/OFF nel PDF)**
- Potenza moduli (kWp)
- Potenza inverter (kW)
- Capacità batteria (kWh)
- Tipologia tetto/struttura
- Indirizzo completo sito
- Comune, provincia
- Altitudine (opzionale)
- Coordinate geografiche (opzionali)

#### **Tabella Righe Avanzata**

**Categorie Predefinite**
1. Moduli fotovoltaici
2. Inverter
3. Ottimizzatori
4. Batterie
5. Strutture di montaggio
6. Quadri elettrici e protezioni
7. Cavi e materiale elettrico
8. Manodopera e servizi
9. Pratiche e progettazione
10. Altro

**Colonne Riga**
- **Codice/SKU**: Codice produttore
- **Descrizione**: Nome prodotto dettagliato
- **Quantità**: Numero unità
- **Unità di Misura**: pz, kW, kWh, h, lotto, m
- **Prezzo Unitario** (€): Costo per unità
- **Sconto % Riga**: Sconto specifico item
- **Totale** (€): Calcolato (qty × unitPrice × (1 - sconto/100))
- **Note Riga**: Testo grigio sotto descrizione (opzionale)
- **Alimentazione/Potenza**: Campo extra per spec tecniche

**Azioni Riga**
- ➕ **Aggiungi Riga**: Inserisce nuova riga
- 📋 **Duplica Riga**: Copia riga esistente
- ⬆️⬇️ **Sposta Su/Giù**: Riordina righe
- 📑 **Aggiungi Sottotitolo**: Sezione non prezzata per organizzare
- 🔒 **Blocca Riga**: Impedisce modifica durante allineamento
- 🗑️ **Elimina**: Rimuove riga

**Subtotali Automatici**
- Ogni categoria mostra subtotale categoria
- Sempre visibile a fine sezione
- Aggiornamento real-time

#### **Calcoli Economici Deterministici**

**Formula Calcolo Totale**
```
1. Totale Riga = qty × unitPrice × (1 - scontoRiga/100)
2. Totale Righe = Σ(Totale Riga tutte le righe)
3. Dopo Sconto Globale = Totale Righe - Sconto Globale
4. Imponibile = Dopo Sconto Globale × (1 + Margine/100)
5. IVA = Imponibile × (IVA%/100)
6. TOTALE = Imponibile + IVA
```

**Parametri Economici**
- **Sconto Globale**:
  - Modalità: Percentuale (%) o Fisso (€)
  - Applicato dopo somma righe, prima del margine
- **Margine Commerciale** (%):
  - Percentuale applicata su (materiali - sconto)
  - Tipicamente 10-30%
- **Aliquota IVA**:
  - 10% (agevolata residenziale)
  - 22% (ordinaria)
  - Personalizzabile

**Output Riepilogo**
- **Totale Righe** (€)
- **Sconto Globale** (€)
- **Dopo Sconto** (€)
- **Margine Applicato** (€)
- **Imponibile** (€)
- **IVA** (€)
- **TOTALE COMPLESSIVO** (€) - Box evidenziato

#### **Clausole e Condizioni Editabili**

**Clausole Predefinite (Toggle ON/OFF)**
1. **Validità Offerta**: Usa `{validity_days}` automatico
2. **Pagamenti**: Es. "30% ordine, 60% SAL, 10% collaudo"
3. **Tempi Consegna/Posa**: Tempistiche installazione
4. **Garanzie**: Moduli 25 anni, Inverter 10 anni, Manodopera 2 anni
5. **Conformità Normativa**: CE, CEI 0-21/0-16, DM 37/08
6. **Esclusioni**: Opere murarie, linea vita, pratiche edilizie
7. **Pratiche Amministrative**: Cosa è incluso (GSE, Enel, ecc.)
8. **Privacy (GDPR)**: Consenso trattamento dati
9. **Accettazione**: Firma cliente

**Funzionalità Editor**
- **Toggle Attiva/Disattiva**: Mostra/nascondi clausola nel PDF
- **Riordina Clausole**: Frecce su/giù per spostare
- **Modifica Testo**: Editor inline WYSIWYG
- **Variabili Dinamiche**:
  - `{validity_days}` → Giorni validità
  - `{company_name}` → Ragione sociale
  - `{customer_name}` → Nome cliente
  - `{quote_number}` → Numero preventivo
  - `{expiry_date}` → Data scadenza
- **Aggiungi Clausola Custom**: Crea nuova clausola personalizzata
- **Ripristina Default**: Torna a clausole standard

#### **Allineamento con Analisi Tecnica**

**Rilevamento Cambiamenti**
- Confronto automatico tra costi configurazione e righe preventivo
- Banner avviso se totali differiscono

**Azioni Disponibili**
- **[Allinea]**: Aggiorna righe preventivo con nuovi dati da analisi
  - Sovrascrive solo righe NON bloccate
  - Mantiene personalizzazioni manuali su righe bloccate
- **[Ignora]**: Mantieni valori attuali preventivo (dismisses banner)

**Righe Bloccate**
- Toggle 🔒 su ogni riga
- Icona lucchetto visibile
- NON sovrascritte durante allineamento
- Utile per personalizzazioni manuali

#### **PDF Preventivo Professionale Multipagina**

**Caratteristiche Layout**
- **Intestazioni ripetute**: Su ogni pagina
  - Logo aziendale
  - Dati azienda (sinistra)
  - Dati cliente (destra)
  - Numero preventivo e data
- **Tabella righe multipagina**:
  - Wrapping automatico descrizioni lunghe
  - Note riga in grigio sotto descrizione
  - Righe alternate bianche/grigie chiare
  - Subtotali categoria evidenziati
- **Paginazione automatica**: "Pagina X di Y" in footer
- **Riepilogo economico evidenziato**:
  - Box colorato con totale complessivo
  - Breakdown IVA

**Sezioni PDF**
1. **Copertina/Intestazione**:
   - Logo aziendale
   - Dati fornitore
   - Dati cliente
   - Numero preventivo
   - Data emissione/scadenza
   - Stato

2. **Riepilogo Impianto** (se abilitato):
   - Specifiche tecniche
   - Indirizzo sito
   - Coordinate

3. **Tabella Righe per Categoria**:
   - Codice | Descrizione | Qtà | U.M. | Prezzo Unit. | Sconto | Totale
   - Note riga sotto descrizione
   - Subtotali categoria

4. **Riepilogo Economico**:
   - Totale righe
   - Sconto globale
   - Dopo sconto
   - Margine
   - Imponibile
   - IVA
   - **TOTALE** (evidenziato)

5. **Condizioni Generali**:
   - Tutte le clausole abilitate
   - Formattazione professionale
   - Variabili sostituite

6. **Note Cliente** (se presenti):
   - Informazioni importanti
   - Evidenziate in box

7. **Footer**:
   - IBAN aziendale
   - PEC
   - Sito web
   - Disclaimer
   - Pagina X di Y

**Opzioni Stampa Toggle**
- **Mostra Prezzi Unitari**: ON/OFF colonna prezzi unitari
- **Mostra Riepilogo Impianto**: ON/OFF box specifiche
- **Mostra Note Cliente**: ON/OFF sezione note

**Nome File PDF**
- Formato: `Preventivo_PP-YYYY-#####_[NomeCliente]_[Data].pdf`
- Es: `Preventivo_PP-2025-00042_RossiMario_2025-01-14.pdf`

---

### 5️⃣ CHECKLIST SOPRALLUOGO SITO

**Gestione Sopralluoghi Professionale**

#### **Dati Generali Sopralluogo**
- **Data sopralluogo**: Data e ora
- **Tecnico**: Nome esecutore
- **Cliente**: Collegato a database clienti
- **Indirizzo sito**: Indirizzo installazione

#### **Sezioni Checklist**

**1. Informazioni Tetto/Struttura**
- ✅ Tipologia tetto: Falde / Piano / A terrazza
- ✅ Materiale copertura: Tegole / Lamiera / Guaina / Altro
- ✅ Stato conservazione: Buono / Discreto / Da riparare
- ✅ Inclinazione stimata: Slider 0-90°
- ✅ Orientamento prevalente: N/S/E/O/NE/SE/SO/NO
- ✅ Presenza amianto: SI/NO (campo critico)
- 📝 Note materiale copertura

**2. Dimensioni e Spazio Disponibile**
- ✅ Lunghezza disponibile (m)
- ✅ Larghezza disponibile (m)
- ✅ Superficie totale stimata (m²) - calcolata
- ✅ Ostacoli presenti: Camini / Lucernari / Antenne / Altro
- ✅ Spazio utilizzabile effettivo (%): Slider 50-100%
- 📝 Note ostacoli

**3. Ombreggiamento**
- ✅ Alberi circostanti: SI/NO
- ✅ Edifici vicini: SI/NO
- ✅ Camini/Comignoli: SI/NO
- ✅ Periodo ombreggiamento: Mattino / Pomeriggio / Tutto giorno / Mai
- ✅ Severità ombra: Lieve / Moderata / Severa
- ✅ Necessità ottimizzatori: SI/NO
- 📝 Note ombreggiamento

**4. Struttura Portante e Accessibilità**
- ✅ Struttura tetto: Legno / Cemento / Metallo
- ✅ Stato strutturale: Buono / Da verificare con ingegnere
- ✅ Accessibilità tetto: Facile / Difficile / Necessita attrezzature speciali
- ✅ Ponteggio necessario: SI/NO
- ✅ Presenza linea vita: SI/NO/Da installare
- 📝 Note strutturali

**5. Quadro Elettrico e Collegamento**
- ✅ Posizione contatore: Interno / Esterno
- ✅ Distanza quadro-tetto (m)
- ✅ Quadro elettrico principale: Adeguato / Da sostituire / Da ampliare
- ✅ Spazio disponibile quadro: Sufficiente / Insufficiente
- ✅ Messa a terra presente: SI/NO
- ✅ Potenza contrattuale attuale (kW)
- ✅ Tipo connessione: Monofase / Trifase
- 📝 Note impianto elettrico

**6. Posizione Inverter e Batteria**
- ✅ Posizione inverter prevista: Garage / Cantina / Esterno / Sottotetto
- ✅ Distanza da pannelli (m)
- ✅ Ventilazione: Adeguata / Insufficiente
- ✅ Temperatura ambiente: Normale / Alta / Bassa
- ✅ Spazio batteria (se prevista): SI/NO
- 📝 Note posizionamento

**7. Altro e Considerazioni Finali**
- ✅ Vincoli paesaggistici: SI/NO
- ✅ Vincoli edilizi: SI/NO
- ✅ Condominio: SI/NO
- ✅ Autorizzazione necessaria: SI/NO/Verificare
- ✅ Cliente presente al sopralluogo: SI/NO
- 📝 Note generali
- 📝 Raccomandazioni installatore

**8. Foto/Allegati**
- 📷 Slot caricamento foto tetto
- 📷 Foto quadro elettrico
- 📷 Foto contatore
- 📷 Foto ostacoli/ombre
- 📷 Altre foto rilevanti
- 📎 Allegati PDF (visure, planimetrie)

#### **Funzionalità Checklist**
- **Salvataggio automatico**: Ogni modifica salvata in Supabase
- **Collegamento quote**: Link diretto a preventivo associato
- **Esportazione PDF**: Genera report sopralluogo professionale
- **Firma digitale**: Cliente firma accettazione sopralluogo
- **Condivisione**: Invia via email a cliente

---

### 6️⃣ DASHBOARD E GESTIONE

#### **Dashboard Principale**

**Vista Generale**
- 📊 **KPI in tempo reale**:
  - Preventivi totali
  - Preventivi inviati questo mese
  - Preventivi accettati
  - Fatturato potenziale
  - Tasso conversione
- 📈 **Grafici**:
  - Andamento preventivi per mese
  - Pipeline commerciale
  - Stati preventivi (pie chart)

**Lista Progetti**
- Tabella con tutti i progetti
- Colonne:
  - Cliente
  - Titolo progetto
  - kWp
  - Totale (€)
  - Stato
  - Data creazione
  - Azioni rapide
- **Filtri**:
  - Per stato (bozza/inviato/accettato)
  - Per cliente
  - Per data
  - Per range potenza
  - Per range importo
- **Ordinamento**: Click colonne per ordinare
- **Ricerca**: Full-text su tutti i campi

**Azioni Rapide**
- 👁️ **Visualizza**: Apri dettaglio progetto
- ✏️ **Modifica**: Modifica configurazione
- 📄 **PDF Analisi**: Scarica analisi tecnico-economica
- 💼 **PDF Preventivo**: Scarica preventivo
- 📋 **Duplica**: Crea copia progetto
- 🗑️ **Elimina**: Rimuovi progetto

#### **Gestione Clienti**

**Lista Clienti**
- Anagrafica completa
- Filtri e ricerca
- Azioni:
  - Visualizza dettaglio
  - Modifica dati
  - Vedi progetti associati
  - Elimina

**Dettaglio Cliente**
- Dati anagrafici completi
- Storico progetti/preventivi
- Storico sopralluoghi
- Note cliente
- Fatturato totale
- Stato progetti (pipeline)

#### **Profilo Utente/Azienda**

**Dati Azienda**
- Ragione sociale
- P.IVA
- Indirizzo completo
- CAP, Città, Provincia
- Telefono
- Email
- PEC
- Sito web
- IBAN
- **Logo aziendale**: Upload immagine
  - Usato in PDF preventivi e analisi
  - Formato: PNG/JPG/SVG
  - Max 2MB

**Preferenze**
- Valori di default:
  - IVA standard (10% o 22%)
  - Margine commerciale default
  - Validità preventivo (giorni)
  - Clausole standard
- Notifiche email
- Lingua interfaccia (IT/EN)

**Statistiche Personali**
- Progetti totali
- Preventivi generati
- Tasso conversione
- MWp totali progettati
- Fatturato totale potenziale

---

### 7️⃣ INTEGRAZIONI E API

#### **PVGIS (JRC European Commission)**
- **Scopo**: Dati irraggiamento solare certificati
- **Endpoint**: `https://re.jrc.ec.europa.eu/api/v5_2/PVcalc`
- **Parametri**:
  - Lat/Lon
  - Peakpower (kWp)
  - Tilt (°)
  - Azimuth (°)
  - Loss (%)
  - Database: PVGIS-SARAH
  - Mounting type
- **Output**:
  - Produzione mensile (12 valori kWh)
  - Produzione totale annua (kWh)
  - Produzione specifica (kWh/kWp)
  - Profilo orario tipo
- **Caching**: Risultati cachati per coordinate+parametri
- **Proxy Supabase Edge Function**: Evita CORS e protegge API

#### **Nominatim (OpenStreetMap Geocoding)**
- **Scopo**: Conversione indirizzo → coordinate GPS
- **Endpoint**: `https://nominatim.openstreetmap.org/search`
- **Parametri**:
  - Query (indirizzo testuale)
  - Format: JSON
  - Limit: 5 risultati
  - CountryCode: IT (filtro Italia)
- **Output**:
  - Lat/Lon
  - Display name completo
  - Bounding box
- **Proxy Supabase Edge Function**: Rispetta rate limits OSM

#### **Database Supabase (PostgreSQL)**
- **Tabelle principali**:
  - `profiles`: Dati utente/azienda
  - `customers`: Clienti
  - `quotes`: Preventivi e analisi
  - `site_surveys`: Checklist sopralluoghi
- **RLS Policies**: Ogni utente vede solo i propri dati
- **Trigger**:
  - Auto-generazione numero preventivo
  - Calcolo data scadenza
  - Aggiornamento timestamp modifica
- **Storage**:
  - Logo aziendali
  - Foto sopralluoghi
  - Allegati preventivi

---

### 8️⃣ SICUREZZA E PRIVACY

#### **Autenticazione**
- Email + Password via Supabase Auth
- Hash password con bcrypt
- JWT token per sessioni
- Refresh token automatico
- Logout da tutti i dispositivi

#### **Autorizzazione (RLS)**
- Row Level Security su tutte le tabelle
- Policy PostgreSQL:
  - `auth.uid() = user_id` per accesso dati propri
  - No accesso dati altri utenti
  - Admin role per supporto (opzionale)
- Test automatici policy in CI/CD

#### **Privacy (GDPR)**
- Consenso esplicito cliente
- Diritto cancellazione dati
- Esportazione dati in formato machine-readable (JSON)
- Anonimizzazione preventivi scaduti > 2 anni (opzionale)
- Cookie policy
- Privacy policy integrata

#### **Backup e Disaster Recovery**
- Backup giornalieri automatici Supabase
- Retention 30 giorni
- Backup manuali prima modifiche importanti
- Export dati periodico
- Point-in-time recovery

---

### 9️⃣ PERFORMANCE E SCALABILITÀ

#### **Ottimizzazioni Frontend**
- Code splitting (lazy loading componenti)
- Memoization componenti pesanti
- Virtualizzazione liste lunghe
- Debouncing input utente
- Caching risultati calcoli

#### **Ottimizzazioni Backend**
- Indici database su colonne ricerca
- Query ottimizzate (EXPLAIN ANALYZE)
- Connection pooling
- CDN per asset statici
- Edge Functions per proxy API

#### **Monitoraggio**
- Supabase Dashboard per query slow
- Error tracking (opzionale Sentry)
- Usage analytics
- Performance metrics

---

### 🔟 ROADMAP FUNZIONALITÀ FUTURE

#### **In Sviluppo**
- [ ] Invio email preventivi direttamente dalla piattaforma
- [ ] Firma digitale cliente su preventivo
- [ ] Template preventivi salvabili e riutilizzabili
- [ ] Widget embed per sito web clienti (calcolatore pubblico)
- [ ] App mobile (React Native)

#### **Pianificate**
- [ ] Integrazione CRM esterno (Salesforce, HubSpot)
- [ ] Integrazione contabilità (Fatture in Cloud, Zucchetti)
- [ ] Marketplace componenti fotovoltaici con prezzi aggiornati
- [ ] AI per ottimizzazione automatica configurazioni
- [ ] Simulazione 3D tetto con Google Earth
- [ ] Confronto preventivi multipli (scenario A vs B)
- [ ] Multi-lingua completo (EN, DE, FR, ES)
- [ ] White-label per rivenditori

---

## 📱 Compatibilità e Requisiti

### **Requisiti Tecnici**
- Browser moderno (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- JavaScript abilitato
- Connessione internet
- Risoluzione minima: 1280×720 (desktop), 360×640 (mobile)

### **Compatibilità Dispositivi**
- ✅ Desktop (Windows, macOS, Linux)
- ✅ Tablet (iPad, Android)
- ✅ Mobile (iPhone, Android) - interfaccia responsive

### **Formato Dati**
- Import: CSV (clienti)
- Export: PDF, JSON, CSV
- Encoding: UTF-8
- Separatori CSV: `,` o `;`

---

## 🎯 Target Utenti

### **Installatori Fotovoltaici**
- PMI specializzate in FV residenziale/commerciale
- Progettazione impianti 1-100 kWp
- Necessità preventivazione rapida e professionale

### **Progettisti e Ingegneri**
- Analisi tecnico-economiche certificate
- Report per finanziamenti bancari
- Documentazione pratiche autorizzative

### **Energy Manager**
- Aziende con consumi elevati
- Valutazione autoproduzione
- Business case investimenti energetici

### **Distributori Materiale Fotovoltaico**
- Supporto vendita ai clienti
- Configurazioni pre-vendita
- Tool dimostrativo

---

## 💡 Vantaggi Competitivi

### **Rispetto a Configuratori Base**
✅ **Calcoli certificati**: Database PVGIS ufficiale
✅ **Analisi completa**: Non solo tecnica, anche economica dettagliata
✅ **Preventivi integrati**: Tutto in una piattaforma
✅ **Personalizzazione totale**: Clausole, logo, calcoli
✅ **Multi-array**: Gestione falde multiple

### **Rispetto a Software Desktop**
✅ **Cloud-based**: Accesso ovunque, nessuna installazione
✅ **Aggiornamenti automatici**: Sempre ultima versione
✅ **Collaborazione**: Condivisione progetti
✅ **Costi**: No licenze costose, pay-per-use
✅ **Backup**: Automatici e sicuri

### **Rispetto a Soluzioni Custom**
✅ **Time-to-market**: Pronto all'uso
✅ **Manutenzione**: Inclusa
✅ **Supporto**: Dedicato
✅ **Evoluzione**: Roadmap features continue
✅ **Scalabilità**: Infrastruttura enterprise

---

## 📞 Supporto e Documentazione

### **Documentazione Inclusa**
- 📖 Manuale utente completo (PDF)
- 🎥 Video tutorial per ogni funzionalità
- ❓ FAQ con casi d'uso comuni
- 📋 Guide quick-start
- 🔧 Troubleshooting

### **Supporto Tecnico**
- 📧 Email support
- 💬 Chat in-app (orari ufficio)
- 📞 Telefono (per piani business)
- 🎓 Webinar mensili di formazione
- 🌐 Community forum

---

## 🚀 Come Iniziare

### **Onboarding 5 Minuti**
1. **Registrati**: Email + Password
2. **Completa profilo azienda**: Logo, dati, contatti
3. **Crea primo progetto**: Wizard guidato 6 pagine
4. **Genera PDF**: Analisi + Preventivo
5. **Invia al cliente**: Download o email

### **Best Practices**
- Inizia con un progetto "demo" per familiarizzare
- Configura clausole standard una volta, riutilizza sempre
- Salva template preventivi più comuni
- Carica logo aziendale HD per PDF professionali
- Usa multi-array per massima precisione

---

**PV Planner Pro** - La piattaforma definitiva per professionisti del fotovoltaico. 🌞⚡

---

*Versione Documento: 1.0*
*Ultimo Aggiornamento: Gennaio 2025*
*Autore: PV Planner Pro Team*
