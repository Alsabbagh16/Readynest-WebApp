-- Separate salary data from the employee and position rows used by staff views.
create table public.employee_position_compensation (
  position_id uuid primary key references public.employee_positions(id) on delete cascade,
  base_salary numeric(12,3) not null check (base_salary >= 0 and base_salary < 1000000000)
);

create table public.employee_salary_bonuses (
  employee_id uuid primary key references public.employees(id) on delete cascade,
  salary_bonus numeric(12,3) not null check (salary_bonus >= 0 and salary_bonus < 1000000000)
);

create function public.can_access_employee_compensation(p_write boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.employees employee
    where employee.id = (select auth.uid())
      and employee.role in ('admin', 'superadmin')
  ) and (not p_write or public.has_employee_directory_permission('employees.create', true));
$$;

revoke execute on function public.can_access_employee_compensation(boolean) from public, anon;
grant execute on function public.can_access_employee_compensation(boolean) to authenticated;

alter table public.employee_position_compensation enable row level security;
alter table public.employee_salary_bonuses enable row level security;
revoke all on public.employee_position_compensation, public.employee_salary_bonuses from anon, authenticated;
grant select, insert, update, delete on public.employee_position_compensation, public.employee_salary_bonuses to authenticated;

create policy "Admins read position base salaries" on public.employee_position_compensation
  for select to authenticated using ((select public.can_access_employee_compensation(false)));
create policy "Employee administrators manage position base salaries" on public.employee_position_compensation
  for all to authenticated using ((select public.can_access_employee_compensation(true)))
  with check ((select public.can_access_employee_compensation(true)));
create policy "Admins read employee bonuses" on public.employee_salary_bonuses
  for select to authenticated using ((select public.can_access_employee_compensation(false)));
create policy "Employee administrators manage employee bonuses" on public.employee_salary_bonuses
  for all to authenticated using ((select public.can_access_employee_compensation(true)))
  with check ((select public.can_access_employee_compensation(true)));

create function public.save_employee_position_with_salary(
  p_position_id uuid, p_department_id uuid, p_name text, p_base_salary numeric
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved_position_id uuid;
begin
  if not public.can_access_employee_compensation(true) then
    raise exception 'Employee compensation permission required.';
  end if;

  if p_position_id is null then
    insert into public.employee_positions (department_id, name, sort_order)
    select p_department_id, trim(p_name), coalesce(max(sort_order), -1) + 1
    from public.employee_positions
    where department_id = p_department_id
    returning id into saved_position_id;
  else
    update public.employee_positions
    set name = trim(p_name)
    where id = p_position_id
    returning id into saved_position_id;
    if not found then raise exception 'Position not found.'; end if;
  end if;

  if p_base_salary is null then
    delete from public.employee_position_compensation where position_id = saved_position_id;
  else
    insert into public.employee_position_compensation (position_id, base_salary)
    values (saved_position_id, p_base_salary)
    on conflict (position_id) do update set base_salary = excluded.base_salary;
  end if;

  return saved_position_id;
end;
$$;

revoke execute on function public.save_employee_position_with_salary(uuid, uuid, text, numeric) from public, anon;
grant execute on function public.save_employee_position_with_salary(uuid, uuid, text, numeric) to authenticated;
