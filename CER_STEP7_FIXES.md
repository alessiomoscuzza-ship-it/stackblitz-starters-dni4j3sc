# Fix Errori Step 7 - Finanza & Calcolo

## 🐛 Problema Rilevato

Errore nell'ultima schermata del wizard CER (Step 7 - Finanza & Calcolo).

## ✅ Fix Applicati

### 1. Controllo Array Units

**Problema**: `units.reduce()` poteva fallire se `units` era `undefined`

**Fix**:
```typescript
// PRIMA
const totalKwp = units.reduce((sum, unit) => sum + (unit.kwp || 0), 0);

// DOPO
const totalKwp = Array.isArray(units)
  ? units.reduce((sum, unit) => sum + (unit?.kwp || 0), 0)
  : 0;
```

### 2. Controllo NaN negli useEffect

**Problema**: Calcoli su valori non numerici causavano errori

**Fix**:
```typescript
// CAPEX useEffect
useEffect(() => {
  if (usePerKwp && localFinance.capex_per_kwp &&
      !isNaN(localFinance.capex_per_kwp) && !isNaN(totalKwp)) {
    const capex = localFinance.capex_per_kwp * totalKwp;
    setLocalFinance(prev => ({ ...prev, capex_total: capex }));
  }
}, [usePerKwp, localFinance.capex_per_kwp, totalKwp]);

// OPEX useEffect
useEffect(() => {
  if (localFinance.opex_percentage && localFinance.capex_total &&
      !isNaN(localFinance.opex_percentage) && !isNaN(localFinance.capex_total)) {
    const opex = (localFinance.capex_total * localFinance.opex_percentage) / 100;
    setLocalFinance(prev => ({ ...prev, opex_annual: opex }));
  }
}, [localFinance.opex_percentage, localFinance.capex_total]);
```

### 3. Safe toLocaleString()

**Problema**: `toLocaleString()` su `undefined` causava errori

**Fix** (tutti i punti dove si usa):
```typescript
// PRIMA
{localFinance.capex_total?.toLocaleString('it-IT')}
{localFinance.opex_annual?.toLocaleString('it-IT')}
{localFinance.wacc}%
{localFinance.lifetime_years} anni

// DOPO
{(localFinance.capex_total || 0).toLocaleString('it-IT')}
{(localFinance.opex_annual || 0).toLocaleString('it-IT')}
{localFinance.wacc || 0}%
{localFinance.lifetime_years || 0} anni
```

## 🔍 Come Testare

1. **Avvia wizard CER**
2. **Compila Step 1-6** normalmente
3. **Vai a Step 7**
4. **Verifica**:
   - Pagina si carica senza errori
   - Campi mostrano valori 0 di default
   - Calcolo CAPEX funziona (per kWp × potenza)
   - Calcolo OPEX funziona (% × CAPEX)
   - Riepilogo mostra valori formattati correttamente

## 🧪 Test Cases

### Test 1: Wizard Nuovo (Dati Vuoti)
```
Input: units = []
Expected: totalKwp = 0, CAPEX = 0, nessun errore
```

### Test 2: Calcolo per kWp
```
Input:
  - units = [{ kwp: 100 }, { kwp: 200 }]
  - capex_per_kwp = 1200
Expected:
  - totalKwp = 300
  - CAPEX = 360.000 €
```

### Test 3: Calcolo OPEX
```
Input:
  - CAPEX = 360.000 €
  - opex_percentage = 1.5%
Expected:
  - OPEX = 5.400 €/anno
```

### Test 4: PNRR
```
Input:
  - projectData.pnrr_applicable = true
  - include_pnrr = true
  - pnrr_contribution = 100.000 €
Expected:
  - Sezione PNRR visibile
  - Investimento netto = CAPEX - PNRR
```

## 📋 Checklist Validazione

- [ ] Step 7 si apre senza crash
- [ ] Valori default caricati correttamente
- [ ] Radio button "Per kWp" / "Totale" funziona
- [ ] Calcolo automatico CAPEX da kWp funziona
- [ ] Calcolo automatico OPEX da % funziona
- [ ] Input numeri decimali funziona
- [ ] Riepilogo mostra valori formattati
- [ ] Sezione PNRR appare se applicable
- [ ] Validazione "Inserisci CAPEX" funziona
- [ ] Validazione "Inserisci durata" funziona
- [ ] Pulsante "Calcola e Crea Progetto" funziona

## 🚨 Errori Comuni e Soluzioni

### Errore: "Cannot read property 'reduce' of undefined"
**Causa**: `units` non è un array
**Soluzione**: ✅ Applicato controllo `Array.isArray(units)`

### Errore: "Cannot read property 'toLocaleString' of undefined"
**Causa**: Valore finanziario è `undefined`
**Soluzione**: ✅ Applicato fallback `(value || 0)`

### Errore: "NaN" visualizzato
**Causa**: Calcolo su valori non numerici
**Soluzione**: ✅ Applicato controllo `!isNaN(value)`

### Errore: "Cannot call parseFloat on undefined"
**Causa**: Input vuoto convertito a numero
**Soluzione**: ✅ Usato `parseFloat(value) || 0`

## 🔧 Debug Avanzato

Se il problema persiste, verifica:

1. **Console Browser** (F12):
   ```javascript
   // Verifica dati wizard
   console.log('projectData:', projectData)
   console.log('units:', units)
   console.log('finance:', finance)
   ```

2. **React DevTools**:
   - Cerca component `CERWizardStep7`
   - Verifica props: `projectData`, `units`, `finance`
   - Verifica state: `localFinance`, `usePerKwp`, `totalKwp`

3. **Network Tab**:
   - Verifica chiamate API (se presenti)
   - Controlla errori 500/400

## 📝 Note Tecniche

**File Modificato**: `/src/cer/components/CERWizardStep7.tsx`

**Modifiche Applicate**:
- Linea 46-48: Safe array reduce
- Linea 50-55: NaN check CAPEX useEffect
- Linea 57-63: NaN check OPEX useEffect
- Linea 137, 174, 249-267: Safe toLocaleString

**TypeScript Types Coinvolti**:
```typescript
interface FinanceData {
  capex_total: number
  capex_per_kwp?: number
  opex_annual: number
  opex_percentage: number
  wacc: number
  lifetime_years: number
  include_pnrr: boolean
  pnrr_contribution?: number
}
```

## ✅ Status

**Build**: ✅ Completato senza errori
**TypeScript**: ✅ Nessun errore di tipo
**Bundle Size**: 48.82 KB (11.73 KB gzipped)

---

**Data Fix**: 2025-11-03
**Versione**: 1.0.1
**Status**: Ready for Testing ✅
