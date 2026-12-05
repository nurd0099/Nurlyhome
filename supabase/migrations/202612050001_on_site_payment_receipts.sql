-- This project records payments received at the dorm; it does not process online payments.
alter table public.host_applications
  drop constraint if exists host_applications_payment_method_check;
alter table public.dormitories
  drop constraint if exists dormitories_payment_method_check;
alter table public.bookings
  drop constraint if exists bookings_payment_method_check;

update public.host_applications set payment_method = 'on_site' where payment_method <> 'on_site';
update public.dormitories set payment_method = 'on_site' where payment_method <> 'on_site';
update public.bookings set payment_method = 'on_site' where payment_method <> 'on_site';
insert into public.payments(booking_id, provider, status, amount, currency)
select b.id, 'on_site', 'pending', b.total_amount, b.currency
from public.bookings b
where b.status = 'payment_pending'
  and not exists (select 1 from public.payments p where p.booking_id = b.id);

alter table public.host_applications
  add constraint host_applications_payment_method_check check (payment_method = 'on_site');
alter table public.dormitories
  add constraint dormitories_payment_method_check check (payment_method = 'on_site');
alter table public.bookings
  add constraint bookings_payment_method_check check (payment_method = 'on_site');

create or replace function public.request_bed_booking(
  p_bed_id uuid,
  p_check_in date,
  p_check_out date,
  p_payment_method text default 'on_site',
  p_payment_contact text default null
) returns uuid
language plpgsql security definer set search_path=public as $$
declare
  v_user uuid := auth.uid();
  v_dorm uuid;
  v_price numeric;
  v_gender public.dorm_gender;
  v_role public.user_role;
  v_booking uuid;
  v_term_start date;
  v_term_end date;
  v_student_pref public.dorm_gender;
begin
  if v_user is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_payment_method <> 'on_site' then raise exception 'only on-site payment is supported' using errcode = '22023'; end if;
  if nullif(trim(coalesce(p_payment_contact, '')), '') is not null then
    raise exception 'payment contact details are not collected' using errcode = '22023';
  end if;
  if p_check_in < current_date or p_check_in > current_date + 45 or p_check_out <= p_check_in then
    raise exception 'invalid dates' using errcode = '22023';
  end if;
  select role, housing_preference into v_role, v_student_pref
  from public.profiles where id = v_user;
  if v_role is distinct from 'student' then raise exception 'student account required' using errcode = '42501'; end if;
  select f.dormitory_id, coalesce(r.semester_price, d.semester_price), d.gender, d.semester_start, d.semester_end
    into v_dorm, v_price, v_gender, v_term_start, v_term_end
  from public.beds b
  join public.rooms r on r.id = b.room_id
  join public.floors f on f.id = r.floor_id
  join public.dormitories d on d.id = f.dormitory_id
  where b.id = p_bed_id and b.is_active and r.is_active and d.is_active and d.approval_status = 'approved'
  for update of b;
  if v_dorm is null then raise exception 'bed unavailable' using errcode = 'P0001'; end if;
  if p_check_in <> v_term_start or p_check_out <> v_term_end then
    raise exception 'booking dates must match the published semester dates' using errcode = '22023';
  end if;
  if v_gender <> 'mixed' and (v_student_pref is null or v_student_pref not in (v_gender, 'mixed')) then
    raise exception 'housing preference does not match this dorm type' using errcode = '22023';
  end if;
  insert into public.bookings(student_id, dormitory_id, bed_id, check_in, check_out, total_amount, status, payment_method)
  values(v_user, v_dorm, p_bed_id, p_check_in, p_check_out, v_price, 'pending_review', 'on_site')
  returning id into v_booking;
  insert into public.payments(booking_id, provider, status, amount, currency)
  select v_booking, 'on_site', 'pending', total_amount, currency
  from public.bookings where id = v_booking;
  insert into public.notifications(user_id, title, body)
  select m.user_id, 'New booking request', 'A student has requested a bed.'
  from public.dorm_members m where m.dormitory_id = v_dorm;
  return v_booking;
exception when exclusion_violation then
  raise exception 'bed unavailable for selected dates' using errcode = '23P01';
end;
$$;

