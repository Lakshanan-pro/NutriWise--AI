create table public.journals(id uuid primary key references auth.users on delete cascade, data jsonb not null check(octet_length(data::text)<8000000));
alter table public.journals enable row level security;
create policy own on public.journals for all to authenticated using(auth.uid()=id) with check(auth.uid()=id);
grant select,insert,update,delete on public.journals to authenticated;
create table public.usage_daily(owner_id uuid references auth.users on delete cascade, d date, calls int, primary key(owner_id,d));
alter table public.usage_daily enable row level security;
create function public.allow_vision(owner_id uuid) returns boolean language sql as $$
insert into public.usage_daily values ($1,current_date,1)
on conflict on constraint usage_daily_pkey do update set calls=usage_daily.calls+1 where usage_daily.calls<20 returning true;
$$;
revoke execute on function public.allow_vision from public, anon, authenticated;
grant execute on function public.allow_vision to service_role;
grant all on public.journals,public.usage_daily to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('meal-photos','meal-photos',false,4000000,array['image/jpeg']);
create policy last_photo on storage.objects for all to authenticated
using (bucket_id='meal-photos' and name=auth.uid()::text||'/latest.jpg')
with check (bucket_id='meal-photos' and name=auth.uid()::text||'/latest.jpg');
