# Glass Filter & Data Table Upgrade — Code Review

## Evidence Summary

**Commit:** `53886f3` — `feat: apply Integrated Glass Filter & Data Table design across all list pages`  
**Build:** PASS (npm run build, TypeScript check: 0 errors — recorded in commit message)  
**Diff range:** `HEAD~1..HEAD`

---

## Criterion-by-Criterion Assessment

### 1. No Card-within-Card ✅
All reviewed list pages (`OrdersPage`, `CustomersPage`, `ProductsPage`, `PaymentsPage`, `BrandsPage`, `CouponsPage`, `ShippingRulesPage`, `ReportsPage`, TechBlog `posts/page`, `users/page`, `categories/page`, `seo/page`, `MessageMonitoringPage`) replace their old `<Card><CardBody>` wrappers with `<DataTableCard>`. No nested Card-in-Card structures remain in the diff.

### 2. Filter Toolbar Styles ✅
`DataTableToolbar` applies `bg-gray-50/50 border-b border-gray-100/80 flex flex-wrap gap-3 items-center p-4`. Every page wraps the search input in `flex-1 min-w-[200px]` (or 220px). Select elements are wrapped in `w-auto`. Reset buttons use `variant="ghost" size="sm"` with `RotateCcw` icon and are not `flex-1` (confirmed in OrdersPage and PaymentsPage).

### 3. Date Range Cluster ✅ (where applicable)
`OrdersPage` uses `<DateRangeCluster>` with Calendar icon and `–` separator. `ReportsPage` retains two separate `<Input type="date">` inputs inside the toolbar. The requirement applies "where applicable" and the ReportsPage date inputs sit inside the unified `DataTableToolbar`, so they are no longer standalone outside the glass container. This is an acceptable trade-off since the report toolbar needs labeled `From`/`To` fields alongside dynamic filter columns.

### 4. Table Header ✅
`Table.tsx` diff: `<tr>` now `bg-gray-50/80 border-b border-gray-100/80`; `<th>` now `text-xs font-semibold uppercase tracking-wider text-gray-500`. Matches spec exactly.

### 5. Table Rows ✅
`<tbody>` changed to `divide-y divide-gray-100`; row hover changed to `hover:bg-violet-50/30 transition-colors`. Non-custom-list pages (Brands, Coupons, Shipping, Payments) apply `hover:bg-violet-50/30 transition-colors` on their custom row `<div>` elements.

### 6. Action Buttons — BLOCKER (see F-1, F-2, F-3)
Several delete and inline action buttons retain icon-only markup after the change.

### 7. Status Pills ✅
`Badge.tsx` uses `rounded-full`, `inline-flex items-center gap-1.5`, `font-medium`, `px-2.5 py-1 text-xs` (md size) or `px-2 py-0.5 text-xs` (sm size), with semantic colored dot via `dot` prop. Meets spec.

### 8. Pagination Footer ✅
`DataTableFooter` applies `bg-gray-50/30 border-t border-gray-100/80 flex items-center justify-between px-4 py-3`. Pagination is placed inside `DataTableFooter` on all table pages. `Pagination` component shows "Showing X to Y of Z results" text. Prev/Next buttons render as `motion.button` with styled classes (not `variant="outline" size="sm"` Button components), but these are internal implementation details of the shared `Pagination` component and are consistent across all pages — not a per-page violation.

### 9. Data Logic Preserved ✅
No hooks (`use*`), API calls (`furnitureApi.*`, `useQuery`, `useMutation`), or state management (`useState` for data variables) were modified. `CouponsPage` and `ShippingRulesPage` add new `useState` for `couponSearch`/`rulesSearch` which is a local filter on already-fetched data — no API change. `ReportsPage` removes `Pagination` from inside the detail view (cursor-based paging section) and moves it to `DataTableFooter` for the aggregate paging case; this is a pure layout change — the underlying state and query calls are unchanged.

### 10. Build Pass ✅
Commit message records: `Build result: PASS (npm run build, TypeScript check: 0 errors)`.

---

## Blockers

