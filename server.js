import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import express from "express";

const SIBILL_BASE_URL = process.env.SIBILL_ENV === "dev"
  ? "https://integration.dev.sibill.com"
  : "https://integration.sibill.com";

const SIBILL_TOKEN = process.env.SIBILL_TOKEN;

if (!SIBILL_TOKEN) {
  console.error("ERROR: SIBILL_TOKEN environment variable is required");
  process.exit(1);
}

// --- Sibill API helper ---
async function sibillFetch(path, options = {}) {
  const url = `${SIBILL_BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Authorization": `Bearer ${SIBILL_TOKEN}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Sibill API error ${res.status}: ${text}`);
  }
  return res.json();
}

// Build query string from params object (skipping undefined/null)
function buildQuery(params) {
  const q = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  return q ? `?${q}` : "";
}

// --- MCP Server setup ---
const server = new McpServer({
  name: "sibill-mcp",
  version: "1.0.0",
});

// =====================
// COMPANY
// =====================
server.tool(
  "list_companies",
  "List all companies available for the current Sibill integrator",
  {},
  async () => {
    const data = await sibillFetch("/api/v1/companies");
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

// =====================
// ACCOUNTS (Conti bancari)
// =====================
server.tool(
  "list_accounts",
  "List all bank accounts for a company, with balances",
  {
    company_id: z.string().describe("The company UUID"),
    page_size: z.number().optional().describe("Number of results per page (default 25)"),
    cursor: z.string().optional().describe("Pagination cursor"),
  },
  async ({ company_id, page_size, cursor }) => {
    const q = buildQuery({ page_size, cursor });
    const data = await sibillFetch(`/api/v1/companies/${company_id}/accounts${q}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "get_account",
  "Get details and balance for a specific bank account",
  {
    company_id: z.string().describe("The company UUID"),
    account_id: z.string().describe("The account UUID"),
  },
  async ({ company_id, account_id }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/accounts/${account_id}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

// =====================
// TRANSACTIONS (Movimenti)
// =====================
server.tool(
  "list_transactions",
  "List all transactions for a company",
  {
    company_id: z.string().describe("The company UUID"),
    page_size: z.number().optional().describe("Number of results per page (default 25)"),
    cursor: z.string().optional().describe("Pagination cursor"),
  },
  async ({ company_id, page_size, cursor }) => {
    const q = buildQuery({ page_size, cursor });
    const data = await sibillFetch(`/api/v1/companies/${company_id}/transactions${q}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "get_transaction",
  "Get a specific transaction by ID",
  {
    company_id: z.string().describe("The company UUID"),
    transaction_id: z.string().describe("The transaction UUID"),
  },
  async ({ company_id, transaction_id }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/transactions/${transaction_id}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

// =====================
// DOCUMENTS (Fatture)
// =====================
server.tool(
  "list_documents",
  "List all invoices/documents for a company",
  {
    company_id: z.string().describe("The company UUID"),
    page_size: z.number().optional().describe("Number of results per page (default 25)"),
    cursor: z.string().optional().describe("Pagination cursor"),
  },
  async ({ company_id, page_size, cursor }) => {
    const q = buildQuery({ page_size, cursor });
    const data = await sibillFetch(`/api/v1/companies/${company_id}/documents${q}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "get_document",
  "Get a specific invoice/document by ID",
  {
    company_id: z.string().describe("The company UUID"),
    document_id: z.string().describe("The document UUID"),
  },
  async ({ company_id, document_id }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/documents/${document_id}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "create_invoice",
  "Create and issue a new invoice",
  {
    company_id: z.string().describe("The company UUID"),
    body: z.record(z.any()).describe("Invoice data as JSON object"),
  },
  async ({ company_id, body }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/documents`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "delete_document",
  "Delete an existing document/invoice",
  {
    company_id: z.string().describe("The company UUID"),
    document_id: z.string().describe("The document UUID"),
  },
  async ({ company_id, document_id }) => {
    await sibillFetch(`/api/v1/companies/${company_id}/documents/${document_id}`, {
      method: "DELETE",
    });
    return { content: [{ type: "text", text: `Document ${document_id} deleted successfully.` }] };
  }
);

// =====================
// FLOWS (Flussi di cassa)
// =====================
server.tool(
  "list_flows",
  "Get all cash flows for a document (payment expectations and status)",
  {
    company_id: z.string().describe("The company UUID"),
    document_id: z.string().describe("The document UUID"),
  },
  async ({ company_id, document_id }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/documents/${document_id}/flows`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "create_flow",
  "Create a new cash flow for a document",
  {
    company_id: z.string().describe("The company UUID"),
    document_id: z.string().describe("The document UUID"),
    body: z.record(z.any()).describe("Flow data as JSON object"),
  },
  async ({ company_id, document_id, body }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/documents/${document_id}/flows`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "get_flow",
  "Get a specific cash flow by ID",
  {
    company_id: z.string().describe("The company UUID"),
    document_id: z.string().describe("The document UUID"),
    flow_id: z.string().describe("The flow UUID"),
  },
  async ({ company_id, document_id, flow_id }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/documents/${document_id}/flows/${flow_id}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "update_flow",
  "Update an existing cash flow (e.g. mark as paid)",
  {
    company_id: z.string().describe("The company UUID"),
    document_id: z.string().describe("The document UUID"),
    flow_id: z.string().describe("The flow UUID"),
    body: z.record(z.any()).describe("Flow update data as JSON object"),
  },
  async ({ company_id, document_id, flow_id, body }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/documents/${document_id}/flows/${flow_id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "delete_flow",
  "Delete a cash flow",
  {
    company_id: z.string().describe("The company UUID"),
    document_id: z.string().describe("The document UUID"),
    flow_id: z.string().describe("The flow UUID"),
  },
  async ({ company_id, document_id, flow_id }) => {
    await sibillFetch(`/api/v1/companies/${company_id}/documents/${document_id}/flows/${flow_id}`, {
      method: "DELETE",
    });
    return { content: [{ type: "text", text: `Flow ${flow_id} deleted successfully.` }] };
  }
);

// =====================
// COUNTERPARTS (Controparti)
// =====================
server.tool(
  "list_counterparts",
  "List all counterparts (clients/suppliers) for a company",
  {
    company_id: z.string().describe("The company UUID"),
    page_size: z.number().optional().describe("Number of results per page"),
    cursor: z.string().optional().describe("Pagination cursor"),
    company_name: z.string().optional().describe("Filter by company name"),
    vat_number: z.string().optional().describe("Filter by VAT number"),
    tax_number: z.string().optional().describe("Filter by tax number"),
  },
  async ({ company_id, page_size, cursor, company_name, vat_number, tax_number }) => {
    const q = buildQuery({ page_size, cursor, "filter[company_name]": company_name, "filter[vat_number]": vat_number, "filter[tax_number]": tax_number });
    const data = await sibillFetch(`/api/v1/companies/${company_id}/counterparts${q}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "create_counterpart",
  "Create a new counterpart (client or supplier)",
  {
    company_id: z.string().describe("The company UUID"),
    body: z.record(z.any()).describe("Counterpart data as JSON object"),
  },
  async ({ company_id, body }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/counterparts`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

// =====================
// CATEGORIES
// =====================
server.tool(
  "list_categories",
  "List all categories for a company",
  {
    company_id: z.string().describe("The company UUID"),
    page_size: z.number().optional().describe("Number of results per page"),
    cursor: z.string().optional().describe("Pagination cursor"),
  },
  async ({ company_id, page_size, cursor }) => {
    const q = buildQuery({ page_size, cursor });
    const data = await sibillFetch(`/api/v1/companies/${company_id}/categories${q}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

// =====================
// RECONCILIATIONS
// =====================
server.tool(
  "list_reconciliations",
  "List all reconciliations for a company",
  {
    company_id: z.string().describe("The company UUID"),
    page_size: z.number().optional().describe("Number of results per page"),
    cursor: z.string().optional().describe("Pagination cursor"),
  },
  async ({ company_id, page_size, cursor }) => {
    const q = buildQuery({ page_size, cursor });
    const data = await sibillFetch(`/api/v1/companies/${company_id}/reconciliations${q}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "create_reconciliation",
  "Create a new reconciliation between a transaction and a document",
  {
    company_id: z.string().describe("The company UUID"),
    body: z.record(z.any()).describe("Reconciliation data as JSON object"),
  },
  async ({ company_id, body }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/reconciliations`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

// =====================
// PRODUCTS
// =====================
server.tool(
  "list_products",
  "List all products for a company",
  {
    company_id: z.string().describe("The company UUID"),
    page_size: z.number().optional().describe("Number of results per page"),
    cursor: z.string().optional().describe("Pagination cursor"),
  },
  async ({ company_id, page_size, cursor }) => {
    const q = buildQuery({ page_size, cursor });
    const data = await sibillFetch(`/api/v1/companies/${company_id}/products${q}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  "create_product",
  "Create a new product",
  {
    company_id: z.string().describe("The company UUID"),
    body: z.record(z.any()).describe("Product data as JSON object"),
  },
  async ({ company_id, body }) => {
    const data = await sibillFetch(`/api/v1/companies/${company_id}/products`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }
);

// =====================
// HTTP Server (Streamable HTTP transport)
// =====================
const app = express();
app.use(express.json());

app.all("/mcp", async (req, res) => {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless
  });
  res.on("close", () => transport.close());
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

// Health check
app.get("/health", (req, res) => res.json({ status: "ok", server: "sibill-mcp" }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Sibill MCP server running on port ${PORT}`);
  console.log(`MCP endpoint: http://localhost:${PORT}/mcp`);
  console.log(`Environment: ${process.env.SIBILL_ENV === "dev" ? "Development" : "Production"}`);
});
