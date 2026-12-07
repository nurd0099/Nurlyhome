-- Public floor map exposes inventory status only, never booking/student details.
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
	and p_check_in=d.semester_start
	and p_check_out=d.semester_end
  order by f.floor_number,r.room_number,b.bed_number;
$$;
revoke all on function public.get_dorm_floor_map(uuid,date,date) from public;
grant execute on function public.get_dorm_floor_map(uuid,date,date) to anon,authenticated;

create or replace function public.get_public_dorm_contact(p_dorm_id uuid)
returns table(contact_phone text)
language sql stable security definer set search_path=public as $$
  select ha.contact_phone
  from public.dormitories d
  join public.host_applications ha on ha.dormitory_id=d.id and ha.status='approved'
  where d.id=p_dorm_id and d.is_active and d.approval_status='approved'
  order by ha.reviewed_at desc nulls last
  limit 1;
$$;
revoke all on function public.get_public_dorm_contact(uuid) from public;
grant execute on function public.get_public_dorm_contact(uuid) to anon,authenticated;

create or replace function public.manager_update_dorm_gallery(p_dorm_id uuid,p_gallery_images text[])
returns void
language plpgsql security definer set search_path=public as $$
declare
  v_actor uuid:=auth.uid();
  v_owner uuid;
  v_path text;
begin
  if v_actor is null then raise exception 'authentication required' using errcode='42501'; end if;
  if cardinality(coalesce(p_gallery_images,'{}')) > 8 then raise exception 'too many images' using errcode='22023'; end if;
  select owner_id into v_owner from public.dormitories where id=p_dorm_id for update;
  if not found then raise exception 'dormitory not found' using errcode='P0002'; end if;
  if not public.is_super_admin() and not public.is_dorm_manager(p_dorm_id) then
	raise exception 'not authorized' using errcode='42501';
  end if;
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

create or replace function public.generate_sherter_inventory(p_dorm_id uuid,p_floor_count integer)
returns integer
language plpgsql security definer set search_path=public as $$
declare
  v_floor integer;
  v_room integer;
  v_bed integer;
  v_floor_id uuid;
  v_room_id uuid;
  v_beds_per_room integer;
  v_total integer:=0;
  v_dorm_name text;
begin
  if not public.is_dorm_manager(p_dorm_id) then raise exception 'not authorized' using errcode='42501'; end if;
  if p_floor_count not between 1 and 50 then raise exception 'invalid floor count' using errcode='22023'; end if;
  select name into v_dorm_name from public.dormitories where id=p_dorm_id for update;
  if not found or v_dorm_name !~* 'шертер|sherter|shelter' then raise exception 'not a Sherter dormitory' using errcode='22023'; end if;
  if exists(select 1 from public.floors where dormitory_id=p_dorm_id) then raise exception 'inventory already exists; edit it manually' using errcode='23505'; end if;
  for v_floor in 1..p_floor_count loop
	insert into public.floors(dormitory_id,floor_number) values(p_dorm_id,v_floor) returning id into v_floor_id;
	for v_room in 1..9 loop
	  v_beds_per_room:=case when v_room<=4 then 4 else 6 end;
	  insert into public.rooms(floor_id,room_number) values(v_floor_id,(v_floor*100+v_room)::text) returning id into v_room_id;
	  for v_bed in 1..v_beds_per_room loop
		insert into public.beds(room_id,bed_number) values(v_room_id,v_bed);
		v_total:=v_total+1;
	  end loop;
	end loop;
  end loop;
	update public.dormitories set room_count=p_floor_count*9,available_beds=v_total,updated_at=now() where id=p_dorm_id;
  insert into public.audit_log(actor_id,action,entity_type,entity_id,details)
	values(auth.uid(),'sherter_inventory_generated','dormitory',p_dorm_id,jsonb_build_object('floors',p_floor_count,'rooms_per_floor',9,'beds_per_floor',46));
  return v_total;
end;
$$;
revoke all on function public.generate_sherter_inventory(uuid,integer) from public;
grant execute on function public.generate_sherter_inventory(uuid,integer) to authenticated;
