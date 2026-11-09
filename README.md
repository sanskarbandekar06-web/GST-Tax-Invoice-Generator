# GST Tax Invoice Generator

A complete, responsive, production-ready GST Tax Invoice Generator built using clean **HTML5, CSS3, and Vanilla JavaScript**.

This application is designed specifically to replicate the classic, industry-standard **TallyPrime / Tally.ERP 9 GST Tax Invoice** format with pixel-level fidelity while providing an intuitive, modern web dashboard for data entry.

---

## 📸 Reference vs. Generated Invoice

The generated invoice faithfully reproduces the reference invoice provided:
- **Header:** Centered bold `Tax Invoice`
- **Outer Box:** Crisp 1px solid black border
- **Top 2-Column Section:**
  - **Left Column:** Seller company details, Consignee (Ship to), and Buyer (Bill to) with separate bordered compartments.
  - **Right Column:** 7-row metadata grid (`Invoice No.`, `Dated`, `Delivery Note`, `Mode/Terms of Payment`, `Reference No. & Date.`, `Other References`, `Buyer's Order No.`, `Dated`, `Dispatch Doc No.`, `Delivery Note Date`, `Dispatched through`, `Destination`, `Terms of Delivery`).
- **Items Table (7 Columns):** `Sl No.`, `Description of Goods`, `HSN/SAC`, `Quantity`, `Rate`, `per`, `Amount` with bold descriptions, 4-decimal quantity formatting, subtotals, tax rows (CGST, SGST, IGST, Round Off), and Tally-style `Bill Details: New Ref [No] [Amount] Dr`.
- **Amount in Words:** Indian numbering system (`INR Ninety Five Thousand Eight Hundred Only`) with `E. & O.E`.
- **HSN/SAC Tax Summary Table:** Full breakdown of taxable value, CGST & SGST/UTGST (or IGST), and total tax amount.
- **Tax in Words & PAN:** Detailed words for tax (`INR Four Thousand Five Hundred Sixty One and Eighty Eight paise Only`) and Company PAN.
- **Declaration & Signature:** Declaration statement, stamp box, and `for [Company Name]` with `Authorised Signatory`.
- **Footer:** `This is a Computer Generated Invoice`.

---

## 🚀 Key Features

### 1. Invoice Entry Dashboard
- **Section 1: Seller / Company Details:** Company Name, Address Lines 1 & 2, City, Taluka, District, State, State Code, PIN Code, UDYAM Number, GSTIN/UIN, Email, and PAN.
  - **Local Persistence:** Save company details to `localStorage` with one click. They auto-load on every new invoice.
- **Section 2: Consignee (Ship To):** Customer/Company Name, Address, City, District, State, State Code, PIN Code, GSTIN/UIN.
- **Section 3: Buyer (Bill To):** Same fields as consignee with **"Same as Consignee"** checkbox to auto-populate and synchronize changes in real time.
- **Section 4: Invoice Information:** Full invoice metadata and dispatch details with automatic date formatting (`DD-MMM-YY`).
- **Section 5: Item Details:**
  - Add / remove items dynamically.
  - Auto serial numbering.
  - Support for decimal quantities (e.g. `15.0000`) and decimal rates (e.g. `1,896.35`).
  - Dropdown & customizable units (`CBM`, `PCS`, `TON`, `KGS`, `MTR`, `BOX`, `BAGS`, etc.).
  - Real-time row amount calculations.
- **Section 6: Bill Details:** Reference Type (`New Ref`, `Agst Ref`, `Advance`, `On Account`), Reference Number, Bill Amount, and Dr/Cr selection.
- **Section 7: GST & Tax Calculations:**
  - Intra-State (CGST + SGST) vs. Inter-State (IGST) selection.
  - Preset GST rates (`0%`, `5%`, `12%`, `18%`, `28%`) and custom rate input.
  - Automatic Round Off to nearest rupee (with positive or negative round-off display).
  - Indian currency comma formatting (e.g., `₹ 95,800.00`).
- **Section 8: Amount in Words:** Instant auto-conversion into Indian English words (supporting Crores, Lakhs, Thousands, Rupees, and Paise).
- **Section 9: Declaration & Signature:** Custom declaration text and company signatory title.

### 2. High-Fidelity A4 Invoice Preview
- Switch between **"Invoice Entry Form"** and **"Invoice Preview"** tabs anytime.
- **Interactive Preview Controls:**
  - `Zoom In (+)` and `Zoom Out (-)`
  - `Fit to Screen` (automatically adjusts A4 scale for mobile/tablet screens without breaking proportions)

### 3. Print & PDF Export
- Dedicated print stylesheet (`css/print.css`) configured for standard **A4 portrait** (`@page { size: A4 portrait; margin: 6mm 8mm; }`).
- Hides all dashboard UI, controls, and buttons during printing.
- Sharp, crisp vector lines with `-webkit-print-color-adjust: exact`.
- Browser Print allows direct **"Save as PDF"** in Chrome, Edge, Safari, Firefox.

---

## 📁 Project Architecture

```
Invoice Generator/
├── index.html               # Main application markup & views
├── serve.js                 # Optional lightweight Node.js static HTTP server
├── css/
│   ├── dashboard.css        # Clean, modern, responsive dashboard UI styles
│   ├── invoice.css          # Pixel-perfect Tally GST invoice replication
│   └── print.css            # Dedicated A4 print media stylesheet
├── js/
│   ├── app.js               # Application coordinator, DOM events, view switching
│   ├── calculations.js      # GST math, HSN grouping, round-off & formatting
│   ├── numberToWords.js     # Indian numbering system amount to words
│   ├── sampleData.js        # Blank template data model
│   └── storage.js           # localStorage manager for company profile and drafts
├── test/
│   ├── test-calculations.js # Verification test suite against reference image
│   └── test-extended.js     # Extended tests (IGST, multi-HSN, round-off, large values)
└── README.md                # Documentation & usage guide
```

---

## 💻 How to Run

### Method 1: Direct in Browser (No Server Required)
Simply double-click `index.html` or open it directly in any modern browser (Chrome, Edge, Firefox, Safari).

### Method 2: Using the Included Node Server
```bash
node serve.js
```
Then navigate to:
```
http://localhost:3000/
```

---

## 🧪 Automated Test Suite

Run the automated verification tests:
```bash
node test/test-calculations.js
node test/test-extended.js
```

Both test suites verify:
1. Exact reference image calculations (Wash Sand + Metal 20mm, total taxable ₹91,237.65, CGST ₹2,280.94, SGST ₹2,280.94, Round-off ₹0.47, Final Total ₹95,800.00).
2. Words conversion matching `INR Ninety Five Thousand Eight Hundred Only` and `INR Four Thousand Five Hundred Sixty One and Eighty Eight paise Only`.
3. Inter-state (IGST) tax calculation.
4. Positive and negative round-off edge cases.
5. Multi-HSN grouping in the tax summary table.
6. Zero amounts and large amounts (Crores and Lakhs).

