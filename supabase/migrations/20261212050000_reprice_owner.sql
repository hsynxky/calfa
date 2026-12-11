-- Otomatik fiyat kuralını yalnızca mağaza sahibi açıp değiştirebilir (yöneticiler diğer kuralları yönetmeye devam eder).
create policy "reprice owner insert" on public.rules as restrictive for insert to authenticated
  with check (kind <> 'buybox_reprice' or private.owns_store(store_id));
create policy "reprice owner update" on public.rules as restrictive for update to authenticated
  using (kind <> 'buybox_reprice' or private.owns_store(store_id))
  with check (kind <> 'buybox_reprice' or private.owns_store(store_id));
create policy "reprice owner delete" on public.rules as restrictive for delete to authenticated
  using (kind <> 'buybox_reprice' or private.owns_store(store_id));
