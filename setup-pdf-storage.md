# Setup PDF Storage - Istruzioni Manuali

## 1. Applica la Migration

La migration è già nel file: `supabase/migrations/20251022_add_pdf_storage_fields.sql`

Applicala tramite Supabase Dashboard:
1. Vai su **SQL Editor**
2. Copia e incolla il contenuto della migration
3. Esegui

## 2. Crea il Bucket Storage

Nel Supabase Dashboard:

1. Vai su **Storage**
2. Clicca **New bucket**
3. Nome bucket: `pdfs`
4. **Public bucket**: NO (lascia privato)
5. Clicca **Create bucket**

## 3. Configura le Policies per lo Storage

Vai su **Storage** → **Policies** → Bucket `pdfs`

### Policy 1: "Users can upload own PDFs"

```sql
CREATE POLICY "Users can upload own PDFs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'pdfs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
```

### Policy 2: "Users can read own PDFs"

```sql
CREATE POLICY "Users can read own PDFs"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'pdfs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
```

### Policy 3: "Users can update own PDFs"

```sql
CREATE POLICY "Users can update own PDFs"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'pdfs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
```

### Policy 4: "Users can delete own PDFs"

```sql
CREATE POLICY "Users can delete own PDFs"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'pdfs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
```

## 4. Deploy Edge Function

L'Edge Function `generate-pdf` è già pronta nel folder:
`supabase/functions/generate-pdf/index.ts`

Per deployarla, usa il tool MCP:

```
mcp__supabase__deploy_edge_function
```

Con i parametri:
- name: "generate-pdf"
- slug: "generate-pdf"
- verify_jwt: true
- files: [contenuto di index.ts]

## 5. Verifica

Dopo aver completato questi step:

1. Verifica che il bucket `pdfs` esista
2. Verifica che le 4 policies siano attive
3. Verifica che la migration sia stata applicata (controlla le colonne nella tabella `quotes`)
4. Verifica che l'Edge Function sia deployata e attiva

## Note

- I PDF verranno salvati con struttura: `{user_id}/{type}-{customerId}-{timestamp}.html`
- Ogni utente può accedere solo ai propri PDF grazie alle RLS policies
- Il PDF viene generato automaticamente quando si salva un preventivo/analisi da desktop
- Da mobile, si scarica il PDF pre-generato invece di ri-generarlo
