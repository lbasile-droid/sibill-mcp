# Sibill MCP Server

Server MCP per connettere Claude all'API di Sibill (conti, fatture, flussi di cassa, riconciliazioni, prodotti, controparti).

## Strumenti disponibili

| Tool | Descrizione |
|------|-------------|
| `list_companies` | Elenco aziende disponibili |
| `list_accounts` | Conti bancari con saldi |
| `get_account` | Dettaglio conto specifico |
| `list_transactions` | Movimenti bancari |
| `get_transaction` | Dettaglio movimento |
| `list_documents` | Elenco fatture/documenti |
| `get_document` | Dettaglio fattura |
| `create_invoice` | Crea ed emette una fattura |
| `delete_document` | Elimina un documento |
| `list_flows` | Flussi di cassa per documento |
| `create_flow` | Crea flusso di cassa |
| `get_flow` | Dettaglio flusso |
| `update_flow` | Aggiorna flusso (es. segna come pagato) |
| `delete_flow` | Elimina flusso |
| `list_counterparts` | Clienti/fornitori |
| `create_counterpart` | Crea cliente/fornitore |
| `list_categories` | Categorie aziendali |
| `list_reconciliations` | Riconciliazioni |
| `create_reconciliation` | Crea riconciliazione |
| `list_products` | Prodotti/servizi |
| `create_product` | Crea prodotto |

---

## Deploy su Railway

### 1. Crea un repository GitHub

```bash
git init
git add .
git commit -m "Initial commit: Sibill MCP server"
git remote add origin https://github.com/TUO_USERNAME/sibill-mcp.git
git push -u origin main
```

### 2. Crea il progetto su Railway

1. Vai su [railway.app](https://railway.app) e accedi
2. Clicca **New Project** → **Deploy from GitHub repo**
3. Seleziona il repository `sibill-mcp`
4. Railway rileverà automaticamente Node.js e farà il deploy

### 3. Aggiungi le variabili d'ambiente

Nella dashboard Railway, vai su **Variables** e aggiungi:

| Variabile | Valore |
|-----------|--------|
| `SIBILL_TOKEN` | Il tuo Bearer token Sibill |
| `SIBILL_ENV` | `production` (oppure `dev` per l'ambiente di test) |

### 4. Ottieni l'URL pubblico

Vai su **Settings → Networking → Generate Domain**.
L'URL del tuo server MCP sarà:
```
https://sibill-mcp-XXXX.up.railway.app/mcp
```

---

## Collegare il server MCP a Claude

Una volta ottenuto l'URL, puoi usarlo in due modi:

### Via API Anthropic (nei tuoi progetti)

```javascript
const response = await fetch("https://api.anthropic.com/v1/messages", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "anthropic-beta": "mcp-client-2025-11-20"
  },
  body: JSON.stringify({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1000,
    mcp_servers: [
      {
        type: "url",
        url: "https://sibill-mcp-XXXX.up.railway.app/mcp",
        name: "sibill"
      }
    ],
    messages: [{ role: "user", content: "Elenca le mie aziende su Sibill" }]
  })
});
```

### Via claude.ai (Artifact AI-powered in questa chat)

Fornisci l'URL del server MCP e verrà usato direttamente negli Artifact.

---

## Test locale

```bash
# Installa le dipendenze
npm install

# Avvia in modalità development (API Sibill test)
SIBILL_TOKEN=il_tuo_token npm run dev

# Avvia in produzione
SIBILL_TOKEN=il_tuo_token npm start
```

Il server risponde su `http://localhost:3000/mcp`.
Health check: `http://localhost:3000/health`
