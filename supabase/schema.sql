-- Paste this whole file into Supabase > SQL Editor and click Run. Safe to run again (no data is deleted).
create table if not exists profiles(id uuid primary key references auth.users on delete cascade, name text, role text default 'cashier', permissions text[] default '{pos,sales}');
alter table profiles add column if not exists email text;
alter table profiles add column if not exists phone text;
create table if not exists products(id bigint generated always as identity primary key, barcode text unique not null, name text not null, cost numeric default 0, price numeric default 0, stock int default 0, low_stock int default 5, created_at timestamptz default now());
alter table products add column if not exists category text;
alter table products add column if not exists shelf text;
alter table products add column if not exists image text;
create table if not exists sales(id bigint generated always as identity primary key, number text unique, total numeric default 0, discount numeric default 0, cashier_id uuid, cashier_name text, created_at timestamptz default now());
alter table sales add column if not exists client_id text unique;
create table if not exists sale_items(id bigint generated always as identity primary key, sale_id bigint references sales on delete cascade, product_id bigint, name text, qty int, price numeric, cost numeric);
create table if not exists expenses(id bigint generated always as identity primary key, title text, amount numeric, day date default current_date);
alter table expenses add column if not exists category text;
create table if not exists notifications(id bigint generated always as identity primary key, message text, created_at timestamptz default now());
create table if not exists settings(id int primary key default 1 check(id=1), name text default '100 Mart', address text, phone text, logo text);
insert into settings(id,name) values(1,'100 Mart') on conflict do nothing;
create sequence if not exists sale_seq start 1001;

create or replace function has_perm(p text) returns boolean language sql security definer stable as $$
 select exists(select 1 from profiles where id=auth.uid() and (role='admin' or p=any(permissions))) $$;

-- The first user automatically becomes Super Admin
create or replace function public.new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.profiles(id,name,email,role) values(new.id, split_part(new.email,'@',1), new.email,
 case when (select count(*) from public.profiles)=0 then 'admin' else 'cashier' end); return new; end $$;
drop trigger if exists on_user on auth.users;
create trigger on_user after insert on auth.users for each row execute function public.new_user();
insert into profiles(id,name,role) select id,split_part(email,'@',1),'admin' from auth.users where (select count(*) from profiles)=0 order by created_at limit 1;
insert into profiles(id,name) select id,split_part(email,'@',1) from auth.users on conflict do nothing;
update profiles p set email=u.email from auth.users u where p.id=u.id and p.email is null;
update profiles set permissions=array_replace(permissions,'reports','finance');

create or replace function public.ensure_profile() returns void language plpgsql security definer set search_path = public as $$
declare em text;
begin
 if auth.uid() is null then return; end if;
 select email into em from auth.users where id=auth.uid();
 insert into public.profiles(id,name,email,role) values(auth.uid(), split_part(em,'@',1), em,
  case when (select count(*) from public.profiles)=0 then 'admin' else 'cashier' end) on conflict do nothing;
end $$;

-- Create a sale (safe for offline sync: the same cid never creates a duplicate)
drop function if exists create_sale(jsonb,numeric);
create or replace function create_sale(items jsonb, disc numeric, cid text default null, ts timestamptz default null, frc boolean default false) returns bigint language plpgsql security definer as $$
declare sid bigint; i jsonb; p products; tot numeric:=0; nm text; q int; num text; pr numeric; co numeric;
begin
 if not has_perm('pos') then raise exception 'Access denied'; end if;
 if cid is not null then select id into sid from sales where client_id=cid; if sid is not null then return sid; end if; end if;
 select name into nm from profiles where id=auth.uid();
 num:='RCP-'||nextval('sale_seq');
 insert into sales(number,cashier_id,cashier_name,discount,client_id,created_at) values(num,auth.uid(),nm,coalesce(disc,0),cid,coalesce(ts,now())) returning id into sid;
 for i in select * from jsonb_array_elements(items) loop
  q:=(i->>'qty')::int;
  select * into p from products where barcode=i->>'b' for update;
  if p.id is null then continue; end if;
  if not frc and p.stock<q then raise exception 'Not enough stock: %',p.name; end if;
  pr:=coalesce((i->>'price')::numeric,p.price); co:=coalesce((i->>'cost')::numeric,p.cost);
  update products set stock=stock-q where id=p.id;
  insert into sale_items(sale_id,product_id,name,qty,price,cost) values(sid,p.id,p.name,q,pr,co);
  tot:=tot+pr*q;
  if p.stock-q<=p.low_stock then insert into notifications(message) values('Low stock: '||p.name||' ('||(p.stock-q)||' left)'); end if;
 end loop;
 update sales set total=tot-coalesce(disc,0) where id=sid;
 insert into notifications(message) values(coalesce(nm,'Counter')||' sold '||num||' - Rs '||(tot-coalesce(disc,0)));
 return sid;
