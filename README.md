# Invoice extraction and review with n8n

I built this workflow to cut down on copying details from PDF invoices into Google Sheets. Gemini reads the invoice text. JavaScript checks the numbers and looks for the same invoice in the sheet before saving it.

[Open the 17-node workflow](workflow.json) · [See the JavaScript tests](test.cjs)

## What happens when a PDF arrives?

The workflow watches a Google Drive folder, downloads the PDF and extracts its text. It asks Gemini for the vendor name, GSTIN, invoice number, date, subtotal, tax, total and currency.

For example, imagine an invoice from Demo Shop with a subtotal of 45,000 and tax of 5,000. A total of 50,000 passes the amount check. If the sheet already contains the same vendor and invoice number, the workflow still sends it for review.

```mermaid
flowchart TD
  A[PDF in Google Drive] --> B[Extract text and fields]
  B --> C{Do the checks pass?}
  C -->|Yes| D[Save invoice in Google Sheets]
  C -->|No| E[Log exception and request Gmail approval]
  E --> F{Approved?}
  F -->|Yes| D
  F -->|No| G[Mark exception rejected]
  D --> H[Write audit log]
  G --> H
```

## What gets flagged?

- Missing vendor name or invoice number, an invalid or future date, or a missing, nonnumeric or nonpositive total.
- A difference greater than one unit between subtotal plus tax and the total, when all three values are present.
- A GSTIN that fails the format check, if supplied.
- A total over 50,000, or a repeat vendor and invoice number. The duplicate check ignores letter case.

A reviewer can approve a flagged invoice, including a possible duplicate. The amount limit uses the raw number without currency conversion. Image-only scans may need OCR before this workflow can read them.

## Try it locally

Run `node test.cjs` with Node.js. Eight sample cases exercise the validation code directly, including the approval boundary, a duplicate and a tax mismatch. They use mock data and don't contact Google services.

## Set up a test workflow

1. Import [workflow.json](workflow.json) into n8n. Keep it inactive while connecting Google Drive, Gemini, Google Sheets and Gmail.
2. Select a test Drive folder and spreadsheet. Create tabs named `invoice_columns`, `exceptions` and `audit_log`.
3. Use these headers for the first two tabs. The spelling of `precessed_at` matches the original sheet mapping.

   ```csv
   vendor_name,vendor_gstin,invoice_number,invoice_date,subtotal,tax_amount,total_amount,currency,status,validation_notes,precessed_at
   ```

   For the audit log use `timestamps,invoice_number,vendor_name,event,detail`. Check the column mappings after selecting each sheet.
4. Replace `reviewer@example.invalid` with a test inbox. Try a text-based sample PDF, then upload a copy under another filename to check the duplicate review path.
