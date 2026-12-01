create or replace function public.can_see_job_in_admin_list(
  p_assignee_ids jsonb,
  p_shared_to_part_time boolean
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select case
      when viewer.role in ('staff', 'employee')
        then coalesce(p_assignee_ids ? viewer.id::text, false)
      when viewer.role = 'superadmin' or viewer.is_superadmin is true
        then true
      when viewer.role = 'admin'
        then coalesce(p_shared_to_part_time, false)
          or coalesce(p_assignee_ids ? viewer.id::text, false)
          or public.has_employee_directory_permission('jobs.view_all', false)
      else coalesce(p_assignee_ids ? viewer.id::text, false)
    end
    from public.employees viewer
    where viewer.id = (select auth.uid())
  ), false);
$$;

revoke execute on function public.can_see_job_in_admin_list(jsonb, boolean) from public, anon;
grant execute on function public.can_see_job_in_admin_list(jsonb, boolean) to authenticated;

-- Shared jobs may have no open slots and therefore fail the public job board policy.
create policy "Admins and assignees can read shared part time jobs"
on public.jobs for select to authenticated
using (
  is_shared_to_part_time is true
  and public.can_see_job_in_admin_list(to_jsonb(assigned_employees_ids), true)
);

create or replace function public.get_admin_list_jobs()
returns setof public.jobs
language sql
stable
security invoker
set search_path = ''
as $$
  select job.*
  from public.jobs job
  where public.can_see_job_in_admin_list(
    to_jsonb(job.assigned_employees_ids),
    job.is_shared_to_part_time
  );
$$;

revoke execute on function public.get_admin_list_jobs() from public, anon;
grant execute on function public.get_admin_list_jobs() to authenticated;
drop function if exists public.can_see_job_in_admin_list(jsonb);

notify pgrst, 'reload schema';