end $$;

-- Add/update a product (quantity is added to the existing stock)
drop function if exists upsert_product(text,text,numeric,numeric,int,int);
create or replace function upsert_product(b text,n text,c numeric,pr numeric,ls int,qty int,cat text default null,sh text default null,img text default null) returns void language plpgsql security definer as $$
begin
 if not has_perm('products') then raise exception 'Access denied'; end if;
 insert into products(barcode,name,cost,price,low_stock,stock,category,shelf,image) values(b,n,c,pr,ls,qty,cat,sh,img)
 on conflict(barcode) do update set name=excluded.name,cost=excluded.cost,price=excluded.price,low_stock=excluded.low_stock,
  category=excluded.category,shelf=excluded.shelf,image=coalesce(excluded.image,products.image),stock=products.stock+qty;
end $$;

-- Daily sales / cost / expenses (Karachi time)
create or replace function daily_summary(f date, t date) returns table(d_day date, bills bigint, total_sales numeric, total_cost numeric, total_exp numeric)
language sql security definer stable set search_path = public as $$
 select d::date, coalesce(s.bills,0), coalesce(s.sl,0), coalesce(c.cs,0), coalesce(e.ex,0)
 from generate_series(f::timestamp, t::timestamp, interval '1 day') d
 left join (select (created_at at time zone 'Asia/Karachi')::date dy, count(*) bills, sum(total) sl from sales
            where (created_at at time zone 'Asia/Karachi')::date between f and t group by 1) s on s.dy=d::date
 left join (select (x.created_at at time zone 'Asia/Karachi')::date dy, sum(i.qty*i.cost) cs from sale_items i join sales x on x.id=i.sale_id
            where (x.created_at at time zone 'Asia/Karachi')::date between f and t group by 1) c on c.dy=d::date
 left join (select day dy, sum(amount) ex from expenses where day between f and t group by 1) e on e.dy=d::date
 where has_perm('finance') order by d desc $$;

create or replace function prod_notify() returns trigger language plpgsql security definer as $$
begin
 if tg_op='INSERT' then insert into notifications(message) values('Product added: '||new.name);
 else insert into notifications(message) values('Product removed: '||old.name); end if;
 return null; end $$;
drop trigger if exists t_prod on products;
create trigger t_prod after insert or delete on products for each row execute function prod_notify();

-- Security (RLS)
do $$ declare t text; begin
 foreach t in array array['profiles','products','sales','sale_items','expenses','notifications','settings'] loop
  execute format('alter table %I enable row level security',t);
  execute format('drop policy if exists "read" on %I',t);
  execute format('create policy "read" on %I for select to authenticated using(true)',t);
 end loop; end $$;
drop policy if exists "pw" on products;
create policy "pw" on products for all to authenticated using(has_perm('products')) with check(has_perm('products'));
drop policy if exists "ew" on expenses;
create policy "ew" on expenses for all to authenticated using(has_perm('finance')) with check(has_perm('finance'));
drop policy if exists "sw" on settings;
create policy "sw" on settings for all to authenticated using(has_perm('settings')) with check(has_perm('settings'));
drop policy if exists "uw" on profiles;
create policy "uw" on profiles for update to authenticated using((select role from profiles where id=auth.uid())='admin');
do $$ begin alter publication supabase_realtime add table notifications; exception when others then null; end $$;

-- Data API access (needed on new Supabase projects; RLS decides who can see what)
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;
alter default privileges in schema public grant execute on functions to authenticated, service_role;

-- Tell the API about the new tables/functions
notify pgrst, 'reload schema';
