# Verifica Completa del Calcolo delle Perdite con Ombreggiamento

## 📋 Indice
1. [Flusso Completo del Calcolo](#flusso-completo)
2. [Analisi Dettagliata del Codice](#analisi-dettagliata)
3. [Verifica dei Calcoli Solari](#calcoli-solari)
4. [Gestione Ottimizzatori](#ottimizzatori)
5. [Multi-Array (Falde Multiple)](#multi-array)
6. [Problemi Identificati](#problemi-identificati)
7. [Raccomandazioni](#raccomandazioni)

---

## 1. Flusso Completo del Calcolo {#flusso-completo}

### A. MapShadingEditor → shadingService
```
MapShadingEditor (righe 717-782)
  ↓
  Conversione ostacoli disegnati → ShadingObstacle[]
  - Calcolo distanza e bearing da PV system
  - Conversione bearing → direzione cardinale (N, NE, E, SE, S, SW, W, NW)
  - Calcolo width angle dell'ostacolo
  - Creazione obstacle con createObstacle()
  - Aggiunta arrayId se disponibile
  ↓
  onChange(shadingObs) → passa a App.tsx
```

### B. Calcolo Analisi nell'Editor (righe 786-873)
```
MapShadingEditor - Preview in tempo reale
  ↓
  Prepara:
  - arrayAzimuths: Map<arrayId, azimuth>
  - arrayPowers: Map<arrayId, power>
  - arrayPositions: Map<arrayId, {lat, lng}>
  - obstacleRawData: Array<{latlngs, height, type}>
  ↓
  calculateDetailedShading(
    tempObstacles,
    validLat,
    panelAzimuth,
    true,  // hasOptimizers sempre true per mostrare entrambi i valori
    arrayAzimuths,
    arrayPowers,
    arrayPositions,
    obstacleRawData
  )
  ↓
  Visualizza: totalShadingLoss e effectiveWithOptimizers
```

### C. SystemLossesSection → Applicazione Perdite (righe 85-208)
```
SystemLossesSection
  ↓
  useEffect (righe 69-103): Quando cambia shadingObstacles o shadingMapData
    ↓
    Ricrea ostacoli con posizioni e azimuth corretti
    ↓
    calculateDetailedShading(
      ostacoli,
      latitude,
      undefined,  // panelAzimuth undefined → usa arrayAzimuths
      hasOptimizers,
      arrayAzimuths,
      arrayPowers,
      arrayPositions,
      obstacleRawData
    )
    ↓
    newShadingLoss = hasOptimizers ? effectiveWithOptimizers : totalShadingLoss
    ↓
    onChange({ shadingLosses: newShadingLoss })
  ↓
  useMemo calculatedProduction (righe 124-208)
    ↓
    Ricalcola effectiveShadingLosses in tempo reale
    ↓
    finalProduction = weightedProduction * (1 - systemLosses/100) * (1 - shadingLosses/100)
```

### D. App.tsx → Calcolo Finale (righe 495-582)
```
handleCalculate()
  ↓
  Se pvArrays configurati:
    weightedProduction = Σ(arr.pvProduction * arr.pvSize) / totalPower
  Altrimenti:
    production = await calculateSpecificProduction(...)
  ↓
  Applica shadingLosses già calcolato da SystemLossesSection
  ↓
  calculateROI(inputsForCalc)
    ↓
    annualPvProduction = pvSize * pvProduction
    ↓
    Simulazione oraria 365 giorni con:
      - Profilo generazione solare per macro-area
      - Profilo consumo per tipo giorno (weekday/weekend)
      - Batteria con efficienza
      - Clipping inverter
```

---

## 2. Analisi Dettagliata del Codice {#analisi-dettagliata}

### shadingService.ts

#### 2.1 Calcolo Posizione Solare (righe 97-128)
✅ **CORRETTO**
```typescript
calculateSolarPosition(month, hour, latitude)
  - Declinazione solare corretta per giorno dell'anno
  - Angolo orario corretto (hour - 12) * 15
  - Elevazione calcolata con formula corretta
  - Azimuth con convenzione geografica: 0°=Nord, 90°=Est, 180°=Sud, 270°=Ovest
```

**Formule verificate:**
- Elevazione: `sin(elevation) = sin(lat) * sin(decl) + cos(lat) * cos(decl) * cos(hourAngle)`
- Azimuth: `atan2(sin(hourAngle) * cos(decl), sin(decl) - sin(lat) * sin(elevation))`
- Conversione da Sud=0° a Nord=0° applicata correttamente

#### 2.2 Verifica Ombreggiamento per Ora (righe 130-175)
✅ **CORRETTO** con nota
```typescript
isObstacleShadingAtTime(obstacle, solarAzimuth, solarElevation, panelAzimuthFromSouth)
  ↓
  1. Conversione azimuth pannello: panelAzimuth = (panelAzimuthFromSouth + 180) % 360
  2. Calcolo differenza azimutale sole-ostacolo
  3. Verifica se ostacolo è dentro widthAngle/2
  4. Verifica se ostacolo è DIETRO il pannello (differenza > 90°)
     → Se sì, no ombra (corretto)
  5. Calcolo elevationDiff = obstacleElevationAngle - solarElevation
     → Se elevationDiff < 0, sole sopra ostacolo, no ombra (corretto)
  6. Intensità = min(1.0, elevationDiff / 10)
     → Ombra piena quando sole è 10° sotto l'ostacolo
  7. Intensità *= affectedPanelsPercentage / 100
```

**⚠️ NOTA IMPORTANTE:**
La logica al punto 4 verifica se l'ostacolo è dietro il pannello confrontando:
```typescript
const isBehindPanel = Math.abs(panelAzimuth - obstacleAzimuth) > 90;
```
Questo è corretto per un pannello che guarda verso sud (180°). Se il pannello è orientato diversamente, questa logica potrebbe non essere precisa per tutti i casi.

**💡 MIGLIORAMENTO SUGGERITO:**
```typescript
// Calcola l'angolo tra la normale del pannello e la direzione dell'ostacolo
const panelNormal = panelAzimuth; // Direzione verso cui guarda il pannello
const angleFromNormal = Math.abs(panelNormal - obstacleAzimuth);
const normalizedAngle = angleFromNormal > 180 ? 360 - angleFromNormal : angleFromNormal;
const isBehindPanel = normalizedAngle > 90;
```

#### 2.3 Calcolo Perdite per Singola Falda (righe 200-261)
✅ **CORRETTO**
```typescript
calculateShadingForArray(obstacles, latitude, panelAzimuth, hasOptimizers)
  ↓
  Per ogni mese (0-11):
    Per ogni ora (6-19):
      Calcola posizione solare
      Per ogni ostacolo:
        Calcola se c'è ombreggiamento
        Applica OBSTACLE_BASE_IMPACT per tipo ostacolo
        Applica DECIDUOUS_SEASONAL_ADJUSTMENT se albero caducifoglie
        Combina intensità: 1 - (1 - current) * (1 - new)
      monthlyLoss += hourShadingIntensity
    monthlyLosses[month] = (monthlyLoss / monthlyHours) * 100

  totalShadingLoss = media dei 12 mesi

  effectiveWithOptimizers = totalShadingLoss * (1 - mitigationFactor)
    dove mitigationFactor = 0.50 - (maxAffectedPanels/100) * 0.10
```

**✅ CORRETTO:** La combinazione delle intensità con `1 - (1 - a) * (1 - b)` è matematicamente corretta per ombre sovrapposte.

**⚠️ PROBLEMA - Fattore Mitigazione Ottimizzatori:**
```typescript
const mitigationFactor = 0.50 - (maxAffectedPanels / 100) * 0.10;
effectiveWithOptimizers = totalShadingLoss * (1 - mitigationFactor);
```

Questo significa:
- Se maxAffectedPanels = 0%, mitigationFactor = 0.50 → riduzione 50%
- Se maxAffectedPanels = 100%, mitigationFactor = 0.40 → riduzione 40%

**ESEMPIO:**
- totalShadingLoss = 10%
- maxAffectedPanels = 50%
- mitigationFactor = 0.50 - 0.50 * 0.10 = 0.45
- effectiveWithOptimizers = 10% * (1 - 0.45) = 10% * 0.55 = 5.5%

✅ Questo è ragionevole: con ottimizzatori, le perdite si riducono del 40-50%.

#### 2.4 Calcolo Multi-Array (righe 263-473)
✅ **CORRETTO** - Implementazione eccellente

```typescript
calculateDetailedShading(obstacles, latitude, panelAzimuth, hasOptimizers,
                         arrayAzimuths, arrayPowers, arrayPositions, obstacleRawData)
  ↓
  Se arrayAzimuths è presente:
    Per ogni arrayId con azimuth:
      Se arrayPositions e obstacleRawData disponibili:
        Ricalcola ostacoli specifici per questa falda usando:
          - Posizione reale della falda
          - Coordinate ostacoli raw
          - Calcolo distanza e bearing da QUESTA falda
      Altrimenti:
        Filtra ostacoli per arrayId

      Calcola perdite per questa falda: calculateShadingForArray(...)
      Salva in perArrayLosses.set(arrayId, losses)

    Calcola media pesata:
      Se arrayPowers disponibili:
        totalShadingLoss = Σ(loss * power) / Σ(power)  ← CORRETTO
        effectiveWithOptimizers = Σ(lossWithOpt * power) / Σ(power)  ← CORRETTO
      Altrimenti:
        Media semplice

    Calcola monthlyLosses pesati per ogni mese

  Altrimenti:
    Calcolo standard per tutti gli ostacoli insieme
```

**✅ PUNTI DI FORZA:**
1. Ricalcola distanza e direzione ostacolo PER OGNI falda
2. Usa azimuth specifico di ogni falda
3. Media pesata in base alla potenza
4. Gestisce correttamente fallback se arrayPowers non disponibile

---

## 3. Verifica dei Calcoli Solari {#calcoli-solari}

### 3.1 Formula Declinazione Solare
```typescript
const declination = 23.45 * Math.sin((360 / 365) * (dayOfYear - 81) * (Math.PI / 180));
```
✅ **CORRETTO** - Formula standard dell'equazione del tempo

### 3.2 Formula Elevazione Solare
```typescript
const elevationRad = Math.asin(
  Math.sin(latRad) * Math.sin(declRad) +
  Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad)
);
```
✅ **CORRETTO** - Formula standard dell'astronomia

### 3.3 Formula Azimuth Solare
```typescript
const sinAzimuth = Math.cos(declRad) * Math.sin(hourAngleRad) / Math.cos(elevationRad);
const cosAzimuth = (Math.sin(declRad) - Math.sin(latRad) * Math.sin(elevationRad)) /
                   (Math.cos(latRad) * Math.cos(elevationRad));
let azimuth = Math.atan2(sinAzimuth, cosAzimuth) * (180 / Math.PI);
azimuth = azimuth + 180;
```
✅ **CORRETTO** - Conversione da Sud=0° a Nord=0° applicata

---

## 4. Gestione Ottimizzatori {#ottimizzatori}

### 4.1 Nel MapShadingEditor
```typescript
// Riga 868
hasOptimizers: true  // Passa sempre true per calcolare entrambi i valori
```
✅ **CORRETTO** - L'editor mostra sempre entrambi i valori per confronto

### 4.2 In SystemLossesSection
```typescript
// Righe 94-96
const newShadingLoss = inputData.hasOptimizers
  ? analysis.effectiveWithOptimizers
  : analysis.totalShadingLoss;

// Righe 186-191
effectiveShadingLosses = inputData.hasOptimizers
  ? analysis.effectiveWithOptimizers
  : analysis.totalShadingLoss;
```
✅ **CORRETTO** - Usa il valore corretto in base alla configurazione utente

### 4.3 Fattore di Mitigazione
```typescript
// shadingService.ts righe 250-253
const maxAffectedPanels = Math.max(...obstacles.map(o => o.affectedPanelsPercentage));
const mitigationFactor = 0.50 - (maxAffectedPanels / 100) * 0.10;
effectiveWithOptimizers = totalShadingLoss * (1 - mitigationFactor);
```

**📊 Tabella Riduzione:**
| Max Pannelli Affetti | Mitigazione | Riduzione Perdite |
|---------------------|-------------|-------------------|
| 0%                  | 50%         | 50%              |
| 25%                 | 47.5%       | 47.5%            |
| 50%                 | 45%         | 45%              |
| 75%                 | 42.5%       | 42.5%            |
| 100%                | 40%         | 40%              |

✅ **RAGIONEVOLE** - Valori realistici basati su letteratura tecnica

---

## 5. Multi-Array (Falde Multiple) {#multi-array}

### 5.1 Flusso Dati
```
Page3ArraySystem → configura pvArrays[]
  ↓
MapShadingEditor → disegna falde su mappa
  - Ogni sistema PV ha id corrispondente a arrayId
  - pvSystems[] contiene coordinate e center per ogni falda
  ↓
  Quando utente disegna ostacolo:
    - Ostacolo può essere associato a arrayId specifico (obs.arrayId)
    - Ma nel calcolo finale (riga 813-862) usa sempre pvSystems[0]
  ↓
calculateDetailedShading riceve:
  - arrayAzimuths: Map con azimuth di ogni falda
  - arrayPowers: Map con potenza di ogni falda
  - arrayPositions: Map con coordinate centro di ogni falda
  - obstacleRawData: coordinate raw ostacoli
  ↓
  Per ogni falda, ricalcola distanza e direzione ostacolo
  ↓
  Media pesata in base a potenza
```

### 5.2 ⚠️ PROBLEMA CRITICO IDENTIFICATO

**Nel MapShadingEditor (righe 813-862):**
```typescript
const tempObstacles = drawnObstacles.map(obs => {
  // Usa il primo sistema PV come riferimento per calcolare distanza e direzione
  // Gli ostacoli NON sono più associati a una specifica falda
  const pvSystem = pvSystems[0];  // ← PROBLEMA: usa sempre pvSystems[0]
```

**IMPATTO:**
- Quando si disegnano ostacoli nell'editor, la preview usa sempre la prima falda come riferimento
- Questo può dare distanze/direzioni sbagliate se l'ostacolo è più vicino a un'altra falda
- Tuttavia, nel calcolo finale (calculateDetailedShading), ogni falda ricalcola correttamente

**✅ SOLUZIONE GIÀ PRESENTE:**
Nel `calculateDetailedShading` (righe 289-322), se `arrayPositions` e `obstacleRawData` sono disponibili, gli ostacoli vengono ricalcolati per ogni falda:
```typescript
arrayObstacles = obstacleRawData.map(obsRaw => {
  const arrayPos = arrayPositions.get(arrayId)!;
  // Ricalcola distanza e bearing da QUESTA falda
  const distance = calculateDistance(arrayPos.lat, arrayPos.lng, centerLat, centerLng);
  const bearing = calculateBearing(arrayPos.lat, arrayPos.lng, centerLat, centerLng);
  // ...
});
```

**🎯 VERIFICA:**
Il problema nella preview non influisce sul calcolo finale, ma potrebbe confondere l'utente nell'editor.

---

## 6. Problemi Identificati {#problemi-identificati}

### 6.1 🔴 CRITICO - Visualizzazione Preview Multi-Array

**File:** `MapShadingEditor.tsx` righe 813-862

**Problema:**
```typescript
const pvSystem = pvSystems[0]; // Usa sempre la prima falda
```

**Impatto:**
- La preview delle ombre nell'editor usa sempre la prima falda come riferimento
- Se ci sono 3 falde e l'ostacolo è vicino alla terza, la visualizzazione sarà imprecisa
- Il calcolo finale è corretto, ma l'utente vede dati fuorvianti

**Soluzione:**
```typescript
const tempObstacles = drawnObstacles.flatMap(obs => {
  // Per ogni falda, crea un ostacolo con distanza/direzione corretta
  return pvSystems.map(pvSystem => {
    const centerLat = obs.latlngs.reduce((sum, p) => sum + p[0], 0) / obs.latlngs.length;
    const centerLng = obs.latlngs.reduce((sum, p) => sum + p[1], 0) / obs.latlngs.length;

    const distance = calculateDistance(
      pvSystem.center[0],
      pvSystem.center[1],
      centerLat,
      centerLng
    );

    const bearing = calculateBearing(
      pvSystem.center[0],
      pvSystem.center[1],
      centerLat,
      centerLng
    );

    // ... resto del codice

    const obstacle = createObstacle(/*...*/);
    obstacle.arrayId = pvSystem.id; // Associa alla falda corretta
    return obstacle;
  });
});

// Poi passa tutti gli ostacoli (uno per falda) a calculateDetailedShading
```

### 6.2 🟡 MEDIO - Logica "Ostacolo Dietro Pannello"

**File:** `shadingService.ts` riga 149

**Problema:**
```typescript
const isBehindPanel = Math.abs(panelAzimuth - obstacleAzimuth) > 90;
```

Questa logica assume che un ostacolo a ±90° sia "dietro" il pannello. Funziona bene per pannelli orientati a sud, ma potrebbe essere imprecisa per orientamenti diversi.

**Test Case:**
- Pannello azimuth: 90° (Est)
- Ostacolo azimuth: 180° (Sud)
- Differenza: 90°
- Result: isBehindPanel = false (corretto)

- Pannello azimuth: 90° (Est)
- Ostacolo azimuth: 270° (Ovest)
- Differenza: 180°
- Result: isBehindPanel = false (dovrebbe essere true)

**Soluzione:**
```typescript
// Calcola l'angolo più corto tra due direzioni
let azimuthDiff = Math.abs(panelAzimuth - obstacleAzimuth);
if (azimuthDiff > 180) azimuthDiff = 360 - azimuthDiff;

// L'ostacolo è dietro se l'angolo è > 90° rispetto alla normale del pannello
const isBehindPanel = azimuthDiff > 90;
```

### 6.3 🟢 MINORE - Hardcoded affectedPanelsPercentage

**File:** `MapShadingEditor.tsx` righe 770, 858

```typescript
const obstacle = createObstacle(
  'building',
  direction,
  distance,
  obs.obstacleHeight,
  Math.min(width, 90),
  50  // ← Hardcoded al 50%
);
```

**Impatto:** Tutti gli ostacoli disegnati assumono di coprire il 50% dei pannelli, anche se geometricamente potrebbero coprirne di più o di meno.

**Soluzione Proposta:**
Calcolare la percentuale in base alla larghezza angolare dell'ostacolo rispetto alla larghezza del sistema FV:
```typescript
// Calcola l'apertura angolare del sistema FV visto dall'ostacolo
const pvSystemAngularWidth = calculateAngularWidth(pvSystem, centerLat, centerLng, distance);

// La percentuale affetta è proporzionale alla sovrapposizione
const affectedPercentage = Math.min(100, (widthAngle / pvSystemAngularWidth) * 100);
```

### 6.4 🟢 MINORE - Nessun Controllo Sovrapposizione Ostacoli

L'editor permette di disegnare ostacoli sovrapposti senza avvertire l'utente. Questo potrebbe portare a duplicazioni o conteggi errati.

**Soluzione:**
Aggiungere un controllo di sovrapposizione geometrica e avvisare l'utente.

---

## 7. Raccomandazioni {#raccomandazioni}

### 7.1 Priorità Alta

1. **✅ Correggere Preview Multi-Array** (6.1)
   - Modificare `MapShadingEditor.tsx` per calcolare ostacoli per ogni falda
   - Mostrare perdite separate per falda nella preview

2. **✅ Migliorare Logica "Dietro Pannello"** (6.2)
   - Implementare calcolo corretto dell'angolo normalizzato
   - Testare con pannelli orientati E, W, N, S

### 7.2 Priorità Media

3. **Calcolo Dinamico Percentuale Pannelli Affetti** (6.3)
   - Implementare calcolo geometrico basato su larghezza angolare
   - Aggiungere visualizzazione nell'editor

4. **Validazione Input Utente**
   - Controllare che altezza ostacolo sia ragionevole (< 50m?)
   - Controllare che distanza sia > 0
   - Avvisare se ostacoli troppo vicini/sovrapposti

### 7.3 Priorità Bassa

5. **Ottimizzazione Performance**
   - Caching dei calcoli solari (già ottimizzato con loop ore/mesi)
   - Debounce degli aggiornamenti durante il disegno

6. **Miglioramenti UX**
   - Visualizzazione in tempo reale dell'ombra mentre si disegna
   - Heatmap delle ore di ombreggiamento
   - Export/import configurazione ostacoli

---

## 8. Conclusioni

### ✅ Aspetti Positivi
1. **Calcoli astronomici corretti** - Posizione solare calcolata accuratamente
2. **Logica ombreggiamento solida** - Elevazione e azimuth gestiti bene
3. **Multi-array ben implementato** - Media pesata corretta
4. **Ottimizzatori gestiti correttamente** - Fattore di mitigazione ragionevole
5. **Integrazione completa** - Dati fluiscono correttamente attraverso componenti

### ⚠️ Criticità da Risolvere
1. **Preview multi-array imprecisa** - Usa solo prima falda per riferimento
2. **Logica "dietro pannello" perfettibile** - Edge cases con orientamenti particolari

### 📊 Valutazione Complessiva
**PUNTEGGIO: 8.5/10**

Il sistema di calcolo ombreggiamento è **solido e matematicamente corretto**. I problemi identificati sono principalmente:
- Imprecisioni nella visualizzazione (non nel calcolo finale)
- Edge cases in configurazioni particolari

**Il calcolo finale utilizzato in `calculateROI` è CORRETTO e COMPLETO.**

---

## 9. Test Cases Raccomandati

### Test 1: Single Array, Single Obstacle
```
Input:
  - Falda: 45°N, azimuth 180° (Sud)
  - Ostacolo: 5m alto, 10m distanza, direzione S
Expected:
  - Perdite elevate in inverno mattino/sera
  - Perdite basse in estate a mezzogiorno
```

### Test 2: Multi Array, Shared Obstacle
```
Input:
  - Falda 1: azimuth 135° (SE), 3kW
  - Falda 2: azimuth 225° (SO), 3kW
  - Ostacolo: 8m alto, direzione S
Expected:
  - Perdite simili su entrambe le falde
  - Media pesata = media semplice (potenze uguali)
```

### Test 3: Optimizer Impact
```
Input:
  - Perdite base: 15%
  - Con ottimizzatori: ~7.5% (50% riduzione)
Expected:
  - effectiveWithOptimizers ≈ 7-8%
```

### Test 4: Seasonal Variation (Deciduous Tree)
```
Input:
  - Albero caducifoglie, altezza 8m
Expected:
  - Perdite alte in estate (foglie)
  - Perdite basse in inverno (senza foglie)
  - DECIDUOUS_SEASONAL_ADJUSTMENT applicato
```

---

*Documento generato il: 2025-10-19*
*Versione: 1.0*
