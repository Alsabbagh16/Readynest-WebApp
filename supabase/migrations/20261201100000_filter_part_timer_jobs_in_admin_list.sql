-- Read employee roles and part-time flags even when employee RLS only exposes the viewer.
create or replace function public.can_see_job_in_admin_list(p_assignee_ids jsonb)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select case
      when viewer.role not in ('staff', 'employee') then true
      when p_assignee_ids ? viewer.id::text then true
      else not exists (
        select 1
        from public.employees assignee
        where p_assignee_ids ? assignee.id::text
          and (
            assignee.is_part_timer is true
            or lower(regexp_replace(trim(coalesce(assignee.position, '')), '\s+', ' ', 'g')) in (
              'part timer', 'part-timer', 'part-time', 'part time', 'part-time cleaner', 'part time cleaner'
            )
          )
      )
    end
    from public.employees viewer
    where viewer.id = (select auth.uid())
  ), false);
$$;

-- Preserve jobs RLS and keep the extra visibility rule scoped to the admin Jobs List.
create or replace function public.get_admin_list_jobs()
returns setof public.jobs
language sql
stable
security invoker
set search_path = ''
as $$
  select job.*
  from public.jobs job
  where public.can_see_job_in_admin_list(to_jsonb(job.assigned_employees_ids));
$$;

revoke execute on function public.can_see_job_in_admin_list(jsonb) from public, anon;
revoke execute on function public.get_admin_list_jobs() from public, anon;
grant execute on function public.can_see_job_in_admin_list(jsonb) to authenticated;
grant execute on function public.get_admin_list_jobs() to authenticated;

notify pgrst, 'reload schema';
