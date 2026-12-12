# API mapping

Derived by reading the Spring Boot controllers, DTO records, services and the Postman collection in `poultry-farm-system.zip`.
Base URL: `http://localhost:8080/api` · JSON · dates are ISO `yyyy-MM-dd` · all list endpoints return a plain JSON array.

**Error body** (all endpoints): `{ timestamp, status, error, message, path, details }`.
`400` validation (`details` = `{ field: message }`) · `404` not found · `409` duplicate / has dependants · `422` business rule · `500` unexpected.

Legend: **C**reate `POST` · **R**ead `GET` · **U**pdate `PUT /{id}` · **D**elete `DELETE /{id}`. `PUT` is a full replace and takes the same body as `POST`.
`GET /{id}` exists for every collection below unless stated. Create returns `201` with the Response; delete returns `204`.

| Module | Endpoint | Operations | Query parameters (all optional) | Frontend service |
|---|---|---|---|---|
| Health | `/health/db` | R | – | `api/health.js` |
| Farms | `/farms` | C R U D | – | `api/farms.js` |
| Sheds | `/sheds` | C R U D | `farmId` | `api/sheds.js` |
| Flocks | `/flocks` | C R U D | `status`, `shedId`, `farmId` | `api/flocks.js` |
| Breeds | `/breeds` | C R U D | – | `api/breeds.js` |
| Feed types | `/feed-types` | C R U D | – | `api/feed.js` |
| Feed issues | `/feed-issues` | C R U D | `flockId`, `from`, `to` | `api/feed.js` |
| Mortality | `/mortality` | C R U D | `flockId`, `from`, `to` | `api/mortality.js` |
| Vaccinations | `/vaccinations` | C R U D | `flockId`, `status` | `api/vaccinations.js` |
| | `/vaccinations/upcoming` | R | `days` (1–90, default 7) | |
| | `/vaccinations/overdue` | R | – | |
| Egg production | `/eggs/production` | C R U D | `flockId`, `from`, `to` | `api/eggs.js` |
| Egg stock | `/eggs/stock` | **R only** | `farmId` | `api/eggs.js` |
| Egg grades | `/egg-grades` | C R U D | – | `api/eggs.js` |
| Bird sales | `/bird-sales` | C R U D | `flockId`, `from`, `to` | `api/birdSales.js` |
| Feed purchase orders | `/feed-pos` | C R U D | `farmId`, `supplierId`, `status`, `from`, `to` | `api/purchaseOrders.js` |
| Suppliers | `/suppliers` | **R only** | – | `api/suppliers.js` |

## Request bodies (POST / PUT) and response fields

Required fields are marked `*`. Enumerations are exact backend values.

### Farms
Request: `farmCode*`(≤20, unique, upper-cased) `farmName*`(≤100) `location`(≤200) `district`(≤60) `state`(≤60) `contactPerson`(≤100) `contactPhone`(`[0-9+\- ]{7,20}`) `status`(ACTIVE|INACTIVE)
Response: `id farmCode farmName location district state contactPerson contactPhone status`

### Sheds
Request: `farmId* shedCode*`(≤20, unique per farm) `shedName*`(≤100) `shedType*`(LAYER|BROILER) `capacity*`(1–99,999,999) `areaSqft`(≥0, 2 dp) `status`(ACTIVE|INACTIVE|MAINTENANCE)
Response: `id farmId farmName shedCode shedName shedType capacity areaSqft status`
Rules: on update, capacity can't drop below the active flock's current birds; type can't change while an active flock lives there. *The response has no "current flock" – the UI derives it from `/flocks`.*

### Flocks
Request: `flockCode*`(≤30, unique) `flockName*`(≤100) `shedId* breedId* birdType*`(LAYER|BROILER) `initialCount*`(1–10,000,000) `chickWeightKg`(0.001–999.999) `startDate*`(not future) `endDate` `status`(ACTIVE|COMPLETED|CULLED)
Response: `id flockCode flockName farmId farmName shedId shedName breedId breedName birdType initialCount currentCount chickWeightKg startDate endDate status ageDays mortalityPct`
Rules: `currentCount` is server-managed (mortality / sales); one ACTIVE flock per shed; birdType must match shed and breed; initial count only editable before any removal; ACTIVE clears `endDate`, closing defaults it to today. `mortalityPct` = (initial − current) ÷ initial = **deaths + sales**, labelled "Birds removed" in the UI.

### Breeds
Request: `breedName*`(≤80) `birdType*` `stdEggProductionPct`(0–100) `stdFcr`(≥0) `stdWeeklyMortalityPct`(0–100) `description`(≤300) `status`
Response: `id breedName birdType stdEggProductionPct stdFcr stdWeeklyMortalityPct description status`

### Feed types
Request: `feedCode*`(≤20) `feedName*`(≤100) `birdType*` `stage*`(STARTER|GROWER|FINISHER|PRE_LAYER|LAYER) `proteinPct`(0–100) `defaultCostPerKg*`(≥0) `status`
Response: `id feedCode feedName birdType stage proteinPct defaultCostPerKg status`

