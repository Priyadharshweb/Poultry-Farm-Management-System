# Backend operations that are missing

Nothing below was invented in the frontend. Each item is either hidden, shown read-only, or labelled in the UI.

## Missing operations on existing endpoints
| Area | Missing | How the UI behaves |
|---|---|---|
| Suppliers | `POST`, `PUT`, `DELETE` | Read-only list + details; a banner explains it. No add/edit/delete buttons. |
| Egg stock | `POST`, `PUT`, `DELETE`, and any history endpoint | Read-only live balance; banner says history is unavailable. Stock changes only through egg production. |
| Purchase orders | Moving a PO to PARTIALLY_RECEIVED / RECEIVED / INVOICED / PAID | Status form offers Created / Approved / Cancelled only; detail dialog explains receipts, invoices and payments are not built. |
| Feed issues | Deducting `feed_stock` | Form notes it records consumption only. |
| Sheds | Current-flock field in response | Derived from `/flocks`. |
| Flocks | Pure mortality % (response `mortalityPct` is deaths + sales) | Labelled "Birds removed"; deaths shown separately from `/mortality`. |

## Database tables with no API (features that cannot be built yet)
| Table(s) | Feature blocked |
|---|---|
| `flock_weights` | Body weight, weight gain, **FCR** (Flock Performance report notes this) |
| `egg_sales` | Egg sales, egg revenue |
| `feed_stock` | Feed stock balance / reconciliation |
| `vaccination_schedule` | Age-based vaccination templates / auto-scheduling (Schedule tab shows scheduled vaccinations only) |
| `mortality_alerts` | Alert list / notifications |
| `feed_requisitions`, `feed_goods_receipts`, `feed_invoices`, `feed_payments` | Procure-to-pay workflow |
| `users`, `user_sheds` | Authentication / roles (no login screen is shown) |
| `audit_log` | Audit trail |

## Missing capabilities
* **Server-side aggregation.** There are no summary / KPI endpoints, so dashboard and reports download record lists for the chosen period and aggregate in the browser. Fine for current volumes; very large histories would need summary endpoints.
* **Pagination / server-side search.** All list endpoints return everything; the UI paginates, sorts and searches client-side. Flock, farm and PO filters that the API doesn't take (e.g. payment status, egg farm/shed) are applied client-side.
* **CORS** allows only `http://localhost:5173` and `http://localhost:3000`. Open the app at `localhost`, not `127.0.0.1`, and change `app.cors.allowed-origins` if you deploy elsewhere (backend change, not made here).
