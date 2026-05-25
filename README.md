# 📱 PV Planner PRO - Mobile-First Edition

Sistema professionale per la progettazione e preventivazione di impianti fotovoltaici.

**✨ Versione 2.0.0 Mobile-First** - Completamente ottimizzato per smartphone!

[![Mobile Ready](https://img.shields.io/badge/Mobile-Ready-success)]()
[![PWA](https://img.shields.io/badge/PWA-Installable-blue)]()
[![Performance](https://img.shields.io/badge/Performance-Optimized-green)]()

## 📱 Novità Mobile-First v2.0

- ✅ **Interfaccia Mobile Nativa**: Ottimizzata per smartphone 5-6.5"
- ✅ **PWA Installabile**: Aggiungi alla home screen come app nativa
- ✅ **Offline Mode**: Funziona senza connessione internet
- ✅ **Autosave Automatico**: Salvataggio ogni 2 secondi
- ✅ **Performance**: -16% bundle size con lazy loading
- ✅ **Touch-Friendly**: Tutti i controlli ≥44px (WCAG AAA)

## Stack Tecnologico

- **Frontend**: React 19 + TypeScript + Vite
- **Mobile**: Custom hooks + Responsive CSS
- **PWA**: Service Worker + Manifest
- **Hosting**: Vercel
- **Database/Auth**: Supabase
- **Email**: Resend
- **Dominio**: app.pvplannerpro.com

## Quick Start (Locale)

**Prerequisiti:** Node.js 18+

1. Clona il repository
2. Installa dipendenze:
   ```bash
   npm install
   ```
3. Copia `.env.example` in `.env` e configura le variabili:
   ```bash
   cp .env.example .env
   ```
4. Avvia il dev server:
   ```bash
   npm run dev
   ```
5. **Test Mobile**: Apri Chrome DevTools (F12) → Toggle Device (Ctrl+Shift+M) → Seleziona iPhone 12 Pro

## 📱 Testing Mobile

### Desktop Browser
```bash
npm run dev
# Apri http://localhost:3000
# F12 → Ctrl+Shift+M → iPhone 12 Pro (390x844)
```

### Dispositivo Reale
```bash
npm run dev -- --host
# Connetti smartphone alla stessa rete WiFi
# Naviga a http://[TUO-IP]:3000
```

### Mobile View Toggle
- Visibile in basso a sinistra su desktop
- Simula viewport mobile (414px)
- Persistente con localStorage

## 📚 Documentazione Mobile-First

### Per Sviluppatori
- **[MOBILE_DEVELOPER_GUIDE.md](./MOBILE_DEVELOPER_GUIDE.md)** - Guida completa sviluppo mobile
- **[MOBILE_FIRST_CHANGELOG.md](./MOBILE_FIRST_CHANGELOG.md)** - Tutte le modifiche v2.0
- **[MOBILE_SCREENSHOTS_GUIDE.md](./MOBILE_SCREENSHOTS_GUIDE.md)** - Come catturare screenshot
- **[DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)** - Checklist pre-deploy

### Per il Deployment
- **[VERCEL_SETUP.md](./VERCEL_SETUP.md)** - Setup Vercel + Supabase
- **[MOBILE_FIRST_SUMMARY.md](./MOBILE_FIRST_SUMMARY.md)** - Riepilogo trasformazione

## 🚀 Deploy su Vercel

```bash
git push origin main
# Vercel auto-deploys in ~2 minutes
```

**Environment Variables Required**:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Per il setup completo: [VERCEL_SETUP.md](./VERCEL_SETUP.md)

## 🎯 Funzionalità Principali

### Mobile-First UX
- 📱 MobileHeader compatto (56px)
- 🔽 MobileBottomNav con icone + label
- 🔘 FAB (Floating Action Button) contestuale
- 📂 MobileDrawer laterale animato
- ⌨️ Gestione tastiera mobile intelligente
- 💾 Autosave ogni 2 secondi

### PWA Features
- 📦 Service Worker per caching
- 🌐 Offline mode completo
- 📲 Installabile come app nativa
- 🔄 Sincronizzazione automatica

### Performance
- ⚡ Lazy loading componenti pesanti
- 📦 Code splitting automatico
- 🗜️ Bundle: 1MB → 296KB gzipped
- 🚀 Build time: ~6 secondi

### Auth & Security
- ✅ Registrazione con email/password
- ✅ Login sicuro
- ✅ Welcome email automatica (Resend)
- ✅ Reset password con link via email
- ✅ Supabase RLS per sicurezza dati
- ✅ Sessioni sicure con Supabase

## Struttura

```
/api
  /webhooks
    user-created.ts          # Vercel API Route per welcome email
/components
  /auth
    LoginForm.tsx
    RegisterForm.tsx
    UpdatePassword.tsx
/services
  authService.ts             # Client Supabase
/supabase
  /migrations                # Database migrations
```

## Documentazione Aggiuntiva

- [VERCEL_SETUP.md](./VERCEL_SETUP.md) - Setup completo produzione
- [QUOTE_SYSTEM_GUIDE.md](./QUOTE_SYSTEM_GUIDE.md) - Sistema preventivi
- [INTEGRATION_EXAMPLE.md](./INTEGRATION_EXAMPLE.md) - Esempi integrazione

## Licenza

Proprietario - PV Planner PRO
