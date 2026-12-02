# Product Requirements Document (PRD)
## Factory Inventory, Multi-Godam Billing, Ledger & Analytics System

| Document Control | Details |
| :--- | :--- |
| **Client** | Maxim Thermal Engineering |
| **Document Purpose** | Client-Approved Functional & Business Requirements Specification |
| **Version** | `v2.0` (Client Review Edition) |
| **Scope** | Multi-Godam (`G1–G5`) Inventory, Weighted Avg Costing, Dual-Unit Invoicing, Auto-Ledgers, Expenses, Cash Flow, Profit Analytics & Forecasting |

---

## 1. Executive Summary

This system is a dedicated **Manufacturing & Wholesale Factory Operations Platform** built for desktop billing counters and mobile devices. It unifies **5 warehouse godams (`G1–G5`)**, fast **barcode/dimension-based billing**, **automated weighted average costing**, **real-time customer & supplier ledgers**, **cash drawer & expense control**, and **graphical profit forecasting** into a single accurate system.

Every financial calculation—stock valuation, moving average cost, invoice line margin, ledger balances, and drawer cash—is computed automatically by validated system rules with strict audit trails so capital income and warehouse counts remain accurate at all times.

---

## 2. Core Business Modules & Requirements

### 2.1 Multi-Godam Inventory & Fast Catalog Entry (`G1–G5`)
The factory operates across **5 Godams (`G1`, `G2`, `G3`, `G4`, `G5`)**. Operators must be able to insert new products and purchase batches quickly with zero friction:

- **Catalog Classification:**
  - **Company / Brand Name** *(e.g., King, Force, Superloads, Fauji, Commando, Maxim — expandable as full catalog details are finalized)*
  - **Category** *(e.g., Radiator, Tank, Hose Pipe, Heat Exchanger, Oil Cooler, Condenser Coil — extensible to additional client categories)*
  - **Legacy Size & Dimensions** *(supports traditional ordering formats such as `26"x25`, `24"x22`, `23"x23`, `Sizes 1–10`)*
  - **Row / Core Specification** *(supports `2 Row`, `3 Row`, `4 Row`, `5 Row`, `6 Row`, `Socket`, and custom specs)*
  - **Destined Godam** (`G1`, `G2`, `G3`, `G4`, or `G5`)
  - **Purchase Price (`IN Price`)** and standard **Selling Rate**
- **Easy Search & Multi-Filter Inventory View:**
  - Instant search bar and combined filters for **Brand / Company**, **Category**, **Size & Dimensions**, **Row Spec**, and **Godam (`G1–G5`)**.
  - Searching any spec (e.g., `4 Row` or `26"x25`) displays exact piece counts stored in each individual Godam (`G1` through `G5`).

### 2.2 Tanks & Hose Pipes Handling (Dual-Unit Inventory & Billing)
Because factory divisions sell using different measurement units, each product follows its natural unit rule:

- **Radiators & Hose Pipes (`Per Piece`):** Stock is added, counted, and billed by quantity (`pcs`).
- **Brass & Aluminum Tanks (`Per Kg` Billing):** Stock is received into warehouse bins in pieces (with total weight recorded, e.g., `50 pcs = 500 kg`), while customer invoicing calculates line totals **per kilogram (`Weight in Kg × Rate per Kg`)** and automatically deducts the sold pieces from the selected Godam.

### 2.3 Purchase Batch Entry & Moving Weighted Average Costing
Whenever a new stock batch arrives, entering the **Purchase Quantity**, **Purchase Unit Price**, and **Destination Godam** automatically updates the product's **Moving Weighted Average Cost** across all stock and carries that updated average cost forward into every future profit calculation.

#### Sample Worked Example (Moving Weighted Average Cost)
1. **Batch 1 Received:** `8 pcs` @ `Rs 50,000` = `Rs 400,000` total stock value.
2. **Batch 2 Received:** `10 pcs` @ `Rs 52,000` = `Rs 520,000` total incoming value.
3. **New Average Cost Formula:**
   $$\text{New Avg Cost} = \frac{400,000 + 520,000}{8 + 10} = \frac{920,000}{18} = \text{Rs } 51,111 \text{ per pc}$$
4. **Margin Protection on Sale:** Every invoice sold afterward compares the selling price against the active weighted average cost (`Rs 51,111`) at the exact moment of billing. Later purchase price changes never alter historical profits already earned on past invoices.

---

### 2.4 Invoicing, Internal Godam Selection & Insufficient-Stock Handling
- **Customer Modes:**
  - **Walking Customer:** Fast cash or bank counter sale settled immediately.
  - **Named Dealer / Party Account:** Supports cash, bank transfer, advance adjustment, or credit terms with a **decided payment due date**.
- **Internal Godam Selection & Fallback Rule (Software-Only):**
  - Inside the billing screen, the operator selects **which Godam (`G1–G5`)** fulfills each line item.
  - If the chosen Godam does not have enough stock for the ordered quantity, the system displays a clear **insufficient-stock alert** and immediately presents the **other Godams currently holding stock** for that product so the operator can switch or fulfill from the alternate Godam cleanly.
  - **Confidentiality Rule:** Godam names/codes (`G1–G5`) are tracked strictly inside the software for inventory control and **never appear on the customer-facing printed invoice**.

