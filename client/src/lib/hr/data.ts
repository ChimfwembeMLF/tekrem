import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
export const hrOptions = queryOptions({
  queryKey: ['hr-operations'],
  queryFn: async () => {
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) throw new Error('Please sign in again');
    const uid = auth.user.id;
    const results = await Promise.all([
      supabase.rpc('is_admin', { _user_id: uid }),
      supabase.from('employees').select('*').order('full_name'),
      supabase.from('timesheets').select('*').order('work_date', { ascending: false }).limit(1000),
      supabase.from('hr_weeks').select('*').order('week_start', { ascending: false }).limit(1000),
      supabase.from('leave_requests').select('*').order('start_date', { ascending: false }).limit(1000),
      supabase.from('payroll_runs').select('*').order('period', { ascending: false }),
      supabase.from('payroll_items').select('*'),
      supabase.from('projects').select('id,name').order('name'),
      supabase.from('tasks').select('id,title,project_id').order('title'),
      supabase.from('profiles').select('id,full_name'),
      supabase.from('user_roles').select('user_id,role'),
    ]);
    for (const r of results) if (r.error) throw new Error(r.error.message);
    return { uid, admin: results[0].data === true, employees: results[1].data ?? [], time: results[2].data ?? [], weeks: results[3].data ?? [], leave: results[4].data ?? [], runs: results[5].data ?? [], items: results[6].data ?? [], projects: results[7].data ?? [], tasks: results[8].data ?? [], profiles: results[9].data ?? [], roles: results[10].data ?? [] };
  },
});
export async function hrAction(action: string, values: Record<string, string | number | boolean>) {
  if (action === 'link_employee') {
    const { error } = await supabase.rpc('hr_link_employee', { employee: String(values.id), account: String(values.account) });
    if (error) throw new Error(error.message);
    return null;
  }
  const { data, error } = await supabase.rpc('hr_action', { action, p: values });
  if (error) throw new Error(error.message);
  return data;
}