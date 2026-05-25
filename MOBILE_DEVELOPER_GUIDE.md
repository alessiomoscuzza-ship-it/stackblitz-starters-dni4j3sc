# PV Planner PRO - Guida Sviluppatore Mobile-First

## 🎯 Quick Start

### Testare la versione mobile

1. **Desktop Browser con DevTools**
   ```bash
   npm run dev
   # Apri http://localhost:3000
   # Premi F12 → Toggle Device Toolbar (Ctrl+Shift+M)
   # Seleziona iPhone 12 Pro o Galaxy S20
   ```

2. **Mobile View Toggle**
   - Guarda in basso a sinistra
   - Click sul bottone Mobile/Desktop
   - Il layout si adatta automaticamente a 414px

3. **Testing su dispositivo reale**
   ```bash
   npm run dev -- --host
   # Connetti il telefono alla stessa rete WiFi
   # Naviga a http://[TUO-IP]:3000
   ```

---

## 📱 Architettura Mobile-First

### Hook Personalizzati

#### `useDeviceLayout()`
Rileva tipo dispositivo e orientamento:

```typescript
import { useDeviceLayout } from './hooks/useDeviceLayout';

function MyComponent() {
  const { isMobile, isTablet, isDesktop, width, orientation } = useDeviceLayout();

  return (
    <div>
      {isMobile ? <MobileLayout /> : <DesktopLayout />}
    </div>
  );
}
```

**Ritorna:**
- `type`: 'mobile' | 'tablet' | 'desktop'
- `isMobile`, `isTablet`, `isDesktop`: boolean
- `orientation`: 'portrait' | 'landscape'
- `width`, `height`: dimensioni viewport
- `isTouchDevice`: supporto touch

#### `useAutosave()`
Salvataggio automatico con debounce:

```typescript
import { useAutosave } from './hooks/useAutosave';

function EditForm({ data }) {
  useAutosave(data, {
    delay: 2000, // ms
    enabled: true,
    onSave: async () => {
      await saveToSupabase(data);
    }
  });
}
```

#### `useKeyboardVisible()`
Rileva tastiera mobile e auto-scroll:

```typescript
import { useKeyboardVisible } from './hooks/useKeyboardVisible';

function FormPage() {
  const isKeyboardVisible = useKeyboardVisible();

  return (
    <div className={isKeyboardVisible ? 'keyboard-open' : ''}>
      {/* Il componente scrolla automaticamente il campo attivo */}
    </div>
  );
}
```

---

## 🎨 CSS Mobile-First

### Filosofia
Scrivi CSS partendo da mobile, poi estendi con media query:

```css
/* ❌ SBAGLIATO - Desktop First */
.card {
  padding: 2rem; /* Desktop
}
@media (max-width: 768px) {
  .card { padding: 1rem; } /* Mobile */
}

/* ✅ CORRETTO - Mobile First */
.card {
  padding: 1rem; /* Mobile */
}
@media (min-width: 768px) {
  .card { padding: 2rem; } /* Desktop */
}
```

### Breakpoints Standard

```css
/* Mobile: default (< 768px) */
/* Nessuna media query necessaria */

/* Tablet: 768px - 1024px */
@media (min-width: 768px) { }

/* Desktop: > 1024px */
@media (min-width: 1024px) { }
```

### Variabili CSS Disponibili

```css
:root {
  --mobile-header-height: 56px;
  --mobile-bottom-nav-height: 64px;
  --desktop-sidebar-width: 280px;
  --spacing-unit: 8px;
  --touch-target-min: 44px;
  --border-radius-sm: 8px;
  --border-radius-md: 12px;
  --border-radius-lg: 16px;
}
```

### Classi Utility

```html
<!-- Padding responsivo -->
<div class="p-4 md:p-6 lg:p-8">...</div>

<!-- Spacing responsivo -->
<div class="space-y-4 md:space-y-6 lg:space-y-8">...</div>

<!-- Grid responsivo -->
<div class="grid-responsive">
  <!-- 1 col mobile, 2 col tablet, 3 col desktop -->
</div>

<!-- Mobile only -->
<div class="block md:hidden">Solo mobile</div>

<!-- Desktop only -->
<div class="hidden md:block">Solo desktop</div>
```

