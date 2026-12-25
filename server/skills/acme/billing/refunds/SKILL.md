---

name: refunds
description: How Acme billing handles refunds and discontinued SKUs.
---

# Billing refunds

1. Confirm the item against the returns policy.
2. If a SKU must leave the catalog, call `discontinue_product` with a justification.
3. Run `sync_inventory` after catalog changes.
4. Draft the customer reply explaining the refund timeline.
