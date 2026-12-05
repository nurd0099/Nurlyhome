# 04 — Деректер моделі

Төмендегі сыныптар нақты Supabase PostgreSQL кестелеріне/рөлдеріне негізделген. Қала мен университет қазір каталогта мәтін атрибуты, бөлек кесте емес; қызметтік мәндіктер қосылмаған.

## Сынып диаграммасы

```mermaid
classDiagram
  class AuthUser {
    +uuid id PK
    +text email
  }
  class Profile {
    +uuid id PK, FK AuthUser
    +user_role role
    +text full_name
    +text student_number
    +text university
    +dorm_gender housing_preference
    +smallint course
    +text phone
  }
  class HostApplication {
    +uuid id PK
    +uuid owner_id FK
    +review_status status
    +text name
    +text city
    +date semester_start
    +date semester_end
  }
  class Dormitory {
    +uuid id PK
    +uuid owner_id FK
    +review_status approval_status
    +boolean is_active
    +numeric semester_price
  }
  class DormMember {
    +uuid dormitory_id PK, FK
    +uuid user_id PK, FK
    +text member_role
  }
  class Floor {
    +uuid id PK
    +uuid dormitory_id FK
    +integer floor_number
  }
  class Room {
    +uuid id PK
    +uuid floor_id FK
    +text room_number
    +numeric semester_price
  }
  class Bed {
    +uuid id PK
    +uuid room_id FK
    +integer bed_number
    +boolean is_active
  }
  class Booking {
    +uuid id PK
    +uuid student_id FK
    +uuid dormitory_id FK
    +uuid bed_id FK
    +date check_in
    +date check_out
    +numeric total_amount
    +booking_status status
  }
  class Payment {
    +uuid id PK
    +uuid booking_id FK
    +text provider
    +payment_status status
    +numeric amount
    +char(3) currency
  }
  class Review {
    +uuid id PK
    +uuid booking_id FK, unique
    +uuid student_id FK
    +uuid dormitory_id FK
    +smallint rating
  }
  class Notification {
    +uuid id PK
    +uuid user_id FK
    +text title
    +timestamptz read_at
  }
  class AuditLog {
    +bigint id PK
    +uuid actor_id FK
    +text action
    +uuid entity_id
    +jsonb details
  }

  AuthUser "1" --> "1" Profile
  Profile "1" --> "0..*" HostApplication : submits
  Profile "1" --> "0..*" Dormitory : owns
  Profile "0..*" --> "0..*" Dormitory : assigned through DormMember
  Dormitory "1" --> "0..*" Floor
  Floor "1" --> "0..*" Room
  Room "1" --> "0..*" Bed
  Profile "1" --> "0..*" Booking : student
  Dormitory "1" --> "0..*" Booking
  Bed "1" --> "0..*" Booking
  Booking "1" --> "0..*" Payment
  Booking "1" --> "0..1" Review
  Profile "1" --> "0..*" Notification
  Profile "1" --> "0..*" AuditLog : actor
```

## Кілттер және байланыстар

| Кесте/мәндік | PK | Негізгі FK және шектеулер |
|---|---|---|
| `profiles` | `id` | `auth.users(id)`; роль enum, профиль өзгерісі баған бойынша шектелген |
| `host_applications` | `id` | `owner_id → profiles`; `dormitory_id → dormitories`; мәртебе enum |
| `dormitories` | `id` | `owner_id → profiles`; жалғыз жатақханада көп қабат (1:N) |
| `dorm_members` | `(dormitory_id,user_id)` | жатақхана мен профиль арасындағы M:N байланыс |
| `floors`, `rooms`, `beds` | `id` | иерархия 1:N; `unique(dormitory_id,floor_number)`, `unique(floor_id,room_number)`, `unique(room_id,bed_number)` |
| `bookings` | `id` | студент, жатақхана, төсек FK; `[check_in,check_out)` интервалдары үшін GiST exclusion constraint |
| `payments` | `id` | `booking_id → bookings`; күй enum, сома >0; `provider='on_site'` жаңа жұмыс ағынында |
| `reviews` | `id` | `booking_id` unique; бір броньға ең көбі бір пікір |
| `notifications` | `id` | `user_id → profiles`; тек иесі оқиды/өзгертеді |
| `audit_log` | identity `id` | актор FK; Super Admin ғана оқиды |

**1:1:** `auth.users` ↔ `profiles` (profile.id бір уақытта PK/FK). **1:N:** жатақхана→қабат→бөлме→төсек; студент→бронь; бронь→төлем жазбалары. **M:N:** профиль↔жатақхана, `dorm_members` арқылы. Бронь мен пікір — 1:0..1, өйткені `reviews.booking_id` unique.

## Консистенттілік

Күй ауысулары RPC арқылы атомарлы орындалады; RLS қосылған. Студенттің жеке дерегі қоғамдық каталогқа кірмейді. Сызбадағы `Payment.provider` бағаны бұрынғы схема нұсқасынан қалған; жаңа жүйеде тек `on_site` мәні пайдаланылады және сыртқы провайдер шақырылмайды.
