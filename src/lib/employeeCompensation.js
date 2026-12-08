import { supabase } from '@/lib/supabase';

export const isCompensationAdmin = (profile) => ['admin', 'superadmin'].includes(profile?.role);

export function parseOptionalPay(value) {
  const input = String(value ?? '').trim();
  if (!input) return null;
  if (!/^(?:\d{1,9}(?:\.\d{0,3})?|\.\d{1,3})$/.test(input)) {
    throw new Error('Enter a non-negative BHD amount with up to 3 decimal places.');
  }
  return Number(input);
}

const payFormatter = new Intl.NumberFormat('en-BH', { maximumFractionDigits: 3 });
export const formatPay = (amount) => payFormatter.format(Number(amount));

export async function getPositionSalaries() {
  const { data, error } = await supabase.from('employee_position_compensation').select('position_id, base_salary');
  if (error) throw error;
  return Object.fromEntries(data.map(({ position_id, base_salary }) => [position_id, base_salary]));
}

export async function getPositionSalary(positionId) {
  if (!positionId) return null;
  const { data, error } = await supabase.from('employee_position_compensation')
    .select('base_salary').eq('position_id', positionId).maybeSingle();
  if (error) throw error;
  return data?.base_salary ?? null;
}

export async function getEmployeeBonus(employeeId) {
  const { data, error } = await supabase.from('employee_salary_bonuses')
    .select('salary_bonus').eq('employee_id', employeeId).maybeSingle();
  if (error) throw error;
  return data?.salary_bonus ?? null;
}

export async function saveEmployeeBonus(employeeId, amount) {
  const table = supabase.from('employee_salary_bonuses');
  const { error } = await (amount == null
    ? table.delete().eq('employee_id', employeeId)
    : table.upsert({ employee_id: employeeId, salary_bonus: amount }));
  if (error) throw error;
}

export async function savePositionWithSalary({ id, departmentId, name, salary }) {
  const { error } = await supabase.rpc('save_employee_position_with_salary', {
    p_position_id: id ?? null,
    p_department_id: departmentId ?? null,
    p_name: name,
    p_base_salary: salary,
  });
  if (error) throw error;
}