### 2.5 Customer Invoice Format & Preview Experience
The printable invoice and preview experience follow clean wholesale trade standards:

- **Top Header:** Company name & brand mark, Invoice Number, Invoice Date, Billing Barcode & QR verification code, and Customer Details.
- **Line Items Table:** Serial #, Product Name / Company / Size & Dimensions, Qty / Weight (`pc` or `kg`), Rate, and Line Amount *(Godam columns excluded from customer copy)*.
- **Clean Totals Section (No Khata / Balance Due Printed):**
  - Displays Invoice **Subtotal / Grand Total** and **Amount in Words** cleanly.
  - **Customer Khata / Overall Account Balance Due is NOT printed on the invoice**—all ongoing credit and installment balances remain confidential inside the software's Auto-Ledger module.
- **Company Address Placement:** All plant & office addresses are positioned neatly in the **bottom footer** of the invoice (with a clean toggle if address-free printing is needed for plain letterheads).
- **Signature Area:** Clean dual block for **`Authorized Sign`** and **`Receiver Sign`** (no "Khata Sign" wording).
- **Preview Modal UX:** When previewing any invoice, the **Close (`✕`) button** sits in its own dedicated **top-right corner** outside the action buttons (`WhatsApp`, `PDF`, `Print`, `Format Toggle`) for fast, mistake-free closing.

---

### 2.6 Auto-Ledgers, Receivables, Payables & Overdue Owner Alerts
- **Automated Ledger Posting:** Every invoice, cash receipt, bank transfer, advance, and supplier settlement updates customer/vendor ledgers automatically—eliminating double entry.
- **Payment Categories Tracked:**
  - **Accounts Receivable (Party Credit / Installments)**
  - **Walking Customer Collections (Cash Counter Bills)**
  - **Customer Advances (Prepayments Held on Account)**
  - **Accounts Payable (Raw Material Suppliers & Mills)**
- **Overdue Payment Owner Notifications:**
  - Credit invoices capture a **Decided Payment Due Date** (`Net Days` or custom promised date).
  - Whenever an unpaid party bill crosses its decided due date, the system automatically flags it and sends a **priority alert to the Owner profile** so follow-up happens promptly.

### 2.7 Cash Drawer & Expense Sheet
- **Cash Flows (Drawer vs Bank):** Tracks physical **Cash in Drawer** separately from **Bank Transfers**, updating live whenever cash bills are billed, party cash payments arrive, or cash expenses are paid out. Daily shift closing reconciles expected drawer cash against physical counted cash.
- **Expense Sheet:** Records factory labor, electricity/fuel, freight/cartage, materials/consumables, and overhead expenses with date, payment source (`Cash` or `Bank`), and category.

---

### 2.8 Cross-Device Activity Notifications to Owner (With Registered Device Name)
- Each computer, tablet, or mobile terminal logging into the system registers an identifiable **Device / Terminal Name** *(e.g., `"Korangi Counter PC-1"`, `"Faisalabad Shed Terminal"`, `"Owner Mobile"`)*.
- Whenever stock, invoices, pricing, expenses, or ledger entries are modified from any registered device, the **Owner profile receives a clear activity notification** stating **who made the change, what changed, timestamp, and which registered Device Name performed it** (synced live once online multi-device sync is enabled).

---

### 2.9 Profit Analysis, Stock Valuation & Graphical Product Forecasting
- **Business Stock Evaluation:** Shows total capital invested in inventory (`Overall Stock Valuation in PKR`) both factory-wide and broken down per Godam (`G1–G5`).
- **Multi-Angle Profit Analysis:**
  - **Overall Business Profit:** Total revenue minus cost of goods sold and operating expenses.
  - **Product-Wise Profit:** Net margin earned per product SKU and category.
  - **Customer-Wise Profit:** Exact revenue and net profit earned per customer over any period.
- **Hot-Selling Products & Product Forecasting (Graphical Visuals):**
  - Clear visual charts and ranked leaderboards showing which products sell fastest across **Daily**, **Monthly**, **Yearly**, and **Custom Date Ranges**.
- **Top Buying & Consistent Customers:**
  - Highlights top buyers ranked objectively by **total purchase volume, order frequency/consistency, and profitability**.
- **Executive Monthly Summary:** Consolidated monthly snapshot covering Revenue, Gross & Net Profit, Expenses, Stock Evaluation, Receivables, Payables, and Top Products.

---

### 2.10 Software Handover & Go-Live Opening Setup
Once development, testing, and deployment are complete and the software is handed over for live factory use:
1. The client enters the business's **current opening balances** inside the initial Setup workflow:
   - Opening **Cash in Drawer** & **Bank Balance**
   - Existing **Customer Opening Receivables** & **Supplier Payables**
   - Existing **Stock Quantities per Godam (`G1–G5`) and Current Cost per Product** (from which the software calculates exact Opening Stock Valuation)
2. From that cutoff date onward, all live invoices, purchases, expenses, and ledger settlements operate continuously on top of those verified opening figures.
