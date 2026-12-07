# 08 — Матрица трассировки и тестирование

Полный журнал тест-кейсов TC-01…TC-23, условия запуска, expected result және ағымдағы статустар [`requirements-traceability-and-tests.md`](./requirements-traceability-and-tests.md) файлында. Төменде талаптардың код/экран/тестке байланысы берілген.

| Талап | Use Case | Экран/модуль | Деректер мәндігі | Тесттер |
|---|---|---|---|---|
| FR-01 | UC-01 | Home/Search/Catalog | Dormitory | TC-01, TC-02 |
| FR-02 | UC-01 | Search filters + URL query | Dormitory/amenities | TC-03, TC-04 |
| FR-03 | UC-01 | Dorm details | Dormitory/Bed/Review | TC-05 |
| FR-04 | UC-02 | Auth routes | Profile/Auth user | TC-06, TC-07 |
| FR-05 | UC-02 | Account | Profile | TC-08 |
| FR-06 | UC-02 | Dorm details/booking form | Booking/Bed | TC-09, TC-10, TC-11, TC-22 |
| FR-07 | UC-02 | Booking form/account | Booking payment contact | TC-12 |
| FR-08 | UC-04 | Manage | DormMember/Booking | TC-13, TC-14, TC-23 |
| FR-09 | UC-02/UC-04 | Notifications/Manage | Notification/Profile | TC-15, TC-23 |
| FR-10 | UC-03 | Host | HostApplication/Storage object | TC-16, TC-17 |
| FR-11 | UC-03/UC-05 | Admin | HostApplication/AuditLog | TC-18 |
| FR-12 | UC-02 | Account/Dorm details | Review/Booking | TC-19 |
| NFR-01 | UC-01…UC-05 | Localized responsive UI | Locale | TC-20 |
| NFR-02 | All protected use cases | Server Actions/RLS/RPC | Auth/Profile/DormMember | TC-07, TC-13, TC-18, TC-23 |
| NFR-03 | UC-02/UC-03 | Booking/Host forms + Storage | Booking/HostApplication | TC-10, TC-12, TC-16, TC-17 |
| NFR-04 | All UI use cases | RU/KK/EN routes | Locale | TC-20, TC-21 |
| NFR-05 | UC-02/UC-04 | Server errors + DB constraints | Booking/Notification | TC-11, TC-14, TC-22 |
| NFR-06 | Барлық route | TypeScript + Next.js build/lint | Application | TC-21 |

## Нақты тексерілгені
- `npm run typecheck` — өтті.
- `npm run lint` — 0 қате, 4 `no-img-element` ескертуі (`src/app/[locale]/[slug]/page.tsx`).
- `npm run build` — 34 route құрастырылды.
- Supabase migrations, Storage quota/MIME policy, Auth, booking overlap concurrency және рольдік шектеулер live Supabase жобасында end-to-end тексерілген жоқ; тест кестесінде оларды «Не тексерілді» деп белгілеу керек.
