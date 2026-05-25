# PV Planner PRO - Guida Screenshot Mobile

## 📸 Come Catturare Screenshot per Testing

### Setup

1. **Apri il progetto**
   ```bash
   npm run dev
   ```

2. **Apri Chrome DevTools**
   - Premi `F12`
   - Premi `Ctrl+Shift+M` (Windows) o `Cmd+Shift+M` (Mac)
   - Seleziona "Responsive" in alto a sinistra

3. **Imposta dimensioni**
   - Width: `390px` (iPhone 12 Pro)
   - Height: `844px`
   - DPR (Device Pixel Ratio): `3`

---

## 📱 Screenshot da Catturare

### 1. Login / Register
**Viewport**: 390x844px (iPhone 12 Pro)

**Path**: `/` (senza autenticazione)

**Screenshot necessari**:
- [ ] `01-login-mobile.png` - Form di login
- [ ] `02-register-mobile.png` - Form di registrazione
- [ ] `03-password-recovery-mobile.png` - Reset password

**Cosa verificare**:
- Form centrato
- Input touch-friendly (min 44px)
- Bottoni ben spaziati
- Logo visibile
- Nessun scroll orizzontale

---

### 2. Dashboard Clienti
**Path**: `/` (autenticato) → view 'customers'

**Screenshot necessari**:
- [ ] `04-customers-list-mobile.png` - Lista clienti
- [ ] `05-customer-card-mobile.png` - Card singolo cliente
- [ ] `06-mobile-bottom-nav.png` - Navigazione bottom

**Elementi da catturare**:
- MobileHeader (top 56px)
- Lista card verticale
- Azioni per cliente (Analisi, Preventivo, Stampe)
- MobileBottomNav (bottom 64px)
- FAB per "Nuovo Cliente" (bottom-right)

---

### 3. Form Nuovo Cliente
**Path**: Dashboard → "Nuovo Cliente"

**Screenshot necessari**:
- [ ] `07-customer-form-mobile.png` - Form completo
- [ ] `08-keyboard-visible-mobile.png` - Con tastiera aperta su input

**Cosa verificare**:
- Form a colonna singola
- Label chiare sopra input
- Input grandi e tappabili
- Bottoni Salva/Annulla visibili
- Auto-scroll su focus

---

### 4. Analisi - Page 1 (Dati Cliente)
**Path**: Dashboard → Cliente → "Nuova Analisi" → Page 1

**Screenshot necessari**:
- [ ] `09-page1-customer-data-mobile.png` - Form dati cliente
- [ ] `10-page1-map-mobile.png` - Mappa selezione indirizzo

**Elementi visibili**:
- MobileHeader con titolo "Dati Cliente"
- Form responsivo
- Mappa Leaflet touch-enabled
- MobileBottomNav con indicatore pagina 1 attivo

---

### 5. Analisi - Page 2 (Consumi)
**Path**: Analisi → Page 2

**Screenshot necessari**:
- [ ] `11-page2-consumption-mobile.png` - Form consumi
- [ ] `12-page2-profile-selector-mobile.png` - Selezione profilo

**Elementi da verificare**:
- Radio button/dropdown ben spaziati
- Grafici Recharts responsive
- Slider touch-friendly
- Indicatore pagina 2 attivo nel bottom nav

---

### 6. Analisi - Page 3 (Impianto)
**Path**: Analisi → Page 3

**Screenshot necessari**:
- [ ] `13-page3-pv-config-mobile.png` - Configurazione impianto
- [ ] `14-page3-advanced-shading-mobile.png` - Editor ombreggiamenti

**Elementi chiave**:
- Form array FV
- Mappa orientamento
- Toggle ottimizzatori
- Section collapsable

---

### 7. Analisi - Page 4 (Batteria)
**Path**: Analisi → Page 4

**Screenshot necessari**:
- [ ] `15-page4-battery-mobile.png` - Sistema di accumulo

**Verifica**:
- Toggle "Ha batteria"
- Input dimensionamento
- Card riassuntive

---

### 8. Analisi - Page 5 (Economia)
**Path**: Analisi → Page 5

**Screenshot necessari**:
- [ ] `16-page5-economics-mobile.png` - Parametri economici
- [ ] `17-page5-bonus-mobile.png` - Sezione bonus fiscali

**Elementi**:
- Input CAPEX
- Sezione bonus (accordion)
- Parametri avanzati collapsable

---

### 9. Analisi - Page 6 (Risultati)
**Path**: Analisi → Page 6 → Calcola

**Screenshot necessari**:
- [ ] `18-page6-loading-mobile.png` - Stato caricamento
- [ ] `19-page6-results-mobile.png` - KPI principali
- [ ] `20-page6-charts-mobile.png` - Grafici risultati

