# Pursuit

Pursuit, iş başvurularını ve süreçlerini uçtan uca takip etmek için tasarlanmış, modern ve güvenli bir iş takip uygulamasıdır. Bu proje; Next.js App Router, TypeScript, Tailwind CSS ve Supabase (PostgreSQL) teknolojileri kullanılarak geliştirilmiştir. Proje sadece işlevsel bir araç olmakla kalmayıp, aynı zamanda kurumsal seviyede full-stack mimari kararları sergileyen bir portfolyo çalışmasıdır.

---

## Teknoloji Yığınları

- Framework: Next.js (App Router) - Server Components yapısı ile minimum istemci tarafı JavaScript ve yüksek performans.
- Veritabanı: Supabase (PostgreSQL) - İlişkisel veri tabanı mimarisi ve katı veri kısıtlamaları.
- Kimlik Doğrulama: Supabase Auth - Profiles tablosu ile yerleşik tetikleyici entegrasyonu.
- Veri Mutasyonu: Next.js Server Actions - Standart REST API yükünü ortadan kaldırarak sunucu tarafında güvenli ve izole veri işlemleri.
- Stil: Tailwind CSS - Atomik tasarım sistemi.

---

## Mimari ve Güvenlik Prensipleri

Bu projede, sıradan eğitim projelerinin aksine, üretim ortamına (production-ready) uygun sistem tasarımı tercih edilmiştir:

### 1. Server Actions ile Modern Veri Yönetimi

İstemci tarafında gereksiz state yönetimi kütüphaneleri veya klasik API endpoint'leri (/api/applications) yerine Next.js Server Actions kullanılmıştır. Form verileri doğrudan sunucu runtime'ına şifreli ve güvenli bir sınırda iletilir. Bu sayede tarayıcıya yüklenen JavaScript boyutu ciddi oranda azalır ve revalidatePath kullanılarak arayüzün anında tazelenmesi sağlanır.

### 2. İlişkisel Veritabanı ve Veri Bütünlüğü

Veritabanı katmanı basit bir doküman deposu olarak değil, katı ilişkisel kurallarla yönetilen bir PostgreSQL instance'ı olarak tasarlanmıştır. Kullanıcı silindiğinde, o kullanıcına ait tüm başvurular ve veriler ON DELETE CASCADE kısıtı sayesinde otomatik olarak temizlenir, arkada artık veri (orphaned data) kalması engellenir.

### 3. Veritabanı Seviyesinde Güvenlik (Security Definer ve RLS)

Veritabanındaki tablolar Row Level Security (RLS) ile tamamen zırhlanmıştır. Kullanıcı kayıt anında henüz yetkilendirilmemis anonim bir ziyaretçi olduğu için, profil tablosuna veri yazılabilmesi adına özel bir PostgreSQL trigger'ı ve fonksiyonu tanımlanmıştır.

Bu fonksiyonun, Privilege Escalation (Yetki Yükseltme) ve Search Path Hijacking (Arama Yolu Korsanlığı) gibi siber güvenlik açıklarına yol açmaması için fonksiyon tanımında arama yolu kesin olarak kısıtlanmıştır:

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', '');
  return new;
end;
$$;
```

Bu yapı sayesinde sistemin gizli yönetim anahtarları dışarı sızdırılmadan, anonim isteklerin sadece public şemasındaki ilgili alanla güvenli şekilde konuşması sağlanır.

---

## Veritabanı Şeması

Projenin veri bütünlüğü PostgreSQL seviyesindeki CHECK kısıtlamaları yapılarıyla korunmaktadır:

```sql
-- 1. PROFILES (Kullanıcı Profilleri)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  updated_at timestamp with time zone,
  full_name text,
  avatar_url text
);

-- 2. APPLICATIONS (İş Başvuruları)
create table public.applications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  company_name text not null,
  job_title text not null,
  status text check (status in ('Applied', 'Interviewing', 'Offered', 'Rejected', 'Ignored')) default 'Applied',
  job_url text,
  salary_range text,
  applied_at date default current_date not null,
  rejection_notes text,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);
```

---

## Kurulum ve Yerel Çalıştırma

Projeyi yerel bilgisayarınızda çalıştırmak için aşağıdaki adımları takip edebilirsiniz:

### Gereksinimler

- Node.js (v18 veya üzeri)
- NPM veya PNPM paket yöneticisi
- Aktif bir Supabase projesi

### 1. Repoyu Klonlayın ve Bağımlılıkları Kurun

```bash
git clone [https://github.com/talhakarakoyunlu/pursuit.git](https://github.com/talhakarakoyunlu/pursuit.git)
cd pursuit
npm install
```

### 2. Çevre Değişkenlerini Ayarlayın

Projenin kök dizininde .env.local dosyası oluşturun ve Supabase panelinden aldığınız API anahtarlarini ekleyin:

```env
NEXT_PUBLIC_SUPABASE_URL=[https://proje-id.supabase.co](https://proje-id.supabase.co)
NEXT_PUBLIC_SUPABASE_ANON_KEY=anon-public-key
```

### 3. Veritabanını Hazırlayın

Supabase Dashboard > SQL Editor sekmesine gidin. Yeni bir sorgu açıp yukarıdaki "Veritabanı Şeması" bölümündeki SQL kodlarını çalıştırın. Tabloların yanında RLS korumasının aktif olduğunu doğrulayın.

### 4. Projeyi Ayağa Kaldırın

```bash
npm run dev
```

Tarayıcınızdan http://localhost:3000 adresine giderek uygulamayı görüntüleyebilirsiniz.
