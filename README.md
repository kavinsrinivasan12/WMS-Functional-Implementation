# WMS Functional Implementation (Odoo Inventory)

A simulated warehouse management implementation for a fictitious electronics distributor, **TWH Tech Distribution Pvt Ltd**, configured in Odoo and tested with Postman.

**Business requirements:** [BRD (PDF)](BRD/BRD_WMS_Functional_Implementation.pdf)

## Scope

- Warehouse `TWH` with 3-step receipts and 3-step deliveries
- Zones, bins, product categories, vendors, customers, 80 tech products and opening stock

## Sample data

The import files are in [Data](Data/), numbered in import order: categories, zones, bins, vendors, customers, products, opening stock and putaway rules. The transactions and records are for simulation only.

## Process flows

### Inbound

```mermaid
flowchart LR
  PO[Purchase order] --> R[Receipt] --> I[Input] --> Q[Quality Control] --> B[Storage bin]
```

### Outbound

```mermaid
flowchart LR
  SO[Sales order] --> P[Pick] --> K[Pack] --> D[Delivery]
```

### Returns

```mermaid
flowchart LR
  C[Customer return] --> RI[Input] --> RQ[Quality Control] --> RS[Stock]
```

## Configuration and testing

| Area | Covered | Evidence |
|---|---|---|
| Setup | 3-step warehouse, zones, bins | [Setup](Odoo/Others/day0_02_warehouse_3step_setup.png), [Bins](Odoo/Inventory/day0_04_location_bins_imported.png) |
| Purchase approval | Manager approval at ₹5,00,000 and above | [Approval](Odoo/Inbound/day1_04b_po_approved_manager.png) |
| Putaway | Category rules and storage categories | [Rules](Odoo/Inbound/day1_02_putaway_rules.png), [Capacity](Odoo/Inbound/day1_03a_capacity_exceeded.png) |
| Roles | Buyer and Picker users | [Picker](Odoo/Outbound/day1_06_picker_ships.png) |
| Reservation | Reservation methods | [Manual](Odoo/Inventory/day2_01a_manual_not_reserved.png) |
| Removal strategy | FIFO, LIFO, Closest Location | [FIFO](Odoo/Inventory/day2_02b_fifo_pick.png), [Closest](Odoo/Inventory/day2_03b_closest_pick.png) |
| Cross-dock | Cross-dock route | [Route](Odoo/Outbound/day2_04_crossdock_route.png) |
| Packaging | Product packagings, package types | [Packaging](Odoo/Outbound/day3_01c_delivery_40_units.png), [Put in Pack](Odoo/Outbound/day3_02b_put_in_pack.png) |
| Shipping | Delivery method, multi-package shipment | [Two packages](Odoo/Outbound/day3_03b_delivery_two_packages.png) |
| Shipping policy | Partial (backorder) and all-at-once | [Backorder](Odoo/Outbound/day3_04a_backorder.png), [All at once](Odoo/Outbound/day3_04b_policy_all.png) |
| Batch picking | Three picks processed in one batch | [In progress](Odoo/Outbound/Day4_01_Batch_Transfer_In_Progress.png), [Done](Odoo/Outbound/Day4_02_Batch_Transfer_Done.png) |
| Cluster picking | Separate package for each order | [Packages](Odoo/Outbound/Day4_03_Cluster_Picking_Packages.png) |
| Delivery slip | Printed delivery note | [Slip](Odoo/Outbound/Day4_04_Delivery_Slip.png) |
| Customer return | Return against delivery, stock updated | [Return](Odoo/Outbound/Day4_05_Customer_Return.png), [Stock](Odoo/Inventory/Day4_06_Return_Stock_Updated.png) |
| Serial tracking | Unique serial numbers and traceability | [Receipt](Odoo/Inbound/Day5_01_Serial_Numbers_Receipt.png), [Traceability](Odoo/Inventory/Day5_02_Traceability_Report.png) |
| Replenishment | Reordering rule and generated RFQ | [Rule](Odoo/Inventory/Day5_03_Reordering_Rule.png), [RFQ](Odoo/Inventory/Day5_04_RFQ_Generated.png) |

## API integration testing (Postman)

The collection uses Odoo's JSON-2 API to act as an external order or ERP system: [Postman collection](Postman/wms_odoo_api.postman_collection.json).

| Scenario | Result | Evidence |
|---|---|---|
| Product lookup by SKU | 200 OK | [View](Postman/01_product_by_sku.png) |
| Stock by location | On hand, reserved and available returned | [View](Postman/02_stock_by_bin.png) |
| Create and confirm sales order | S00028 confirmed | [View](Postman/05_read_order.png) |
| Track order | Pick, Pack and Delivery done | [View](Postman/08_order_delivered.png) |
| Create and receive purchase order | P00029, receipt status `full` | [View](Postman/11_po_status.png) |
| Wrong API key | Rejected, 401 | [View](Postman/13_wrong_api_key.png) |
| Unknown product ID | Rejected, 404 | [View](Postman/14_unknown_product.png) |
| Order above stock (9,999 units) | Partially available, 5 reserved | [View](Postman/15_stock_shortage.png) |

### How to run

1. Import the collection into Postman.
2. Set `base_url` to your Odoo address and `api_key` to your own key.
3. Run the folders in order. The requests create real records, so use a test database.

The external API depends on your Odoo plan.

## Findings

- **Approval control:** P00029 (₹5,05,550) was above the approval limit but was confirmed without stopping, most likely because the API key's user had approval rights. An integration user should not have them.
- **Cross-dock routing:** a product left on the Cross Dock route sends its orders through cross-dock instead of pick.
- **Open item:** the stock query showed a negative quantity (-2) in `TWH/Output`, which still needs investigation.
