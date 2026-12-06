drop policy if exists "Admins can delete employee reports" on public.employee_reports;
create policy "Admins can delete employee reports" on public.employee_reports
  for delete to authenticated using (
    exists (
      select 1 from public.employees admin_employee
      where admin_employee.id = (select auth.uid())
        and admin_employee.role in ('admin', 'superadmin')
    )
  );

grant delete on public.employee_reports to authenticated;
