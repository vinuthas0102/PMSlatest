# Project memory

## Product intent & audience

- Project monitoring and contract management dashboard for government infrastructure departments
- Features: hierarchical drill-downs, financial tracking, multi-view data visualization
- High-density, data-rich interface intended for production use

## Brand personality & voice

- Professional, government-grade, utilitarian
- Clarity and precision over decoration

## Visual design & UX direction

- Vite + React with JSX, Tailwind CSS, Lucide React icons; `@/` path alias maps to `src/`
- Modal/popup pattern with dark backdrop for create/edit screens
- Form UX: inline validation with red input border + error message directly below field; validation triggers on blur and submit attempt
- Nested popups (e.g. deviation popup) must stop click-through to parent
- High-density forms (project create/edit has ~37 fields: name, state, district, category, subcategory, manager, email, phone, PIN, dates, duration, financial allocation fields)

## Decisions, constraints & rationale

- **Form sub-components must be defined outside the parent component body** — defining inputs inside the render function causes React to destroy/recreate them on each keystroke, producing the "one word at a time / cursor jumps out" bug
- **Inline validation per field**: required checks, email/phone/PIN format, numeric bounds (no negatives, sensible max), date logic (Valid To > Valid From, Duration ≥ 0), allocation percentages 0–100; block "Finish & Finalize" on invalid, allow "Save Draft" for partial saves
- **Allocation total must sum to 100%**; existing deviation popup for mismatches is retained
- **Modal backdrop must not close on outside click** — only Cancel, X button, or successful save should close the create/edit popup; stray clicks must not discard work

## Open questions & assumptions

- Exact field set and validation rules may evolve beyond the current 37 fields
- Assumed Save Draft skips full validation; confirm if partial validation is desired on draft
- No additional UI packages should be installed unless explicitly requested