**Verifica**:
- Loading spinner
- KPI cards verticali
- Grafici Recharts responsive
- Bottone "Genera Report" prominente

---

### 10. PDF e Stampe
**Path**: Dashboard → Cliente → "Visualizza Preventivo"

**Screenshot necessari**:
- [ ] `21-pdf-preview-mobile.png` - Anteprima PDF
- [ ] `22-share-menu-mobile.png` - Menu condivisione nativo

**Note**:
- Su iOS: screenshot del share sheet nativo
- Su Android: screenshot del menu condivisione
- Fallback: bottone download PDF

---

### 11. Mobile Drawer
**Path**: Qualsiasi → Tap menu hamburger (top-left)

**Screenshot necessari**:
- [ ] `23-mobile-drawer-open.png` - Drawer menu aperto
- [ ] `24-mobile-drawer-backdrop.png` - Con backdrop visible

**Elementi**:
- Drawer slide-in da sinistra (280px)
- Backdrop semi-trasparente
- Menu items tappabili
- Bottone close (X) in alto a destra

---

### 12. FAB (Floating Action Button)
**Path**: Analisi → Qualsiasi pagina < 6

**Screenshot necessari**:
- [ ] `25-fab-visible.png` - FAB "Prossima pagina"
- [ ] `26-fab-disabled.png` - FAB disabilitato (form invalido)

**Posizione**:
- Bottom-right (16px da bordi)
- Sopra MobileBottomNav
- 56x56px, rotondo
- Shadow visibile

---

### 13. Mobile View Toggle (Desktop)
**Viewport**: Ripristina desktop (> 1024px)

**Screenshot necessari**:
- [ ] `27-view-toggle-desktop.png` - Layout desktop normale
- [ ] `28-view-toggle-mobile-sim.png` - Simulazione mobile (414px max-width)

**Elemento**:
- Toggle button bottom-left
- Desktop icon / Mobile icon
- Max-width 414px quando attivo
- Box shadow laterale

---

### 14. Profilo Utente
**Path**: Tap icona profilo (top-right mobile header)

**Screenshot necessari**:
- [ ] `29-user-profile-mobile.png` - Modal profilo
- [ ] `30-company-info-mobile.png` - Info azienda nel profilo

**Verifica**:
- Modal fullscreen mobile
- Form dati utente/azienda
- Bottone logout
- Bottone chiudi (X)

---

### 15. Offline Mode
**Path**: Qualsiasi → DevTools Network → Offline

**Screenshot necessari**:
- [ ] `31-offline-indicator.png` - Indicatore "Offline"
- [ ] `32-offline-form-working.png` - Form utilizzabile offline
- [ ] `33-sync-on-reconnect.png` - Sincronizzazione al ritorno online

**Come testare**:
1. DevTools → Network tab → Throttling → Offline
2. Naviga nell'app
3. Compila form
4. Ripristina Online
5. Verifica sincronizzazione

---

### 16. PWA Install Prompt
**Path**: Chrome → Menu → "Install app"

**Screenshot necessari**:
- [ ] `34-pwa-install-prompt-mobile.png` - Prompt installazione
- [ ] `35-pwa-installed-icon.png` - Icona app installata
- [ ] `36-pwa-standalone-mode.png` - App in modalità standalone

**Note iOS**:
- Safari → Share → "Add to Home Screen"
- Screenshot dell'icona su home screen
- Screenshot dell'app standalone (senza browser chrome)

---

## 🎨 Best Practices Screenshot

### Preparazione
1. **Pulisci dati di test**
   - Usa dati realistici ma non sensibili
   - Nome cliente: "Mario Rossi" o "Esempio SRL"
   - Email: example@domain.com

2. **Theme**
   - Cattura sia light che dark mode (se implementato)
   - Orario: 14:30 (evita 00:00 o orari strani)
   - Batteria: > 50%
   - Connessione: WiFi piena

3. **Dimensioni standard**
   - **iPhone 12 Pro**: 390x844 @ 3x
   - **iPhone 14 Pro Max**: 430x932 @ 3x
   - **Samsung Galaxy S20**: 360x800 @ 3x
   - **iPad Air**: 820x1180 @ 2x

### Cattura
1. **Chrome DevTools**
   ```
   F12 → Ctrl+Shift+M → Responsive
   Imposta dimensioni → Zoom 100%
   Ctrl+Shift+P → "Capture screenshot"
   ```

2. **Firefox Responsive Design Mode**
   ```
   Ctrl+Shift+M → Seleziona device
   Click icona camera (top-right)
   ```

3. **Dispositivo reale**
   - iOS: Volume Up + Power
   - Android: Volume Down + Power

