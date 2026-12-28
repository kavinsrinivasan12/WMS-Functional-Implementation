# WMS Functional Implementation

An end-to-end warehouse management simulation in Odoo Inventory for **TWH Tech Distribution Pvt Ltd**, a fictitious technology products distributor. It covers requirements, configuration, testing and API integration using sample data.

## Process flows

- **Inbound:** Purchase order → Approval → Input → Quality Control → Stock
- **Outbound:** Sales order → Pick → Pack → Delivery
- **Return:** Delivery → Return receipt → Quality Control → Stock

## What was implemented

| Area | Features |
|---|---|
| Setup | 80 products, zones and bins, vendors, customers, opening stock |
| Inbound | Three-step receipts, PO approval at ₹5,00,000 and above, putaway rules, storage categories |
| Inventory | FIFO, LIFO and Closest Location removal, serial tracking and traceability, reordering rules |
| Outbound | Pick-pack-ship, batch and cluster picking, packaging, multi-package shipping, delivery slips |
| Other | Customer returns, cross dock, Buyer and Picker user roles |
| Integration | Odoo API testing with Postman, including negative tests |

## Repository structure

| Folder | Contents |
|---|---|
| `BRD/` | Business requirements, functional requirements and test results |
| `Odoo/` | Screenshots of Inbound, Inventory, Outbound and other flows |
| `Postman/` | API collection and test screenshots |

## Tools

Odoo Inventory, Sales and Purchase · Postman

## Author

**Kavin S** · [LinkedIn](https://linkedin.com/in/kavinsrinivasan12) · [Portfolio](https://kavinsrinivasan12.github.io/)
