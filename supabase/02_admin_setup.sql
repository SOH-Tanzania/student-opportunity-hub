-- Run this only AFTER creating your user in Supabase Authentication > Users.
-- Replace the email below with the exact email used for that Supabase Auth account.
-- This grants the first account Super Admin access.

insert into public.admin_users (user_id, full_name, role)
select id, 'Your Full Name', 'super_admin'
from auth.users
where email = 'REPLACE-WITH-YOUR-EMAIL'
on conflict (user_id) do update
set role = 'super_admin';

-- Verify that the admin record exists:
select au.user_id, au.full_name, au.role, u.email
from public.admin_users au
join auth.users u on u.id = au.user_id;
