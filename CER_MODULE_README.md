# Modulo CER - Comunità Energetiche Rinnovabili

## Panoramica

Il modulo CER (Comunità Energetiche Rinnovabili) è un sistema completo per la progettazione, simulazione e gestione di comunità energetiche secondo la normativa italiana.

## Struttura File

```
src/cer/
├── types.ts                          # Definizioni TypeScript
├── services/
│   ├── engine.ts                     # Motore di calcolo CER
│   ├── cerService.ts                 # Servizi database
│   └── loadProfilePresets.ts         # Profili di carico predefiniti
├── pages/
│   ├── CERHome.tsx                   # Lista progetti CER
│   ├── CERWizard.tsx                 # Wizard creazione (7 step)
│   └── CERDashboard.tsx              # Dashboard risultati
└── components/
    ├── CERWizardStep1.tsx            # Step 1: Dati generali
    ├── CERWizardStep2.tsx            # Step 2: Membri
    └── CERWizardSteps.tsx            # Step 3-7 (stub)
```

## Tabelle Database

### cer_project
Progetto CER principale con:
- Tipo (CER/GAC/AID)
- Località (provincia, comune, zona mercato)
- Cabina primaria
- Data costituzione

### cer_member
Membri della comunità:
- Categoria (domestico, PMI, PA, ETS, ecc.)
- Tipo (consumer/producer/prosumer)
- Flag impresa (per cap 55%/45%)
- ESCo referente

### cer_unit
Impianti di produzione:
- Tecnologia (PV/WIND/HYDRO)
- Potenza (kWp, kW nominale)
- Data commissioning
- Eleggibilità TIP
- Potenza d'obbligo (Po)

### cer_meter_profile
Profili orari 8760:
- Import/export per membro o impianto
- Anno di riferimento

### cer_incentive_settings
Parametri incentivi:
- TIP (banda e maggiorazione zonale)
- ARERA (restituzione TIAD)
- PZ (prezzo zonale)
- PNRR (eleggibilità e cap)
- Fattore F per categorie

### cer_results_hourly
Risultati orari (8760 ore):
- INJ, DRAW, EC, EACV, EACI
- TIP, ARERA, PZ (€)

### cer_results_member_year
Risultati annuali per membro:
- EC allocata
- Incentivi allocati
- Cap imprese applicato

## Motore di Calcolo

Il motore (`engine.ts`) implementa:

1. **Calcolo orario (h=1..8760)**
   - INJ_h = Σ export ammesso
   - DRAW_h = Σ import membri
   - EC_h = min(INJ_h, DRAW_h)
   - EACV_h = EC_h (se stessa CP)
   - EACI_h = energia TIP-eleggibile
   - TIP_h = EACI_h × (TP_base + corr_zonale) × F
   - Riduzione Po: (P - Po)/P
   - ARERA_h = EACV_h × 0.01 €/kWh
   - PZ_h = INJ_h × PZ

2. **Riparto membri**
   - Pro-rata carico
   - Quote fisse
   - Priorità con cap

3. **Cap imprese**
   - 55% standard
   - 45% se PNRR
   - Redistribuzione eccedenza

## Wizard Creazione (7 Step)

### Step 1: Dati Generali
- Tipo CER/GAC/AID
- Località e zona mercato
- Cabina primaria
- Costituzione

### Step 2: Membri
- Aggiungi membri con categoria
- Tipologia (consumer/producer/prosumer)
- Flag impresa
- ESCo referente

### Step 3: Impianti (UP)
- Tech (PV/WIND/HYDRO)
- Potenza
- Data commissioning
- Eleggibilità TIP
- Po

### Step 4: Profili Orari
- Upload CSV 8760
- Preset (residenziale, ufficio, ecc.)
- Validazione

### Step 5: Incentivi
- Banda TIP
- Maggiorazione zonale
- ARERA, PZ
- PNRR

### Step 6: Riparto
- Metodo allocazione
- Policy redistribuzione

### Step 7: Finanza
- CAPEX/OPEX
- Contributi
- WACC, vita utile
- Calcola risultati

## Dashboard Risultati

Visualizza:
- KPI energetici (EC, autosufficienza, autoconsumo)
- KPI economici (TIP, ARERA, PZ totali)
- Contatori capacità
- Grafici mensili (produzione vs consumo)
- Grafici incentivi
- Tabella riparto membri
- CO₂ evitata

## Normativa Implementata

### TIP (Tariffa Incentivante Perequativa)
- Bande: <200 kW, 200-600 kW, >600 kW
- Maggiorazione zonale:
  - Nord: +1.0 c€/kWh
  - Centro: +0.4 c€/kWh
  - Sud: 0 c€/kWh
- Riduzione Po: energia × (P - Po)/P
- Fattore F per categorie (PF escluse)

### ARERA (Contributo Valorizzazione)
- ~1 c€/kWh su EACV
- Solo se stessa cabina primaria

### PZ (Prezzo Zonale)
- Default 10 c€/kWh
- Applicato su INJ

### Eleggibilità TIP
- Impianti ≥16/12/2021: sempre eleggibili
- Impianti ante: entro 24 mesi pre-costituzione CER

### PNRR
- Comuni <50k abitanti
- Cap imprese 45% (vs 55% standard)

### Cap Imprese
- Standard: max 55% TIP totale
- PNRR: max 45% TIP totale
- Eccedenza redistribuita pro-rata ai non-impresa

## Feature Flag

Per abilitare il modulo CER:

```env
VITE_CER_ENABLED=true
```

## Utilizzo

1. Nella home dell'app, clicca "+ Nuova CER"
2. Completa il wizard in 7 step
3. Il sistema calcola automaticamente risultati orari
4. Visualizza dashboard con KPI e grafici
5. Esporta report PDF (coming soon)

## Prossimi Sviluppi

- [ ] Completare step 3-7 del wizard
- [ ] Generazione PDF report CER
- [ ] Import/export profili CSV
- [ ] Analisi finanziaria avanzata (IRR, VAN, PBT)
- [ ] Integrazione con profili produzione esistenti
- [ ] Validazione SSP (Sistemi di Scambio sul Posto)
- [ ] Multi-anno (proiezioni 20 anni)
- [ ] Scenari con/senza PNRR

## Note Tecniche

- Calcolo base oraria (8760 ore/anno)
- RLS owner-based su tutte le tabelle
- Batch insert per performance (1000 record/batch)
- Supporto multi-array PV
- Profili preset per diverse tipologie utenza
- Validazione dati temporali e geografici