---

## 🧩 Componenti Mobile

### MobileHeader
Header compatto con menu hamburger:

```tsx
<MobileHeader
  user={user}
  title="Titolo Pagina"
  onMenuClick={() => setShowMenu(true)}
/>
```

### MobileBottomNav
Navigazione bottom:

```tsx
const items = [
  { id: '1', label: 'Home', icon: <HomeIcon /> },
  { id: '2', label: 'Progetti', icon: <ProjectIcon />, badge: 3 },
];

<MobileBottomNav
  currentView={activeView}
  onNavigate={setActiveView}
  items={items}
/>
```

### FAB (Floating Action Button)
Bottone principale fluttuante:

```tsx
<FAB
  icon={<PlusIcon />}
  label="Aggiungi"
  onClick={handleAdd}
  variant="primary" // o "secondary"
  disabled={false}
/>
```

### MobileDrawer
Menu laterale scorrevole:

```tsx
<MobileDrawer
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  position="left" // o "right"
>
  <MenuContent />
</MobileDrawer>
```

---

## 📄 Creare Pagine Responsive

### Template Base

```tsx
import { useDeviceLayout } from '../hooks/useDeviceLayout';

function MyPage() {
  const { isMobile } = useDeviceLayout();

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-6">
      <h2 className="text-xl md:text-2xl font-bold">Titolo</h2>

      {/* Grid responsive */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>Campo 1</div>
        <div>Campo 2</div>
      </div>

      {/* Conditional rendering */}
      {isMobile ? (
        <MobileSpecificComponent />
      ) : (
        <DesktopComponent />
      )}
    </div>
  );
}
```

### Form Touch-Friendly

```tsx
function FormInput() {
  return (
    <div className="form-section">
      <label htmlFor="name">
        Nome *
      </label>
      <input
        id="name"
        type="text"
        className="w-full"
        // Font 16px+ previene zoom iOS
        style={{ fontSize: '16px' }}
        // Tastiera ottimizzata
        inputMode="text"
        autoComplete="name"
      />
    </div>
  );
}
```

**Tipi di tastiera mobile:**
```tsx
<input type="email" inputMode="email" />
<input type="tel" inputMode="tel" />
<input type="number" inputMode="numeric" />
<input type="url" inputMode="url" />
```

---

## ⚡ Performance

### Lazy Loading

Usa `React.lazy()` per componenti pesanti:

```tsx
import { lazy, Suspense } from 'react';
import LoadingSpinner from './LoadingSpinner';

const HeavyComponent = lazy(() => import('./HeavyComponent'));

function App() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <HeavyComponent />
    </Suspense>
  );
}
```

### Code Splitting

Vite fa code splitting automatico per import dinamici:

```tsx
// Carica solo quando necessario
const loadDashboard = () => import('./Dashboard');

button.onClick = async () => {
  const Dashboard = await loadDashboard();
  render(<Dashboard.default />);
};
```

---

## 🌐 PWA e Offline

### Service Worker

Già configurato in `public/sw.js`. Strategie:

1. **Cache First**: Asset statici (CSS, JS, immagini)
2. **Network First**: Dati API (con fallback cache)

### Manifest

Configurato in `public/manifest.json`:
- Nome app
- Icone (192x192, 512x512)
- Colori tema
- Display mode: standalone

### Web Share API

Condividi PDF nativamente:

```tsx
async function sharePDF(pdfBlob: Blob, title: string) {
  if (navigator.share) {
    // Native share su mobile
    const file = new File([pdfBlob], `${title}.pdf`, { type: 'application/pdf' });
    await navigator.share({
      title,
      files: [file]
    });
  } else {
    // Fallback download
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title}.pdf`;
    a.click();
  }
}
```

---

## 💾 Autosave con Supabase

### Pattern Standard

```tsx
import { useAutosave } from './hooks/useAutosave';
import { quotesService } from './services/quotesService';

function QuoteEditor({ quoteId, data, onChange }) {
  // Autosave automatico
  useAutosave(data, {
    delay: 2000,
    enabled: !!quoteId,
    onSave: async () => {
      await quotesService.updateQuote(quoteId, data);
    }
  });

  return <form>...</form>;
}
```

### Indicatore Salvataggio

```tsx
const [saveStatus, setSaveStatus] = useState('saved');