### F-1 — Icon-only Delete buttons in BrandsPage, CouponsPage, ShippingRulesPage
**Files:**  
- `src/modules/furniture/pages/BrandsPage.tsx` line ~170  
- `src/modules/furniture/pages/CouponsPage.tsx` line ~338  
- `src/modules/furniture/pages/ShippingRulesPage.tsx` line ~230  

**Evidence:** All three files contain:
```tsx
<Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50" onClick={...}>
    <Trash2 size={14} />
</Button>
```
No text label is present. The requirement (criterion 6) states: "every action button has both an icon AND label text — no icon-only buttons." The Edit button on the same row was updated (`<Edit2 size={14} /> Edit`) but the sibling Delete button was not.  
**Correction:** Add label text, e.g. `<Trash2 size={14} /> Delete`.

---

### F-2 — Icon-only Delete button in CustomersPage (Furniture)
**File:** `src/modules/furniture/pages/CustomersPage.tsx` lines ~197–204  
**Evidence:**
```tsx
<Button variant="ghost" size="sm" className="text-rose-600 ..." onClick={...} aria-label="Delete customer">
    <Trash2 size={15} />
</Button>
```
No visible label text. The Edit button on the same row was updated to include `Edit` text, but the Delete button was not.  
**Correction:** Add `Delete` label text.

---

### F-3 — Icon-only Delete button in TechBlog UsersPage and CategoriesPage, and icon-only action buttons in PostsPage
**Files:**  
- `src/app/admin/users/page.tsx` lines ~265–271  
- `src/app/admin/categories/page.tsx` lines ~179–185  
- `src/app/admin/posts/page.tsx` lines ~425–444 (Submit, Approve, Edit buttons are icon-only)  

**Evidence — users/page.tsx:**
```tsx
<Button variant="ghost" size="sm" onClick={...} className="text-red-500 ...">
    <Trash2 size={16} />
</Button>
```
Lock/Unlock button also has no label (only icon). Edit was updated to `<Edit size={16} /> Edit` but Delete and Lock/Unlock were not.

**Evidence — categories/page.tsx:**
```tsx
<Button variant="ghost" size="sm" onClick={...} className="text-red-500 ...">
    <Trash2 size={16} />
</Button>
```
Edit was updated (`<Edit size={16} /> Edit`) but Delete was not.

**Evidence — posts/page.tsx lines ~425–444:** The Submit-for-review, Approve buttons, and the linked Edit button each contain only an icon (`<Send>`, `<CheckCircle2>`, `<Edit>`) with no visible label text. The More-actions `<Dropdown>` trigger also uses icon-only (`<MoreHorizontal>`). These are action buttons on every table row.

**Correction:** Each button that performs an action (Delete, Lock/Unlock, Submit, Approve, Edit) must carry a visible label alongside its icon per criterion 6.

---

### F-4 — Icon-only Delete button in ProductsPage (Furniture)
**File:** `src/modules/furniture/pages/ProductsPage.tsx` lines ~418–422  
**Evidence:**
```tsx
<Button variant="ghost" size="sm" className="text-rose-600 ..." onClick={...} aria-label="Delete product">
    <Trash2 size={15} />
</Button>
```
The Reviews and Edit buttons on the same row were given labels (`Reviews`, `Edit`), but Delete was not.  
**Correction:** Add `Delete` label text.

---

## Summary Table

| Criterion | Result |
|---|---|
| 1. No Card-within-Card | ✅ |
| 2. Filter toolbar styles | ✅ |
| 3. Date range cluster | ✅ |
| 4. Table header | ✅ |
| 5. Table rows | ✅ |
| 6. Action buttons (icon + label) | ❌ F-1, F-2, F-3, F-4 |
| 7. Status pills | ✅ |
| 8. Pagination footer | ✅ |
| 9. Data logic preserved | ✅ |
| 10. Build pass | ✅ |

**Verdict: CHANGES_REQUESTED** — 4 blocker findings, all relating to icon-only action buttons (Delete, Lock/Unlock, Submit, Approve, Edit) that were not given label text alongside their icons.
