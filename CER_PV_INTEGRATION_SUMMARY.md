# Integrazione Calcolo PV nel Modulo CER

## ✅ Funzionalità Implementate

### 1. **Servizio Calcolo Produzione FV 8760h**
**File:** `src/cer/services/pvProductionCER.ts`

- Calcolo automatico della produzione oraria fotovoltaica per membri CER
- Riutilizza servizi esistenti:
  - `productionAdapter.ts` per generazione profili orari
  - `pvgisService.ts` per dati PVGIS
  - `consumptionProfileService.ts` per profili solari zonali
- Funzioni principali:
  - `calculateMemberPVProduction()`: calcolo completo con PVGIS
  - `generateFlatProductionProfile()`: profilo semplificato per test

### 2. **Profili di Consumo da Letteratura**
**File:** `src/cer/services/loadProfilePresets.ts` (già esistente)

Profili 8760h già implementati per:
- ✅ Residenziale (con stagionalità e weekend)
- ✅ Condominio
- ✅ Ufficio (con riduzione weekend)
- ✅ Scuola (con chiusura estiva)
- ✅ Commerciale
- ✅ Industriale
- ✅ Generico (piatto o con orari personalizzati)

### 3. **Database - Nuovi Campi per Unità FV**
**Migration:** `supabase/migrations/20251104120000_add_cer_unit_pv_parameters.sql`

Campi aggiunti alla tabella `cer_unit`:
- `tilt` (inclinazione, default 30°)
- `azimuth` (orientamento, default 180° = SUD)
- `latitude` (coordinate geografiche)
- `longitude` (coordinate geografiche)
- `system_losses` (perdite di sistema, default 14%)
- `shading_losses` (perdite ombreggiamento, default 0%)
- `province` (codice provincia per profilo solare)

### 4. **Types Aggiornati**
**File:** `src/cer/types.ts`

Interfacce aggiornate:
- `CERUnit`: aggiunti campi FV
- `UnitHourlyData`: aggiunti campi FV per calcolo

### 5. **UI - Step 3 Wizard (Configurazione Impianti)**
**File:** `src/cer/components/CERWizardStep3.tsx`

Nuovo form con campi:
- ✅ Inclinazione Pannelli (0-90°, default 30°)
- ✅ Orientamento/Azimuth (0-360°, default 180° SUD)
- ✅ Perdite di Sistema (%, default 14%)
- ✅ Perdite Ombreggiamento (%, default 0%)
- ✅ Codice Provincia (es. RM, MI)
- ✅ Latitudine/Longitudine (per PVGIS)

### 6. **Calcolo Automatico Profili FV - Step 4**
**File:** `src/cer/components/CERWizardStep4.tsx`

- ✅ Generazione automatica profili PV usando parametri dell'unità
- ✅ Fallback a parametri di progetto se non specificati
- ✅ Log dettagliato: kWp → MWh/anno → kWh/kWp
- ✅ Utilizzo coordinate specifiche per ogni impianto

## 🔄 Flusso Operativo Completo

### Creazione Nuovo Progetto CER:

1. **Step 1**: Configura dati generali CER (tipo, provincia, comune)
2. **Step 2**: Aggiungi membri (consumer/producer/prosumer)
3. **Step 3**: Per ogni produttore/prosumer:
   - Crea impianto FV
   - Specifica potenza (kWp)
   - **NUOVO**: Configura parametri tecnici FV (tilt, azimuth, perdite, coordinate)
4. **Step 4**: Genera profili orari:
   - **Membri consumer**: scegli profilo di carico da libreria
   - **Unità FV**: genera automaticamente profilo produzione 8760h
     - Sistema usa parametri configurati nello Step 3
     - Calcolo PVGIS automatico con coordinate
5. **Step 5**: Configura incentivi (TIP, ARERA, PZ)
6. **Step 6**: Imposta regole allocazione
7. **Step 7**: Revisiona e salva progetto

## 📊 Calcolo Energia Condivisa

Il motore CER (`src/cer/services/engine.ts`) già implementato calcola:
- Energia condivisa oraria: `EC[h] = min(Produzione_tot[h], Consumo_tot[h])`
- Energia eccedente: `Surplus[h] = max(Produzione_tot[h] - Consumo_tot[h], 0)`
- Incentivi:
  - TIP sulla quota incentivabile
  - Corrispettivo ARERA
  - Ricavi PZ su eccedenze

## 🎯 Caratteristiche Tecniche

### Calcolo Produzione FV:
- ✅ Dati PVGIS reali tramite API
- ✅ Profili solari zonali (Nord/Centro/Sud Italia)
- ✅ Considerazione perdite sistema e ombreggiamento
- ✅ Array 8760 valori orari (kWh)

### Profili di Consumo:
- ✅ Pattern orari giornalieri
- ✅ Variazioni stagionali (inverno/estate)
- ✅ Differenziazione weekend/feriali
- ✅ Normalizzazione automatica su consumo annuo

### Integrazione:
- ✅ Nessuna modifica a codice esistente (solo estensioni)
- ✅ Compatibile con funzionalità attuali
- ✅ Reuso massimo servizi esistenti
- ✅ Migration database non distruttiva (solo ADD COLUMN)

## 🚀 Setup Completato

✅ **Migration database applicata con successo!**
   - Tabella `cer_unit` aggiornata con 7 nuove colonne
   - Valori di default configurati correttamente:
     - `tilt` = 30°
     - `azimuth` = 180° (SUD)
     - `system_losses` = 14%
     - `shading_losses` = 0%

✅ **Build progetto completato senza errori!**

✅ **Pronto per l'uso!**
   - Vai alla sezione CER nell'app
   - Crea un nuovo progetto CER
   - Segui il wizard per testare tutte le nuove funzionalità

## 📝 Note Importanti

- ⚠️ Coordinate GPS sono opzionali ma **raccomandate** per calcolo PVGIS accurato
- ⚠️ Se non specificate, usa fallback a coordinate progetto
- ✅ Tutti i parametri FV hanno valori di default sensati
- ✅ Il wizard mostra messaggi di aiuto per ogni campo
- ✅ Il calcolo è **asincrono** per non bloccare l'interfaccia

## 🔮 Possibili Estensioni Future

- [ ] Selettore località con mappa interattiva
- [ ] Import coordinate da indirizzo (geocoding)
- [ ] Preview produzione stimata già nello Step 3
- [ ] Ottimizzatore automatico tilt/azimuth
- [ ] Multi-anno con degrado pannelli
- [ ] Export dati orari in CSV/Excel