useAutosave(data, {
  onSave: async () => {
    setSaveStatus('saving');
    await save();
    setSaveStatus('saved');
  }
});

return (
  <div>
    {saveStatus === 'saving' && '💾 Salvataggio...'}
    {saveStatus === 'saved' && '✅ Salvato'}
  </div>
);
```

---

## 🧪 Testing

### Test Responsiveness

```bash
# DevTools Devices
- iPhone 12 Pro (390x844)
- iPhone 14 Pro Max (430x932)
- Samsung Galaxy S20 (360x800)
- iPad Air (820x1180)

# Custom Viewport
Imposta larghezza a: 360px, 375px, 390px, 414px
```

### Checklist Pre-Deploy

- [ ] Zero scroll orizzontale da 360px a 414px
- [ ] Tutti i bottoni ≥ 44x44px
- [ ] Font-size ≥ 16px ovunque
- [ ] Tastiera non copre input
- [ ] Transizioni smooth (no jank)
- [ ] PDF condivisibili
- [ ] Service Worker attivo
- [ ] Manifest valido
- [ ] Build senza errori
- [ ] Lighthouse score ≥ 85

### Lighthouse Audit

```bash
# Build production
npm run build

# Serve production build
npm run preview

# Apri Chrome DevTools
# Lighthouse → Mobile → Generate Report

# Target Scores:
# Performance: ≥ 85
# Accessibility: ≥ 90
# Best Practices: ≥ 90
# SEO: ≥ 90
```

---

## 🐛 Debugging Mobile

### Console Remoto

1. **Chrome DevTools**
   ```
   chrome://inspect
   → Discover USB devices
   → Inspect
   ```

2. **Safari Web Inspector** (iOS)
   ```
   Safari → Develop → [Device Name] → [Page]
   ```

### Common Issues

**Problema**: Input nascosto da tastiera
```tsx
// Usa useKeyboardVisible hook
const isKeyboardVisible = useKeyboardVisible();
// Auto-scroll già implementato
```

**Problema**: Touch gestures non funzionano
```css
/* Abilita touch */
.interactive {
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
```

**Problema**: Zoom indesiderato iOS
```html
<!-- In index.html -->
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes">

<!-- Oppure font-size ≥ 16px -->
<input style="font-size: 16px;" />
```

**Problema**: Service Worker non aggiorna
```js
// In sw.js, cambia CACHE_NAME
const CACHE_NAME = 'pv-planner-pro-v2'; // Incrementa versione
```

---

## 📚 Risorse

### Documentazione
- React: https://react.dev
- Vite: https://vitejs.dev
- Supabase: https://supabase.com/docs
- Web APIs: https://developer.mozilla.org

### Tools
- Chrome DevTools Mobile: F12 → Ctrl+Shift+M
- Lighthouse: DevTools → Lighthouse
- Mobile Simulator: https://www.responsinator.com

### Best Practices
- Google Mobile-First: https://developers.google.com/search/mobile-sites
- WCAG Accessibility: https://www.w3.org/WAI/WCAG21/quickref/
- PWA Checklist: https://web.dev/pwa-checklist/

---

## 🚀 Deploy

### Vercel (Configurato)

```bash
# Push su GitHub
git push origin main

# Vercel auto-deploya
# Controlla: https://vercel.com/[tu-progetto]
```

### Environment Variables

Già configurate su Vercel:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

### Build Settings

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "nodeVersion": "18.x"
}
```

---

## 💡 Tips & Tricks

### Performance
- Lazy load immagini: `loading="lazy"`
- Prefetch pagine: `<link rel="prefetch">`
- Minimize JS: già fatto da Vite
- Comprimi immagini: usa WebP quando possibile

### UX Mobile
- FAB per azione principale
- Bottom nav per navigazione
- Swipe gestures opzionale (non implementato)
- Haptic feedback: `navigator.vibrate(50)`

### Accessibilità
- Alt text per immagini
- ARIA labels per icone
- Contrasto WCAG AA (4.5:1)
- Focus visible su keyboard nav

---

**Buon sviluppo mobile!** 📱✨