### Post-Processing
1. **Naming Convention**
   ```
   [numero]-[nome-funzione]-mobile.png
   Esempio: 09-page1-customer-data-mobile.png
   ```

2. **Resize se necessario**
   - Max width: 800px (per documentazione)
   - Mantieni aspect ratio
   - Formato: PNG per UI, JPG per foto

3. **Annotation (opzionale)**
   - Usa tools come Skitch, Snagit
   - Evidenzia elementi chiave
   - Numera step se tutorial

---

## 📊 Lighthouse Screenshots

### Performance Audit
**Path**: Build production → Chrome DevTools → Lighthouse

**Screenshot necessari**:
- [ ] `lighthouse-mobile-performance.png` - Score Performance
- [ ] `lighthouse-mobile-accessibility.png` - Score Accessibility
- [ ] `lighthouse-mobile-best-practices.png` - Score Best Practices
- [ ] `lighthouse-mobile-seo.png` - Score SEO
- [ ] `lighthouse-mobile-pwa.png` - PWA Checklist

**Target Scores**:
- Performance: ≥ 85 (verde)
- Accessibility: ≥ 90 (verde)
- Best Practices: ≥ 90 (verde)
- SEO: ≥ 90 (verde)
- PWA: Tutte checkbox verdi

---

## 🎬 Video Demo (Opzionale)

### Screen Recording

**Windows**: Win + G (Xbox Game Bar)
**Mac**: Cmd + Shift + 5
**Chrome**: DevTools → Ctrl+Shift+P → "Record"

### Sequenze da registrare

1. **Onboarding completo** (2-3 min)
   - Login → Dashboard → Nuovo cliente → Analisi completa → Report

2. **Gestures e interazioni** (1 min)
   - Swipe navigation
   - Tap bottoni
   - Open/close drawer
   - FAB actions

3. **Offline to online** (30 sec)
   - Offline → Compila form → Online → Sync

4. **PWA install** (30 sec)
   - Install prompt → Add to home → Launch standalone

---

## 📦 Package Screenshots

### Organizzazione File

```
/screenshots/
  /mobile/
    /01-auth/
      01-login-mobile.png
      02-register-mobile.png
      03-password-recovery-mobile.png
    /02-dashboard/
      04-customers-list-mobile.png
      05-customer-card-mobile.png
      06-mobile-bottom-nav.png
    /03-analysis/
      /page1/
        09-page1-customer-data-mobile.png
        10-page1-map-mobile.png
      /page2/
        11-page2-consumption-mobile.png
        12-page2-profile-selector-mobile.png
      .../
    /04-pdf/
      21-pdf-preview-mobile.png
      22-share-menu-mobile.png
    /05-components/
      23-mobile-drawer-open.png
      25-fab-visible.png
      29-user-profile-mobile.png
    /06-pwa/
      34-pwa-install-prompt-mobile.png
      35-pwa-installed-icon.png
      36-pwa-standalone-mode.png
    /07-lighthouse/
      lighthouse-mobile-performance.png
      lighthouse-mobile-pwa.png
  /tablet/
    (opzionale)
  /desktop/
    27-view-toggle-desktop.png
    28-view-toggle-mobile-sim.png
```

---

## ✅ Checklist Finale

Prima di considerare gli screenshot completi:

### Funzionalità
- [ ] Tutte le 6 pagine analisi
- [ ] Dashboard clienti
- [ ] Form nuovo cliente
- [ ] PDF preview e sharing
- [ ] Mobile drawer
- [ ] FAB in azione
- [ ] Bottom navigation
- [ ] User profile

### Stati
- [ ] Loading states
- [ ] Empty states
- [ ] Error states
- [ ] Success messages
- [ ] Offline mode

### Dispositivi
- [ ] iPhone (390px)
- [ ] Android (360px)
- [ ] Large phone (414px)
- [ ] Tablet (768px)
- [ ] Desktop + toggle (1024px+)

### Lighthouse
- [ ] Performance score
- [ ] Accessibility score
- [ ] PWA installable
- [ ] All green checks

### PWA
- [ ] Install prompt
- [ ] Installed icon
- [ ] Standalone mode
- [ ] Service Worker active

---

## 🎯 Deliverables

### Per il Cliente
1. **PDF Report** con screenshot embedded
2. **Video demo** (2-3 min) delle funzionalità principali
3. **Lighthouse report** (file HTML)

### Per il Team
1. **Folder screenshots/** completo
2. **Comparison** before/after (opzionale)
3. **Device testing report** (Excel/sheets con checklist)

---

**Screenshot catturati con cura dimostrano la qualità del lavoro mobile-first!** 📸✨
