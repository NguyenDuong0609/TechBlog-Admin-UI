# Implementation Plan: Integrated Glass Filter & Data Table Upgrade

## Scope overview

Modify **2 shared components** + **10 Furniture pages** + **5 TechBlog pages** = **17 source files**. The 8 `src/app/admin/*/page.tsx` files that are thin wrappers delegating to the Furniture module do not need changes. `AuditLogTab.tsx` and `rbac/page.tsx` have no list table and need no changes.

---

## Phase 1 — Shared components

- [ ] 1. **Align `DataTableCard` component tokens to spec**

  `DataTableCard`: change outer shell from `rounded-2xl border-slate-300 bg-white/85 backdrop-blur-md` to `rounded-xl border border-white/20 bg-white/70 backdrop-blur-sm shadow-sm`.
  `DataTableToolbar`: change background from `bg-slate-100/80 border-b border-slate-200` to `bg-gray-50/50 border-b border-gray-100/80`; layout stays `flex flex-wrap gap-3 items-center p-4`.
  `DataTableFooter`: change background from `bg-slate-50/85 border-t border-slate-200` to `bg-gray-50/30 border-t border-gray-100/80`; layout to `flex items-center justify-between px-4 py-3`.
  `DateRangeCluster`: keep structure; update border to `border border-gray-200`, add icon `Calendar` already present, separator already `–` (keep).

  Files: `src/components/ui/DataTableCard.tsx`

  Verify: `npm run build` — no TypeScript errors; all pages that import `DataTableCard` still compile.

- [ ] 2. **Align `Table` component header and row styles to spec**

  Header `<tr>`: replace `border-y border-slate-300 bg-gradient-to-r from-slate-100 via-slate-50 to-slate-100` with `bg-gray-50/80 border-b border-gray-100/80`.
  Header `<th>`: replace `font-bold text-xs uppercase tracking-wider text-slate-700` with `text-xs font-semibold uppercase tracking-wider text-gray-500`.
  Body `<tbody>`: replace `divide-y divide-slate-200` with `divide-y divide-gray-100`.
  Data row `<motion.tr>`: replace `hover:bg-indigo-50/40` with `hover:bg-violet-50/30`.

  Files: `src/components/ui/Table.tsx`

  Verify: `npm run build` — no TypeScript errors; existing behavior (selectable, striped, loading skeleton) unchanged.

- [ ] 3. **Verify `index.ts` exports** — no changes needed; `DataTableCard`, `DataTableToolbar`, `DateRangeCluster`, `DataTableFooter`, `Table`, `Pagination` are already exported.

  Files: `src/components/ui/index.ts` (read-only confirmation, no edit)

  Verify: `npm run build` passes.

---

## Phase 2 — Furniture pages

Pages that already use `DataTableCard / DataTableToolbar / DataTableFooter` correctly only need in-page style fixes (badge shapes, action button labels). Pages that still use bare `Card` wrappers need a full structural migration.

### Already use DataTableCard (style-fix only)

