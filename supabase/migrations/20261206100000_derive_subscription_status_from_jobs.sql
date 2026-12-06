create or replace function public.get_subscription_dashboard()
returns table(
  client_id uuid,
  client_name text,
  phone text,
  plan_type text,
  subscription_days_per_week integer,
  hourly_rate numeric,
  status public.subscription_status,
  manually_paused boolean,
  last_clean_date timestamp with time zone,
  subscription_started_at timestamp with time zone,
  latest_subscription_purchase_ref_id text,
  payment_retention_score numeric,
  service_fulfillment_score numeric,
  payment_history jsonb,
  service_history jsonb
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.can_manage_subscriptions() then
    raise exception 'Subscription Management permission required.';
  end if;

  return query
  select
    profiles.id,
    coalesce(nullif(trim(concat_ws(' ', profiles.first_name, profiles.last_name)), ''), profiles.email, 'Unnamed Client'),
    coalesce(profiles.phone::text, ''),
    profiles.subscription_plan_type,
    profiles.subscription_days_per_week,
    case when coalesce(latest_invoice.hours, 0) > 0
      then round(coalesce(latest_invoice.paid_amount, 0) / latest_invoice.hours, 3)
      else 0
    end,
    case
      when profiles.subscription_manually_paused is true then 'paused'
      when exists (
        select 1
        from public.purchases subscription_purchase
        join public.jobs job on job.purchase_ref_id::text = subscription_purchase.purchase_ref_id::text
        where subscription_purchase.user_id = profiles.id
          and subscription_purchase.is_subscription is true
          and lower(trim(coalesce(job.status, ''))) = 'scheduled'
          -- The job calendar stores Bahrain wall-clock values with a UTC suffix.
          and job.preferred_date >= ((statement_timestamp() at time zone 'Asia/Bahrain') at time zone 'UTC')
      ) then 'active'
      when latest_service.expected_jobs > 0
        and (
          select count(*)
          from jsonb_array_elements(latest_service.service_history) slot
          where slot ->> 'status' = 'completed'
        ) >= latest_service.expected_jobs then 'unbooked'
      when profiles.subscription_status = 'expiring' then 'expiring'
      else 'active'
    end::public.subscription_status,
    coalesce(profiles.subscription_manually_paused, false),
    profiles.subscription_last_clean_date,
    profiles.subscription_started_at,
    latest_invoice.purchase_ref_id,
    coalesce(payments.score, 0),
    coalesce(latest_service.service_score, 0),
    coalesce(payments.history, '[]'::jsonb),
    coalesce(latest_service.service_history, '[]'::jsonb)
  from public.profiles profiles
  left join lateral (
    select purchase.purchase_ref_id::text, purchase.paid_amount, purchase.hours
    from public.purchases purchase
    where purchase.user_id = profiles.id
      and purchase.is_subscription = true
    order by purchase.created_at desc, purchase.purchase_ref_id desc
    limit 1
  ) latest_invoice on true
  left join lateral (
    select
      round(
        100 * count(*) filter (where actual.status = 'paid')::numeric / greatest(1, count(*)),
        1
      ) as score,
      jsonb_agg(
        jsonb_build_object(
          'period_start', actual.created_at,
          'status', actual.status,
          'purchase_ref_id', actual.purchase_ref_id
        )
        order by actual.created_at
      ) as history
    from (
      select
        purchase.purchase_ref_id::text as purchase_ref_id,
        purchase.created_at,
        case
          when lower(coalesce(purchase.status, '')) in ('paid', 'completed', 'confirmed') then 'paid'
          when lower(coalesce(purchase.status, '')) = 'partially paid' then 'partial'
          when lower(coalesce(purchase.status, '')) in ('failed', 'cancelled', 'refunded') then 'failed'
          else 'pending'
        end as status
      from public.purchases purchase
      where purchase.user_id = profiles.id
        and purchase.is_subscription = true
      order by purchase.created_at desc, purchase.purchase_ref_id desc
      limit 4
    ) actual
  ) payments on true
  left join lateral public.get_subscription_purchase_service(latest_invoice.purchase_ref_id) latest_service on true
  where profiles.is_subscriber = true
  order by profiles.subscription_started_at desc nulls last, profiles.id;
end;
$$;
