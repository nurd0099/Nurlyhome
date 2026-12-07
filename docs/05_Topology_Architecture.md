# 05 — Топология және архитектура

## Нақты іске асқан топология

Жоба бөлек REST backend/API Routes қолданбайды. App Router page/server component деректерді сервер жағынан оқиды. Form mutation-дары Next.js Server Actions арқылы орындалады; domain helpers Supabase server client қолданады. Booking/admin сияқты транзакциялық/рөлдік операциялар PostgreSQL RPC-де орындалады.

```mermaid
flowchart LR
  Actors[Студент / Host өтінім беруші / Manager / Super Admin]
  Browser[Browser: Next.js UI<br/>App Router pages + React components<br/>RU/KK/EN, URL query filters]
  Pages[Next.js server pages<br/>read pages and render HTML]
  Actions[Next.js Server Actions<br/>Zod validation, auth session, redirects]
  Lib[Server data helpers<br/>data.ts, bookings.ts, supabase.ts]
  Auth[Supabase Auth<br/>session and user identity]
  Storage[Supabase Storage<br/>dorm photos]
  RPC[PostgreSQL RPC/functions<br/>booking, admin review, manager actions]
	DB[(Supabase PostgreSQL<br/>profiles, dormitories, host_applications,<br/>dorm_members, floors, rooms, beds,<br/>bookings, reviews, notifications, audit_log)]
  NoPay[Payment gateway / SMTP<br/>Not integrated]
  Actors --> Browser
  Browser -->|GET page / filters in URL| Pages
  Pages -->|server-side select| Lib
  Browser -->|form submit| Actions
  Actions -->|getUser / authenticated server client| Auth
	Browser -->|authenticated direct upload| Storage
	Actions -->|validate owner photo paths| Lib
  Actions -->|read/write| Lib
  Lib -->|select/update| DB
  Lib -->|RPC call| RPC
  RPC -->|transactional validation + writes| DB
  DB -->|render/redirect result| Pages
  NoPay -. out of current system scope .- Actors
```

## Компоненттердің жауапкершілігі
| Компонент | Жауапкершілік |
|---|---|
| Browser + React UI | Формаларды, каталогты және рөлдік экрандарды көрсету; фильтр query параметрлерін сақтау. Қауіпсіздік шешімі тек client UI-ге тапсырылмайды. |
| Next.js App Router | Locale routes, server rendering және беттер арасындағы навигация. |
| Server Actions | FormData қабылдау, Zod тексеруі, session/user алу, domain helper/RPC шақыру және нәтижеге redirect. |
| `src/lib/*` | Dorm/profile/booking деректеріне серверден қол жеткізу және Supabase client абстракциясы. |
| Supabase Auth | Аккаунт, сессия және authenticated user identity. |
| PostgreSQL/RPC/RLS | Relational persistence, ownership/role саясаттары, booking overlap және күй ауысулары, audit/notification. |
| Supabase Storage | Dorm photo файлдарын сақтау; object path user ID негізінде жасалады. |
| Payment/SMTP provider | Қазіргі жүйеде қосылмаған; Kaspi manual contact төлем шлюзі емес. |

## Негізгі деректер ағыны
1. **Оқу:** Browser → App Router page → `src/lib/data.ts`/Supabase server client → PostgreSQL → server-rendered page.
2. **Booking:** Browser form → `submitBooking` Server Action → Zod → `createBookingRequest` → Supabase Auth user → `request_bed_booking` RPC → PostgreSQL transaction, booking және manager notification.
3. **Host photo/application:** Host form → `submitHostApplication` → server file limits/type/schema → Supabase Storage upload → `host_applications` insert.
4. **Admin/manager mutation:** Form → Server Action → session/role/ownership-aware RPC/database operation → redirect + updated state.

## Сызбадағы әдейі көрсетілмеген компоненттер
Kaspi Pay gateway, Google Maps, Edge Functions, бөлек API Routes/микросервистер, transactional email және client localStorage persistence жүйенің ағымдағы кодымен расталмағандықтан, архитектураға қосылмады.
