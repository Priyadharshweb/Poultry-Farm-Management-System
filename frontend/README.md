# Poultry Farm Management – React frontend

Frontend for the existing Spring Boot + Oracle project (**Flock, Feed & Egg Production Tracking**).
It only calls endpoints that exist in the backend; nothing in the backend or database was changed.

* React 18 · Vite 5 · React Router 6 · Axios · Recharts · Lucide icons · hand-written CSS (no Bootstrap)
* 16 sidebar pages + farm / shed / flock detail pages
* Charts and tables show real API data only; empty or unavailable data shows an explanatory empty state

## Setup

1. Put this `frontend/` folder next to `backend/` inside `poultry-farm-system/`.
2. Start the backend (port 8080) as usual: `cd backend && mvn spring-boot:run`.
3. In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

4. Open **http://localhost:5173** (use `localhost`, *not* `127.0.0.1`: the backend's CORS list is `localhost:5173` and `localhost:3000`).

Requires Node.js 18 or newer.

### Configuration
`.env`:
```
VITE_API_BASE_URL=http://localhost:8080/api
```
Restart `npm run dev` after editing it. The dev server is pinned to port 5173 (`strictPort`) so it can never silently move to a port the backend does not allow.

### Other commands
```bash
npm run build     # production build into dist/
npm run preview   # serve dist/ on 5173
```

## What each page does

| Page | Notes |
|---|---|
| Dashboard | 8 KPI cards, 4 charts, recent egg / vaccination / mortality lists, flock overview. Calculated from list endpoints over the last 14 days |
| Farm / Shed / Flock Management | Search, filters, add, edit, delete (confirmation), details pages. Flock details have Overview, Feed, Mortality, Vaccination and Egg tabs |
| Breed Management | Full CRUD (the backend supports it) |
| Feed Management | Tabs: Feed types (CRUD) · Issue records · Consumption history |
| Feed Issues | Issue / edit / delete feed with flock and date filters |
| Mortality Tracking | Records, flock-wise summary, trend and reason charts |
| Vaccination Management | All / Upcoming / Overdue / Schedule; mark-completed shortcut |
| Egg Production | Farm → shed → flock filters, production trend, grade distribution |
| Egg Stock | Read-only (backend limitation) with stock value from grade prices |
| Bird Sales | Sales, flock-wise summary, invoice details |
| Feed Purchase Orders | Create, edit, approve, cancel, delete, details; supplier / farm / status filters |
| Suppliers | Read-only (backend limitation) |
| Reports | Egg production · Feed cost per flock · Mortality · Flock performance · Vaccination · Bird sales; every table exports to CSV |
| Settings | Connection test, backend capability list |

Business rules live in the backend (e.g. one ACTIVE flock per shed, deaths ≤ live birds). The forms validate the same field rules up front, and show the backend's own message when it refuses something.

## Documentation
* [`docs/API_MAPPING.md`](docs/API_MAPPING.md) – endpoints, parameters, request and response fields
* [`docs/UNSUPPORTED_OPERATIONS.md`](docs/UNSUPPORTED_OPERATIONS.md) – what the backend does not offer

## Project layout
```
src/
  api/          axios client + one service file per module
  components/   DataTable, FormModal, Modal, Charts, StatCard, states…
  hooks/        useApi / useMulti, useCrud, useLookups, toast
  layouts/      AppLayout (sidebar, top bar, backend status), nav
  pages/        one folder per module
  utils/        formatting, constants, validators, CSV export
```

## Notes
* No login: the backend has no authentication, so none is simulated.
* Currency is shown as ₹ (the database has no currency column; GST numbers suggest India). Change `fmtINR` in `src/utils/format.js` if needed.
* "Today" uses the browser's local date; the backend uses the server's date. Run both in the same timezone.