- [ ] 4. **OrdersPage — fix items badge and action button (already correct structure)**

  The orders tab is already inside `<DataTableCard>/<DataTableToolbar>/<DataTableFooter>`. Two fixes:
  - Column `items` uses `<Badge variant="info" size="sm">` — replace with inline badge: `<span className="bg-gray-100 text-gray-700 rounded-md px-2 py-0.5 text-xs font-mono">{count} items</span>`.
  - Column `actions` already has `<Button variant="outline" size="sm" icon={Eye}>View</Button>` — no change needed.
  - The `Select` for status has `w-full sm:w-44`; change to `w-auto` per spec.

  Files: `src/modules/furniture/pages/OrdersPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 5. **CategoriesPage — fix Products count badge and icon-only action buttons**

  Structure already correct (DataTableCard/Toolbar/no footer — footer is omitted since pagination is not used for local-filtered list; this is acceptable, no footer needed without page count).
  - Column `_count` / Products: replace `<Badge variant="primary">` with `<span className="bg-gray-100 text-gray-700 rounded-md px-2 py-0.5 text-xs font-mono">`.
  - Column `actions`: replace icon-only `<Button variant="ghost" size="sm">` with labeled buttons `<Button variant="ghost" size="sm" icon={Edit}>Edit</Button>` and keep delete button icon-only (destructive actions conventionally stay icon-only with accessible aria-label, which is already present).

  Files: `src/modules/furniture/pages/CategoriesPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 6. **CustomersPage — fix Select width and action button consistency**

  Structure already correct.
  - `Select` for role: change `w-full sm:w-44` to `w-auto`.
  - Action column already has `<Button variant="outline" size="sm" icon={Edit}>Edit</Button>` — no change.
  - Delete button remains ghost icon-only — acceptable for destructive action.

  Files: `src/modules/furniture/pages/CustomersPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 7. **PaymentsPage — fix Select width and inline action structure**

  Structure already uses `DataTableCard/DataTableToolbar/DataTableFooter` for the payments list.
  - Remove the extra `<Card className="lg:col-span-2">` around the COD confirm block; replace with the same `DataTableCard` glass shell: `<DataTableCard className="...">` or a plain `div` with the glass classes `rounded-xl border border-white/20 bg-white/70 backdrop-blur-sm shadow-sm`.
  - The payments list itself renders rows as `div` elements (not `<Table>`); keep this layout (it's a card-row design by intent). Verify row hover already matches spec: `hover:bg-indigo-50/30` → change to `hover:bg-violet-50/30` to match spec.

  Files: `src/modules/furniture/pages/PaymentsPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 8. **MessageMonitoringPage — fix icon-only action button in table column**

  The messages table (shown when `tab === "messages"`) renders inside `DataTableCard/DataTableToolbar`. The action column renders `<Button size="sm" variant="ghost" icon={Eye}…>` with no label. Add label: `<Button size="sm" variant="ghost" icon={Eye}>View</Button>`.
  Select for status filter: add `className="w-auto"` or remove explicit width wrapper.

  Files: `src/modules/furniture/pages/MessageMonitoringPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

### Pages that use bare `Card` and must be migrated

- [ ] 9. **ProductsPage — migrate table section to DataTableCard**

  Read the full table/toolbar/footer area in the page (it currently uses a mixture of `Card` wrappers). Replace with:
  ```tsx
  <DataTableCard>
    <DataTableToolbar>
      {/* search Input flex-1 min-w-[200px], category Select w-auto, brand Select w-auto, status Select w-auto, featured Select w-auto, Reset Button ghost sm icon RotateCcw */}
    </DataTableToolbar>
    <Table columns={columns} data={products} … />
    <DataTableFooter>
      <span className="text-sm text-gray-500">Showing {start} to {end} of {total} results</span>
      <Pagination … />
    </DataTableFooter>
  </DataTableCard>
  ```
  - Column for stock count: apply `bg-gray-100 text-gray-700 rounded-md px-2 py-0.5 text-xs font-mono` badge pattern.
  - Action buttons: add text labels to any icon-only action buttons (`<Button variant="ghost" size="sm" icon={Eye}>View</Button>`, `<Button variant="ghost" size="sm" icon={Edit}>Edit</Button>`).
  - Import `DataTableCard, DataTableToolbar, DataTableFooter` (already in `@/components/ui`).
  - Remove any outer `Card` / `CardBody` that was wrapping the table.

  Files: `src/modules/furniture/pages/ProductsPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 10. **BrandsPage — migrate card-grid list section to DataTableCard**

  Brands currently renders in a card grid (`<motion.div className="grid …">`), not a table. The task requires a list table with filter.  
  Replace the `<Card><CardBody>` outer container with a `<DataTableCard>`:
  ```tsx
  <DataTableCard>
    <DataTableToolbar>
      <Input placeholder="Search brands…" flex-1 min-w-[200px] leftIcon={Search} />
    </DataTableToolbar>
    {/* keep the existing card-grid layout inside the body — it is not a standard table, 
        so wrap it in a plain div; do NOT force a Table component onto a grid layout */}
    <div className="p-4">
      {/* existing grid/empty state markup */}
    </div>
  </DataTableCard>
  ```
  Move the `<Input>` search from inside `CardBody` to `DataTableToolbar`.
  Add labeled action buttons: `<Button variant="ghost" size="sm" icon={Edit2}>Edit</Button>` and destructive stays icon-only.
  Import `DataTableCard, DataTableToolbar` from `@/components/ui`; remove `Card, CardBody` import if no longer used.

  Files: `src/modules/furniture/pages/BrandsPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 11. **CouponsPage — migrate coupon list card to DataTableCard**

  The coupon list is in a bare `<Card><CardBody>` with a `divide-y` list. Keep the Validate Coupon tool card as-is (it is a form, not a data list). Replace the second `<Card><CardBody>` (the coupon list) with:
  ```tsx
  <DataTableCard>
    <DataTableToolbar>
      {/* no search filter currently — add an inline search Input to filter coupons client-side */}
      <Input placeholder="Search coupons…" value={search} onChange={…} leftIcon={Search} className="flex-1 min-w-[200px]" />
    </DataTableToolbar>
    <div className="divide-y divide-gray-100 px-4">
      {/* coupon rows — keep existing row markup, update hover to hover:bg-violet-50/30 */}
    </div>
    <DataTableFooter>
      <span className="text-sm text-gray-500">{coupons.length} coupons</span>
    </DataTableFooter>
  </DataTableCard>
  ```
  Add `search` state and filter logic (client-side, by `code`).
  Action buttons: add labels `<Button variant="ghost" size="sm" icon={Edit2}>Edit</Button>`.
  Import `DataTableCard, DataTableToolbar, DataTableFooter, Input` from `@/components/ui`; remove `Card, CardBody` import for the list card.

  Files: `src/modules/furniture/pages/CouponsPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 12. **ShippingRulesPage — migrate shipping rules list card to DataTableCard**

  Same pattern as CouponsPage. The Shipping Fee Calculator tool card stays as-is. Replace the second `<Card><CardBody>` (rule list) with:
  ```tsx
  <DataTableCard>
    <DataTableToolbar>
      <Input placeholder="Search rules…" value={search} onChange={…} leftIcon={Search} className="flex-1 min-w-[200px]" />
    </DataTableToolbar>
    <div className="divide-y divide-gray-100 px-4">
      {/* rule rows */}
    </div>
    <DataTableFooter>
      <span className="text-sm text-gray-500">{rules.length} rules</span>
    </DataTableFooter>
  </DataTableCard>
  ```
  Add `search` state; filter `rules` by `r.name`.
  Action buttons: add label `<Button variant="ghost" size="sm" icon={Edit2}>Edit</Button>`.
  Import `DataTableCard, DataTableToolbar, DataTableFooter, Input, Search` (lucide); remove `Card, CardBody` import for the list card.

  Files: `src/modules/furniture/pages/ShippingRulesPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 13. **ReportsPage — migrate report table area to DataTableCard**

  The reports table (`viewMode === "reports"`) is currently inside a `Card` variant. The report catalog sidebar and the filter form are inside their own `Card` elements — keep those as-is since they are side panels, not data tables.  
  Replace only the data table `Card` (the one that wraps `<Table columns={columns} data={rows} …>` and the pagination area) with `DataTableCard`:
  ```tsx
  <DataTableCard>
    <DataTableToolbar>
      {/* existing filter grid for dates, basis, groupBy, status, search etc. — move here from CardBody */}
    </DataTableToolbar>
    <Table columns={columns} data={rows} … />
    <DataTableFooter>
      <span className="text-sm text-gray-500">Showing … of {result?.total} results</span>
      <Pagination … />
    </DataTableFooter>
  </DataTableCard>
  ```
  Import `DataTableCard, DataTableToolbar, DataTableFooter`; keep `Card, CardHeader, CardBody` for the catalog sidebar and Export History view.

  Files: `src/modules/furniture/pages/ReportsPage.tsx`

  Verify: `npm run build` — no TypeScript errors.

---

## Phase 3 — TechBlog pages

All five TechBlog pages already import and use `DataTableCard / DataTableToolbar / DataTableFooter` correctly. Only style and layout details need fixing.

- [ ] 14. **PostsPage — fix Select width, action button labels, and secondary toolbar row**

  - `Select` for status: change `w-full sm:w-44` to `w-auto`.
  - The quick-filter button row is in a second `div` inside `DataTableToolbar className="space-y-3"`. This two-row toolbar is acceptable; keep it.
  - Action buttons: `submitPostMutation`, `approvePostMutation` buttons are icon-only ghost. Add accessible label text — these are contextual inline buttons; add `title` attributes (already present) and optionally text labels for the most common action `<Button … title="Submit for review"><Send size={15} /></Button>` — keep icon-only here because they are conditional-state quick actions in a narrow column. The main bulk-action buttons already have text. No change needed for inline action column.
  - Bulk selection bar: already has text. No change.

  Files: `src/app/admin/posts/page.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 15. **UsersPage (TechBlog) — fix Select widths and action button labels**

  - Both `Select` components (role, status) have `w-full sm:w-40`; change to `w-auto`.
  - Action column buttons are all icon-only ghosts: Lock/Unlock, Edit, Trash2. Add labels: `<Button variant="ghost" size="sm" icon={Edit}>Edit</Button>`, keep Lock/Unlock and Delete icon-only (they are well-understood with the title attribute already present).
  - Footer already shows `{totalCount} users` left and `<Pagination>` right — matches spec.

  Files: `src/app/admin/users/page.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 16. **CategoriesPage (TechBlog) — fix action button labels and footer**

  - Action column is icon-only Edit/Trash buttons. Add label: `<Button variant="ghost" size="sm" icon={Edit}>Edit</Button>`.
  - Footer currently uses `<DataTableFooter className="flex justify-end">` with only pagination. Add left-side result count: `<span className="text-sm text-gray-500">{filteredCategories.length} categories</span>`.

  Files: `src/app/admin/categories/page.tsx`

  Verify: `npm run build` — no TypeScript errors.

- [ ] 17. **SeoPage — fix toolbar layout and footer text**

  - Current toolbar has `flex-col sm:flex-row sm:items-center justify-between`. Change outer div to `flex flex-wrap items-center gap-3` per spec; keep the tab-switcher on the right.
  - Footer currently shows `Showing {filtered.length} audited posts` and `SEO Health Check`. Reformat: left `<span className="text-sm text-gray-500">Showing {filtered.length} of {seoPosts.length} posts</span>`, right label stays.
  - The `Optimize` action button in the table column is a ghost button with text — already matches spec; no change.

  Files: `src/app/admin/seo/page.tsx`

  Verify: `npm run build` — no TypeScript errors.

---

## Phase 4 — Build verification

- [ ] 18. **Full TypeScript build check**

  Run `npm run build` from the workspace root. All 17 modified files must compile without error. Fix any import or type issues introduced by the structural changes (most likely: unused `Card/CardBody` imports left after migration, or missing `RotateCcw`/`Search` imports in the new filter toolbars for CouponsPage and ShippingRulesPage).

  Files: all files modified in steps 1–17.

  Verify: `npm run build` exits with code 0.

---

## Digest

| File | Block to change | Verification |
|------|----------------|-------------|
| `src/components/ui/DataTableCard.tsx` | `DataTableCard` outer shell classes; `DataTableToolbar` bg/border; `DataTableFooter` bg/border/layout | `npm run build` |
| `src/components/ui/Table.tsx` | `<thead><tr>` classes; `<th>` text classes; `<tbody>` divide color; `<motion.tr>` hover color | `npm run build` |
| `src/components/ui/index.ts` | No change (read-only confirm) | — |
| `src/modules/furniture/pages/OrdersPage.tsx` | Column `items` badge span; `Select` width; hover color on row | `npm run build` |
| `src/modules/furniture/pages/ProductsPage.tsx` | Migrate table+toolbar+footer from bare Card to DataTableCard; stock count badge; action button labels | `npm run build` |
| `src/modules/furniture/pages/CategoriesPage.tsx` | Products count badge; Edit button label | `npm run build` |
| `src/modules/furniture/pages/CustomersPage.tsx` | Select width `w-auto` | `npm run build` |
| `src/modules/furniture/pages/BrandsPage.tsx` | Migrate Card wrapper to DataTableCard; move search to Toolbar; labeled Edit button | `npm run build` |
| `src/modules/furniture/pages/PaymentsPage.tsx` | COD card outer wrapper; row hover color | `npm run build` |
| `src/modules/furniture/pages/ReportsPage.tsx` | Migrate table Card to DataTableCard; move filter form to Toolbar | `npm run build` |
| `src/modules/furniture/pages/MessageMonitoringPage.tsx` | Action button label; Select width | `npm run build` |
| `src/modules/furniture/pages/CouponsPage.tsx` | Migrate coupon list Card to DataTableCard; add search state+filter; labeled Edit button | `npm run build` |
| `src/modules/furniture/pages/ShippingRulesPage.tsx` | Migrate rules list Card to DataTableCard; add search state+filter; labeled Edit button | `npm run build` |
| `src/app/admin/posts/page.tsx` | Select width `w-auto` | `npm run build` |
| `src/app/admin/users/page.tsx` | Select widths `w-auto`; Edit button label | `npm run build` |
| `src/app/admin/categories/page.tsx` | Edit button label; footer result count | `npm run build` |
| `src/app/admin/seo/page.tsx` | Toolbar layout flex; footer text format | `npm run build` |

**Files confirmed not to exist (not in codebase):**
- None — all 24 files listed in the task prompt exist. The 8 `src/app/admin/*/page.tsx` wrappers (`brands`, `orders`, `products`, `customers`, `payments`, `reports`) are thin dynamic-import delegates and need no changes themselves.

**Files confirmed to need no structural changes:**
- `src/app/admin/rbac/page.tsx` — no data table, only permission matrix and role panel
- `src/features/rbac/components/AuditLogTab.tsx` — timeline list, not a filterable data table
- `src/features/rbac/components/UsersTab.tsx` — already uses `<Table>` correctly inside a glass wrapper

**Build command:** `npm run build`  
**Test command:** `npm test` (runs node-based unit tests in `tests/` — not affected by UI changes)
