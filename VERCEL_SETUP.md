# Vercel Setup Guide - PV Planner PRO

Questa guida descrive come configurare il progetto su Vercel con Supabase Auth e Resend per le email.

## Stack

- **Hosting**: Vercel
- **Database/Auth**: Supabase
- **Email**: Resend
- **Dominio**: app.pvplannerpro.com

## 1. Prerequisiti

### 1.1 Creare Progetto Supabase

1. Vai su [supabase.com](https://supabase.com) e crea un nuovo progetto
2. Una volta creato, vai in **Project Settings → API** e copia:
   - `Project URL`
   - `anon public` key
   - `service_role` key (da usare solo server-side)

### 1.2 Configurare Resend

1. Vai su [resend.com](https://resend.com) e crea un account
2. Verifica il dominio `pvplannerpro.com`:
   - Aggiungi i record DNS richiesti (SPF/DKIM)
   - Aspetta la verifica del dominio
3. Copia la tua **API Key**

## 2. Configurazione Vercel

### 2.1 Deploy Progetto

1. Collega il repository GitHub a Vercel
2. Configura il progetto:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`

### 2.2 Environment Variables

In **Settings → Environment Variables**, aggiungi:

#### Variabili Client (VITE_*)
```
VITE_SUPABASE_URL=https://[your-project-ref].supabase.co
VITE_SUPABASE_ANON_KEY=[your-anon-key]
VITE_APP_BASE_URL=https://app.pvplannerpro.com
```

#### Variabili Server (API Routes)
```
RESEND_API_KEY=[your-resend-api-key]
EMAIL_FROM=PV Planner PRO <info@pvplannerpro.com>
APP_BASE_URL=https://app.pvplannerpro.com
SUPABASE_WEBHOOK_SECRET=[genera-una-stringa-casuale-forte]
SUPABASE_SERVICE_ROLE=[your-service-role-key]
```

**IMPORTANTE**:
- Le variabili `VITE_*` sono esposte al client
- Le altre variabili sono **SOLO server-side** e non devono mai essere esposte

Per `SUPABASE_WEBHOOK_SECRET`, genera una stringa casuale forte:
```bash
openssl rand -hex 32
```

### 2.3 Installa Dipendenze Vercel

Assicurati che `package.json` includa:
```json
{
  "devDependencies": {
    "@vercel/node": "^3.0.0"
  }
}
```

## 3. Configurazione Supabase

### 3.1 Abilitare Auth Email/Password

Nel tuo progetto Supabase:

1. **Authentication → Providers**:
   - Abilita **Email**
   - Disabilita "Confirm email" se vuoi registrazioni immediate (oppure lascia attivo per conferma via email)

2. **Authentication → URL Configuration**:
   ```
   Site URL: https://app.pvplannerpro.com
   Redirect URLs:
     - https://app.pvplannerpro.com/**
     - https://app.pvplannerpro.com/auth/update-password
   ```

### 3.2 Applicare Migrazioni Database

1. Installa Supabase CLI:
   ```bash
   npm install -g supabase
   ```

2. Collega il progetto:
   ```bash
   supabase login
   supabase link --project-ref [your-project-ref]
   ```

3. Applica le migrazioni:
   ```bash
   supabase db push
   ```

### 3.3 Configurare Webhook per Welcome Email

Nel tuo progetto Supabase:

1. Vai in **Project Settings → Webhooks**
2. Click su **Create a new hook**
3. Configura:
   ```
   Name: User Created Welcome Email
   Events: Auth → User Created
   URL: https://app.pvplannerpro.com/api/webhooks/user-created
   HTTP Headers: (vuoto)
   Secret: [la-stessa-stringa-di-SUPABASE_WEBHOOK_SECRET]
   ```

4. Salva il webhook

**Come funziona**:
- Quando un utente si registra, Supabase invia un webhook POST alla tua API
- L'API Route `/api/webhooks/user-created.ts` verifica la firma HMAC
- Se valida, invia l'email di benvenuto tramite Resend

## 4. Test del Sistema

### 4.1 Test Registrazione

1. Vai su `https://app.pvplannerpro.com`
2. Registra un nuovo utente
3. Verifica che:
   - L'utente riceva l'email di conferma Supabase (se abilitata)
   - L'utente riceva l'email di benvenuto da `info@pvplannerpro.com`

### 4.2 Test Email Già Registrata

1. Prova a registrarti con la stessa email
2. Verifica il messaggio: "Email già registrata. Accedi o recupera la password."

### 4.3 Test Reset Password

1. Click su "Password dimenticata?"
2. Inserisci l'email
3. Verifica che arrivi l'email da Supabase
4. Click sul link nell'email
5. Verifica di essere reindirizzato a `/auth/update-password`
6. Imposta una nuova password
7. Verifica di poter accedere con la nuova password

### 4.4 Test Webhook (Dev Tools)

In Vercel:

1. Vai in **Deployments → [latest] → Functions**
2. Click su `/api/webhooks/user-created`
3. Verifica i log della function:
   - Nessun errore di firma HMAC
   - Log: `Welcome email sent to: [email]`

## 5. Troubleshooting

### Webhook non funziona

1. Verifica che `SUPABASE_WEBHOOK_SECRET` su Vercel sia identico al secret nel webhook Supabase
2. Controlla i log Vercel della function `/api/webhooks/user-created`
3. In Supabase, vai in **Project Settings → Webhooks** e verifica lo stato del webhook

### Email non arrivano

1. Verifica che il dominio `pvplannerpro.com` sia verificato su Resend
2. Controlla i log su Resend Dashboard
3. Verifica che `RESEND_API_KEY` sia corretta su Vercel
4. Controlla spam/quarantena

### Errore "Invalid signature"

1. Il secret del webhook Supabase e `SUPABASE_WEBHOOK_SECRET` devono essere identici
2. Rigenera il secret e aggiornalo in entrambi i posti

### Password reset non funziona

1. Verifica che l'URL di redirect sia configurato in Supabase
2. Controlla che `VITE_APP_BASE_URL` sia corretto
3. Verifica che la route `/auth/update-password` sia accessibile

## 6. Sicurezza

### Variabili d'Ambiente

- **MAI** committare il file `.env` nel repository
- Usa `.env.example` per documentare le variabili richieste
- Le variabili `VITE_*` sono pubbliche (ok per URL e anon key Supabase)
- Le variabili senza `VITE_` sono **private** e accessibili solo server-side

### Webhook Security

- L'API Route verifica sempre la firma HMAC del webhook
- Usa una stringa secret forte (almeno 32 caratteri)
- Se compromessa, rigenera immediatamente e aggiorna ovunque

### Password Policy

- Minimo 8 caratteri
- Almeno 1 numero
- Supabase gestisce automaticamente hash e salt

## 7. Monitoraggio

### Vercel Analytics

1. Abilita Vercel Analytics per monitorare:
   - Traffico
   - Errori 4xx/5xx
   - Performance API Routes

### Supabase Logs

1. **Database → Logs**: query SQL, errori DB
2. **Auth → Logs**: registrazioni, login, reset password
3. **API Logs**: chiamate API, rate limiting

### Resend Dashboard

1. Monitor email inviate/fallite
2. Tassi di apertura/click
3. Bounce/Spam reports

## 8. Produzione Checklist

Prima di andare in produzione:

- [ ] Dominio DNS configurato correttamente
- [ ] SSL/TLS attivo (automatico su Vercel)
- [ ] Tutte le environment variables configurate
- [ ] Webhook Supabase configurato e testato
- [ ] Dominio Resend verificato (SPF/DKIM)
- [ ] Email di benvenuto testata e ricevuta
- [ ] Reset password testato end-to-end
- [ ] Test con email già registrata
- [ ] Backup database Supabase configurato
- [ ] Rate limiting configurato (Supabase + Vercel)
- [ ] Monitoring attivo (Vercel + Supabase)

## Supporto

Per problemi o domande:
- Vercel Docs: https://vercel.com/docs
- Supabase Docs: https://supabase.com/docs
- Resend Docs: https://resend.com/docs
