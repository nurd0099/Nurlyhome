create or replace function public.get_dorm_floor_map(p_dorm_id uuid,p_check_in date,p_check_out date)
returns table(floor_id uuid,floor_number integer,room_id uuid,room_number text,bed_id uuid,bed_number integer,bed_status text,semester_price numeric,room_amenities text[])
language sql stable security definer set search_path=public as $$
  select f.id,f.floor_number,r.id,r.room_number,b.id,b.bed_number,
	case
	  when not b.is_active or not r.is_active then 'closed'
	  when exists (
		select 1 from public.bookings x
		where x.bed_id=b.id and x.status='checked_in'
		  and daterange(x.check_in,x.check_out,'[)') && daterange(p_check_in,p_check_out,'[)')
	  ) then 'occupied'
	  when exists (
		select 1 from public.bookings x
		where x.bed_id=b.id
		  and x.status in ('pending_review','approved','payment_pending','confirmed')
		  and daterange(x.check_in,x.check_out,'[)') && daterange(p_check_in,p_check_out,'[)')
	  ) then 'reserved'
	  else 'available'
	end,
	coalesce(r.semester_price,d.semester_price),r.amenities
  from public.beds b
  join public.rooms r on r.id=b.room_id
  join public.floors f on f.id=r.floor_id
  join public.dormitories d on d.id=f.dormitory_id
  where d.id=p_dorm_id
	and d.is_active
	and d.approval_status='approved'
	and p_check_in >= d.semester_start
	and p_check_out <= d.semester_end
	and p_check_in < p_check_out
  order by f.floor_number,r.room_number,b.bed_number;
$$;
revoke all on function public.get_dorm_floor_map(uuid,date,date) from public;
grant execute on function public.get_dorm_floor_map(uuid,date,date) to anon,authenticated;

create or replace function public.get_public_dorm_floors(p_dorm_id uuid)
returns table(floor_id uuid,floor_number integer)
language sql stable security definer set search_path=public as $$
  select f.id,f.floor_number
  from public.floors f
  join public.dormitories d on d.id=f.dormitory_id
  where d.id=p_dorm_id and d.is_active and d.approval_status='approved'
  order by f.floor_number;
$$;
revoke all on function public.get_public_dorm_floors(uuid) from public;
grant execute on function public.get_public_dorm_floors(uuid) to anon,authenticated;

create or replace function public.manager_update_dorm_gallery(p_dorm_id uuid,p_gallery_images text[])
returns void
language plpgsql security definer set search_path=public as $$
declare
  v_actor uuid:=auth.uid();
  v_owner uuid;
  v_path text;
begin
  if v_actor is null then raise exception 'authentication required' using errcode='42501'; end if;
  if not public.is_super_admin() then raise exception 'super admin required' using errcode='42501'; end if;
  if cardinality(coalesce(p_gallery_images,'{}')) > 8 then raise exception 'too many images' using errcode='22023'; end if;
  select owner_id into v_owner from public.dormitories where id=p_dorm_id for update;
  if not found then raise exception 'dormitory not found' using errcode='P0002'; end if;
  foreach v_path in array coalesce(p_gallery_images,'{}') loop
	if v_path !~ ('^https?://[^/]+/storage/v1/object/public/dorm-photos/(' || v_owner::text || '|' || v_actor::text || ')/[A-Za-z0-9._-]+$') then
	  raise exception 'invalid owner-scoped photo path' using errcode='22023';
	end if;
  end loop;
  update public.dormitories
  set gallery_images=coalesce(p_gallery_images,'{}'),cover_image=p_gallery_images[1],updated_at=now()
  where id=p_dorm_id;
  insert into public.audit_log(actor_id,action,entity_type,entity_id,details)
  values(v_actor,'dorm_gallery_updated','dormitory',p_dorm_id,jsonb_build_object('image_count',cardinality(coalesce(p_gallery_images,'{}'))));
end;
$$;
revoke all on function public.manager_update_dorm_gallery(uuid,text[]) from public;
grant execute on function public.manager_update_dorm_gallery(uuid,text[]) to authenticated;

drop policy if exists "Owners can upload dorm photos" on storage.objects;
create policy "Super admins can upload dorm photos"
on storage.objects for insert to authenticated
with check (bucket_id='dorm-photos' and public.is_super_admin());

drop policy if exists "Owners can delete dorm photos" on storage.objects;
create policy "Super admins can delete dorm photos"
on storage.objects for delete to authenticated
using (bucket_id='dorm-photos' and public.is_super_admin());
