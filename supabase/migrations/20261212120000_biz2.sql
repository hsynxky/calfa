-- Küresel araştırma PDF'i: 16 yeni işletme aracı aynı biz_records tablosunu kullanır.
-- Tür listesi araç eklendikçe büyüdüğü için kalıpla sınanır. Yeni işletme türleri ve pilot formunun ilk sorusu eklenir.
alter table public.biz_records drop constraint if exists biz_records_kind_check;
alter table public.biz_records add constraint biz_records_kind_check check (kind ~ '^[a-z_]{2,30}$');

alter table public.stores drop constraint if exists stores_business_check;
alter table public.stores add constraint stores_business_check
  check (business in ('pazaryeri','hizmet','emlak','oto','bayi','etkinlik','kiralama','randevu','restoran','otel','uretim','tur','zincir','uyelik','hepsi'));

alter table public.pilot_applications add column if not exists try_job text check (try_job is null or length(try_job) <= 60);
alter table public.pilot_applications add column if not exists monthly_volume text check (monthly_volume is null or length(monthly_volume) <= 40);
