/*
# Allow project form fields to be saved

1. Purpose
   The project create/edit form submits the complete CMS project header, but a
   previous security migration granted INSERT and UPDATE only for the original
   PMS columns. Supabase therefore rejects valid project form submissions with
   an Unauthorized response before the row can be saved.

2. Modified table
   - `public.projects`
   - Restore client INSERT and UPDATE access only for fields that the project
     create/edit form is intended to enter or change.
   - Include the workflow `status` field used by Save Draft and Finish &
     Finalize, and `lifecycle_status` used by the existing lifecycle controls.

3. Security boundaries
   - Keep system-generated identity fields `id`, `seq_no`, and `code` out of
     UPDATE access. `seq_no` and `code` remain INSERT-only because the create
     flow assigns them.
   - Keep derived progress, billing, payment, delay, deviation, and audit
     fields out of client writes. These remain database-managed or are changed
     through their existing controlled paths.
   - RLS policies are unchanged. The existing single-tenant demo application
     continues to use the anon and authenticated roles.

4. Data safety
   - No rows are inserted, updated, or deleted.
   - Existing column values and constraints are preserved.
   - The migration is idempotent: the permissions are reset to the intended
     allowlist and then granted again.
*/

REVOKE INSERT, UPDATE ON public.projects FROM anon, authenticated;

GRANT INSERT (
  seq_no,
  code,
  title,
  description,
  project_type,
  project_code,
  segment_id,
  client_name,
  contract_type_id,
  scheme_id,
  tender_ref_number,
  site_city,
  region_id,
  site_address_a,
  site_address_b,
  pin_code,
  engineer_incharge_id,
  phone_number,
  email_id,
  work_category_id,
  state,
  district,
  category,
  subcategory,
  start_date,
  duration_days,
  mbook_entry,
  project_value,
  workorder_value,
  security_deposit,
  sd_bg_number,
  sd_bg_valid_from,
  sd_bg_valid_to,
  claim_period_upto,
  drawing_pct,
  supply_pct,
  civil_pct,
  manpower_pct,
  others_pct,
  manager,
  remarks,
  status
) ON public.projects TO anon, authenticated;

GRANT UPDATE (
  title,
  description,
  project_type,
  project_code,
  segment_id,
  client_name,
  contract_type_id,
  scheme_id,
  tender_ref_number,
  site_city,
  region_id,
  site_address_a,
  site_address_b,
  pin_code,
  engineer_incharge_id,
  phone_number,
  email_id,
  work_category_id,
  state,
  district,
  category,
  subcategory,
  start_date,
  duration_days,
  mbook_entry,
  project_value,
  workorder_value,
  security_deposit,
  sd_bg_number,
  sd_bg_valid_from,
  sd_bg_valid_to,
  claim_period_upto,
  drawing_pct,
  supply_pct,
  civil_pct,
  manpower_pct,
  others_pct,
  manager,
  remarks,
  status,
  lifecycle_status
) ON public.projects TO anon, authenticated;