### Feed issues
Request: `flockId* feedTypeId* issueDate*`(not future) `quantityKg*`(≥0.01) `costPerKg`(defaults to feed type cost) `remarks`(≤250)
Response: `id flockId flockCode shedName feedTypeId feedName issueDate quantityKg costPerKg totalCost remarks`
Rules: ACTIVE flock only; feed bird type must match flock; one issue per flock + feed type + day; flock can't change on update. Feed stock is **not** deducted.

### Mortality
Request: `flockId* logDate*`(not future) `deadBirds*`(1–10,000,000) `reason`(DISEASE|HEAT_STRESS|INJURY|CULLING|PREDATOR|UNKNOWN|OTHER, default UNKNOWN) `remarks`(≤250)
Response: `id flockId flockCode shedName logDate deadBirds reason remarks`
Rules: one record per flock per day; deaths ≤ live birds; adjusts `currentCount` (delete restores it).

### Vaccinations
Request: `flockId* vaccineName*`(≤100) `diseaseTarget`(≤100) `method`(≤30) `dueDate*` `administeredDate`(not future; COMPLETED only) `birdsVaccinated`(1–10,000,000, ≤ initial count) `status`(SCHEDULED|COMPLETED|MISSED|CANCELLED) `nextDueDate`(≥ dueDate) `remarks`(≤250)
Response: `id flockId flockCode shedName vaccineName diseaseTarget method dueDate administeredDate birdsVaccinated status nextDueDate remarks overdue daysToDue`
Rules: COMPLETED requires `administeredDate`; one row per flock + vaccine + due date. `upcoming` = SCHEDULED due today…today+days; `overdue` = SCHEDULED due before today.

### Egg production
Request: `flockId* productionDate*`(not future) `gradeA gradeB gradeC damagedEggs`(≥0, default 0) `totalEggs`(optional; must equal sum)
Response: `id flockId flockCode shedName farmName productionDate totalEggs gradeA gradeB gradeC damagedEggs birdsOnDate productionPct breedStandardPct`
Rules: ACTIVE LAYER flock only; one record per flock per day; total ≤ live birds; writes adjust farm egg stock for grades A/B/C (delete is refused if stock would go negative).

### Egg stock (read-only)
Response: `id farmId farmName gradeCode quantity`

### Egg grades
Request: `gradeCode*`(≤10) `description` `minWeightG maxWeightG pricePerEgg*`(≥0) `sellable`
Response: `id gradeCode description minWeightG maxWeightG pricePerEgg sellable`

### Bird sales
Request: `flockId* invoiceNo`(≤30, generated `BS-yyyy-nnnnn`) `customerName*`(≤120) `customerPhone` `customerAddress`(≤250) `saleDate*`(not future) `quantity*`(1–10,000,000) `avgWeightKg`(0.001–999.999) `unitPrice*`(≥0) `paymentStatus`(PENDING|PARTIAL|PAID)
Response: `id invoiceNo flockId flockCode shedName customerName customerPhone customerAddress saleDate quantity avgWeightKg unitPrice totalAmount paymentStatus`
Rules: ACTIVE flock; quantity ≤ live birds; reduces `currentCount` (delete restores it).

### Feed purchase orders
Request: `poNumber`(≤30, generated `PO-yyyy-nnnnn`) `supplierId* farmId* feedTypeId* quantityKg*`(≥0.01) `unitPrice*`(≥0) `poDate* expectedDate`(≥ poDate) `status`(CREATED|APPROVED|CANCELLED only)
Response: `id poNumber supplierId supplierName farmId farmName feedTypeId feedName quantityKg unitPrice totalAmount receivedQtyKg poDate expectedDate status`
Rules: cannot be created CANCELLED; update only while CREATED/APPROVED; delete only while CREATED/CANCELLED. Statuses PARTIALLY_RECEIVED / RECEIVED / INVOICED / PAID are set by later (unbuilt) workflow steps. *Approve and Cancel in the UI are `PUT` calls with the full body and the new status.*

### Suppliers (read-only)
Response: `id supplierCode supplierName contactPerson phone email address gstNumber status`

## How the UI covers each requirement

| Requirement | Source |
|---|---|
| Dashboard cards & charts | Computed client-side from `/farms /sheds /flocks`, `/eggs/production`, `/mortality`, `/feed-issues` (last 14 days) and `/vaccinations/upcoming`, `/vaccinations/overdue` |
| Shed "current flock" | `/flocks` (ACTIVE, matched on `shedId`) |
| Farm / shed filter on Egg Production | `/flocks` lookup (flockId → farmId / shedId), because the production response has names only |
| Flock detail tabs | `/flocks/{id}` + `/feed-issues?flockId=`, `/mortality?flockId=`, `/vaccinations?flockId=`, `/eggs/production?flockId=` |
| Egg stock value | `/eggs/stock` × `/egg-grades` `pricePerEgg` |
| Reports | Aggregated in the browser from the same list endpoints (see Reports page) |
