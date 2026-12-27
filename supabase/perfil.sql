-- Perfil novo (27/12/2026): avatar pronto ou foto própria, uma frase e o "assistindo agora".
-- Quem vê: só quem já vê o seu apelido (sua bolha, quem assiste junto, quem escolhe junto com você). Regra can_see_profile de seguranca.sql.
-- Um comando completo por linha. Rodar no SQL Editor do Supabase do Pós-Crédito.
alter table public.profiles add column if not exists avatar text check (avatar is null or avatar ~ '^(a([1-9]|10)|sublu|foto:[0-9]{10,13})$');
alter table public.profiles add column if not exists bio text check (bio is null or char_length(bio) <= 80);
alter table public.profiles add column if not exists watching_key text check (watching_key is null or watching_key ~ '^(movie|tv):[0-9]{1,9}$');
alter table public.profiles add column if not exists watching_title text check (watching_title is null or char_length(watching_title) <= 120);
alter table public.profiles add column if not exists watching_poster text check (watching_poster is null or watching_poster ~ '^/[A-Za-z0-9_-]{4,80}\.(jpg|png|webp)$');
-- Fotos: pasta fechada (não pública), até 200 KB, só imagem. O app reduz a foto no aparelho para 256 x 256 antes de enviar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('avatares', 'avatares', false, 204800, array['image/webp', 'image/jpeg']) on conflict (id) do update set public = false, file_size_limit = 204800, allowed_mime_types = array['image/webp', 'image/jpeg'];
-- Cada pessoa só mexe na própria pasta (avatares/<id da pessoa>/...)
drop policy if exists "avatar envia o proprio" on storage.objects;
create policy "avatar envia o proprio" on storage.objects for insert to authenticated with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatar troca o proprio" on storage.objects;
create policy "avatar troca o proprio" on storage.objects for update to authenticated using (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatar apaga o proprio" on storage.objects;
create policy "avatar apaga o proprio" on storage.objects for delete to authenticated using (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);
-- Ver a foto: a própria pessoa e quem já pode ver o perfil dela (mesma regra do apelido)
drop policy if exists "avatar ve quem pode" on storage.objects;
create policy "avatar ve quem pode" on storage.objects for select to authenticated using (case when bucket_id = 'avatares' and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' then public.can_see_profile(((storage.foldername(name))[1])::uuid) else false end);
