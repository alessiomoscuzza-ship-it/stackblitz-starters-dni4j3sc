# Implementazione Download Manuale Utente

## Descrizione
È stata implementata la funzionalità di download del Manuale Utente PV Planner PRO direttamente dall'applicazione.

## Posizione del Manuale
- **File**: `public/manuals/Manuale_PV_Planner_PRO.pdf`
- **Dimensione**: 4.3 MB
- **Formato**: PDF (14 pagine)

## Dove trovare il pulsante di download

### Dashboard Principale
Il pulsante "📖 Manuale" è visibile nella barra superiore della dashboard, accanto ai pulsanti:
- 👤 Profilo
- 📧 Supporto
- Esci

## Funzionamento
- Il click sul pulsante avvia automaticamente il download del file PDF
- Il file viene servito direttamente dal server senza necessità di autenticazione aggiuntiva
- Il download funziona su tutti i dispositivi (desktop, tablet, mobile)
- Viene creato un link temporaneo che si apre in una nuova scheda per massimizzare la compatibilità

## Configurazione Tecnica

### Vercel Configuration
Il file `vercel.json` è stato aggiornato per servire correttamente i file PDF:
```json
{
  "src": "/manuals/(.*\\.pdf)",
  "dest": "/manuals/$1",
  "headers": {
    "Content-Type": "application/pdf"
  }
}
```

### Vite Configuration
Il file `vite.config.ts` è stato configurato per copiare i file dalla cartella `public` durante il build:
```typescript
publicDir: 'public',
build: {
  assetsInlineLimit: 0,
}
```

## Aggiornamento del Manuale
Per aggiornare il manuale in futuro:
1. Sostituire il file `public/manuals/Manuale_PV_Planner_PRO.pdf` con la nuova versione
2. Eseguire il build del progetto: `npm run build`
3. Effettuare il deploy su Vercel

Il file verrà automaticamente incluso nel bundle di produzione e sarà disponibile per il download.

## Backup e Sincronizzazione
Il file PDF è presente nella repository GitHub nella cartella `/public/manuals/` e viene automaticamente sincronizzato con Vercel durante ogni deploy.

## Accessibilità
- Tutti gli utenti autenticati possono scaricare il manuale
- Non è necessario essere amministratore
- Il link è sempre visibile e accessibile