create or replace function public.cancel_booking_request(p_booking_id uuid) returns void
language plpgsql security definer set search_path=public as $$
declare
  v_booking public.bookings%rowtype;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id and student_id = auth.uid()
  for update;
  if not found then raise exception 'booking not found' using errcode = 'P0002'; end if;
  if v_booking.status not in ('pending_review', 'approved', 'payment_pending') then
    raise exception 'booking cannot be cancelled' using errcode = '22023';
  end if;
  if exists (select 1 from public.payments where booking_id = p_booking_id and status = 'succeeded') then
    raise exception 'paid bookings cannot be cancelled through this flow' using errcode = '22023';
  end if;
  update public.bookings set status = 'cancelled', updated_at = now() where id = p_booking_id;
  update public.payments set status = 'cancelled', updated_at = now()
  where booking_id = p_booking_id and status = 'pending';
  insert into public.audit_log(actor_id, action, entity_type, entity_id)
  values(auth.uid(), 'cancel_booking', 'booking', p_booking_id);
end;
$$;

create or replace function public.manager_update_booking(p_booking_id uuid, p_decision text, p_reason text default '') returns void
language plpgsql security definer set search_path=public as $$
declare
  v_booking public.bookings%rowtype;
  v_next public.booking_status;
begin
  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found or not public.is_dorm_manager(v_booking.dormitory_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_decision = 'approve' and v_booking.status = 'pending_review' then v_next := 'payment_pending';
  elsif p_decision = 'reject' and v_booking.status in ('pending_review', 'approved', 'payment_pending') then v_next := 'rejected';
  elsif p_decision = 'check_in' and v_booking.status = 'confirmed'
    and exists (select 1 from public.payments where booking_id = p_booking_id and status = 'succeeded') then v_next := 'checked_in';
  elsif p_decision = 'check_out' and v_booking.status = 'checked_in' then v_next := 'checked_out';
  else raise exception 'invalid booking transition' using errcode = '22023';
  end if;

  update public.bookings
  set status = v_next,
      rejection_reason = case when v_next = 'rejected' then left(coalesce(p_reason, ''), 1000) else rejection_reason end,
      updated_at = now()
  where id = p_booking_id;
  if v_next = 'rejected' then
    update public.payments set status = 'cancelled', updated_at = now()
    where booking_id = p_booking_id and status = 'pending';
  end if;
  insert into public.notifications(user_id, title, body)
  values(
    v_booking.student_id,
    'Booking status updated',
    'Your booking status is now ' || v_next::text ||
      case when v_next = 'rejected' and coalesce(p_reason, '') <> '' then ': ' || left(p_reason, 500) else '' end
  );
  insert into public.audit_log(actor_id, action, entity_type, entity_id, details)
  values(auth.uid(), 'booking_status_changed', 'booking', p_booking_id, jsonb_build_object('status', v_next));
end;
$$;

create or replace function public.manager_record_on_site_payment(p_booking_id uuid, p_amount numeric) returns void
language plpgsql security definer set search_path=public as $$
declare
  v_booking public.bookings%rowtype;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;
  if not found or not public.is_dorm_manager(v_booking.dormitory_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if v_booking.status <> 'payment_pending' then
    raise exception 'booking is not awaiting payment' using errcode = '22023';
  end if;
  if p_amount is null or p_amount <> v_booking.total_amount then
    raise exception 'received amount must match the booking total' using errcode = '22023';
  end if;

  update public.payments
  set status = 'succeeded', updated_at = now()
  where booking_id = p_booking_id and provider = 'on_site' and status = 'pending';
  if not found then raise exception 'expected pending payment record was not found' using errcode = 'P0002'; end if;
  update public.bookings
  set status = 'confirmed', updated_at = now()
  where id = p_booking_id;
  insert into public.notifications(user_id, title, body)
  values(v_booking.student_id, 'Payment received', 'The dorm manager recorded your on-site payment.');
  insert into public.audit_log(actor_id, action, entity_type, entity_id, details)
  values(
    auth.uid(),
    'on_site_payment_received',
    'booking',
    p_booking_id,
    jsonb_build_object('amount', v_booking.total_amount, 'currency', v_booking.currency)
  );
end;
$$;

grant execute on function public.request_bed_booking(uuid, date, date, text, text) to authenticated;
grant execute on function public.cancel_booking_request(uuid) to authenticated;
grant execute on function public.manager_update_booking(uuid, text, text) to authenticated;
grant execute on function public.manager_record_on_site_payment(uuid, numeric) to authenticated;
