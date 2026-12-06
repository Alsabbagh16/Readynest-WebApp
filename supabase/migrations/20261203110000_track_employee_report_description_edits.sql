alter table public.employee_reports
  add column if not exists description_edited_at timestamp with time zone;
