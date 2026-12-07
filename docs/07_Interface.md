# 07 — Интерфейс және экрандар картасы

## Экрандар картасы
```mermaid
flowchart TD
  Home[Home /locale] --> Search[Search /locale/search]
  Search --> Detail[Dorm details /locale/dorms/id]
  Detail --> Login[Login /locale/auth/login]
  Login --> Account[Account /locale/account]
  Account --> Detail
  Header[Header / locale navigation] --> Host[Host application /locale/host]
  Host --> Login
  Host --> Admin[Admin /locale/admin]
  Header --> Manage[Manager /locale/manage]
  Header --> Auth[Register / Recover / Update password]
  Auth --> Account
```

## Экрандар талаптармен байланысы
| Экран | Негізгі мазмұн/әрекет | FR | Use Case | Қалыпты/бос/қате күйі |
|---|---|---|---|---|
| Home | Іздеу бастау, ұсынылған объектілер | FR-01 | UC-01 | Каталог қате/бос болса түсіндірме күй |
| Search | Фильтр, сорт, каталог, URL query | FR-01, FR-02 | UC-01 | Нәтиже жоқ күй қарастырылған |
| Dorm details | Сипаттама, amenities, beds, дата, booking form, reviews | FR-03, FR-06, FR-07, FR-12 | UC-02 | Бос bed, demo object және auth жоқ жағдайлары |
| Auth | Register/login/recover | FR-04 | UC-02/UC-03 | Schema және auth error redirect |
| Account | Profile, bookings, notifications, reviews, payment read-only | FR-05, FR-06, FR-12 | UC-02 | Empty booking/review list жағдайы |
| Host | Property form/photo upload | FR-10 | UC-03 | Invalid fields/photo/upload қатесі |
| Manage | Inventory және booking transition | FR-08, FR-09 | UC-04 | Manager мүшелігі болмаса қорғалады; no bookings күйі |
| Admin | Review queue, admin actions, audit | FR-11 | UC-05 | Unauthorized user-ге кіру жабық; queue бос болуы мүмкін |

## Екі толық интерфейс сценарийі
1. **Студент:** Home → Search filters → Dorm details → register/login → күн/bed таңдау → contact/payment method енгізу → Account-та өтінімді көру.
2. **Жатақхананы жариялау/басқару:** Host form → application pending → Super Admin review → approve → manager membership → Manage inventory → booking status өңдеу.

Бірінші/екінші сценарийдің database persistence бөлігі Supabase credentials/migrations және тиісті рөлдік тест деректеріне тәуелді; demo ортада модельденген күйді нақты persistence ретінде көрсетпеу керек.
