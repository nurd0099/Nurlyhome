# 04 — Деректер моделі

## Негізгі мәндіктер
| Entity | Негізгі атрибуттар | PK/FK және түсініктеме |
|---|---|---|
| Profile | full_name, phone, student_number, university, faculty, course, role | PK/FK `id → auth.users.id`; auth user-мен 1:1 |
| HostApplication | owner_id, status, property fields, reviewer_id, dormitory_id | PK `id`; FK owner/reviewer → profiles; approved property-мен optional FK |
| Dormitory | owner_id, name, city, university, gender, price, dates, amenities, approval_status | PK `id`; owner → profiles |
| DormMember | dormitory_id, user_id, member_role | Composite PK `(dormitory_id,user_id)`; dormitory/profile арасындағы M:N link |
| Floor | dormitory_id, floor_number | PK `id`; FK → dormitories |
| Room | floor_id, room_number, price, amenities | PK `id`; FK → floors |
| Bed | room_id, bed_number, is_active | PK `id`; FK → rooms |
| Booking | student_id, dormitory_id, bed_id, dates, amount, status | PK `id`; FK → profiles, dormitories, beds; date overlap exclusion constraint |
| Payment | booking_id, provider/reference, amount, status | PK `id`; FK → bookings. Қазіргі workflow ақша қабылдамайды |
| Review | booking_id, student_id, rating, text, status | PK `id`; FK → bookings/profiles; бір booking-ке бір review constraint |
| Notification | user_id, title, body, read_at | PK `id`; FK → profiles |
| AuditLog (`audit_log`) | actor_id, action, entity_type, entity_id, details | PK `id` bigint; optional FK actor_id → profiles; JSONB details |
| PaymentWebhookEvent | provider, event_id, received_at | Composite PK `(provider,event_id)`; idempotency support table, provider integration жоқ |

## Байланыстар

```mermaid
erDiagram
  AUTH_USER ||--|| PROFILE : owns
  PROFILE ||--o{ HOST_APPLICATION : submits
  PROFILE ||--o{ DORMITORY : owns
  PROFILE ||--o{ DORM_MEMBER : membership
  DORMITORY ||--o{ DORM_MEMBER : has
  DORMITORY ||--o{ FLOOR : contains
  FLOOR ||--o{ ROOM : contains
  ROOM ||--o{ BED : contains
  PROFILE ||--o{ BOOKING : requests
  DORMITORY ||--o{ BOOKING : receives
  BED ||--o{ BOOKING : reserved_for
  BOOKING ||--o{ PAYMENT : may_have
  BOOKING ||--o| REVIEW : may_receive
  PROFILE ||--o{ REVIEW : writes
  PROFILE ||--o{ NOTIFICATION : receives
  PROFILE o|--o{ AUDIT_LOG : performs
  AUDIT_LOG {
	bigint id PK
	uuid actor_id FK
	string action
	string entity_type
	uuid entity_id
	jsonb details
  }
  PAYMENT_WEBHOOK_EVENT {
	string provider PK
	string event_id PK
	timestamptz received_at
  }
```

## Мәндік Class Diagram
```mermaid
classDiagram
  class Profile {
	+uuid id
	+user_role role
	+string full_name
	+string phone
	+string student_number
	+string university
	+string faculty
	+smallint course
  }
  class HostApplication {
	+uuid id
	+uuid owner_id
	+review_status status
	+string name
	+string city
	+date semester_start
	+date semester_end
  }
  class Dormitory {
	+uuid id
	+uuid owner_id
	+string name
	+string city
	+dorm_gender gender
	+numeric semester_price
	+review_status approval_status
	+boolean is_active
  }
  class DormMember {
	+uuid dormitory_id
	+uuid user_id
	+string member_role
  }
  class Floor { +uuid id; +int floor_number }
  class Room { +uuid id; +string room_number; +numeric semester_price }
  class Bed { +uuid id; +int bed_number; +boolean is_active }
  class Booking {
	+uuid id
	+uuid student_id
	+uuid dormitory_id
	+uuid bed_id
	+date check_in
	+date check_out
	+booking_status status
	+string payment_method
	+string payment_contact
  }
  class Payment { +uuid id; +payment_status status; +numeric amount }
  class Review { +uuid id; +int rating; +string text; +review_status status }
  class Notification { +uuid id; +string title; +string body; +timestamptz read_at }
  class AuditLog { +bigint id; +uuid actor_id; +string action; +string entity_type; +uuid entity_id; +jsonb details }
  class PaymentWebhookEvent { +string provider; +string event_id; +timestamptz received_at }
  Profile "1" --> "0..*" HostApplication : submits
  Profile "1" --> "0..*" Dormitory : owns
  Profile "*" --> "*" Dormitory : DormMember
  Dormitory "1" --> "0..*" Floor
  Floor "1" --> "0..*" Room
  Room "1" --> "0..*" Bed
  Profile "1" --> "0..*" Booking : student
  Dormitory "1" --> "0..*" Booking
  Bed "1" --> "0..*" Booking
  Booking "1" --> "0..*" Payment
  Booking "1" --> "0..1" Review
  Profile "1" --> "0..*" Review
  Profile "1" --> "0..*" Notification
  Profile "0..1" --> "0..*" AuditLog : actor
```

## Кілттер/шектеулер
- `profiles.id` — Supabase `auth.users.id`-ке тең PK/FK.
- `dorm_members(dormitory_id,user_id)` — composite PK және рөлдік байланыс.
- `floors(dormitory_id,floor_number)`, `rooms(floor_id,room_number)`, `beds(room_id,bed_number)` бірегей.
- Booking үшін `check_out > check_in`; `prevent_bed_date_overlap` GiST exclusion constraint бір bed/date диапазонының қайталануын тоқтатады.
- Рейтинг 0–5 аралығында; курсы 1–12; баға/available counts теріс болмайды.
- `notifications` және `audit_log` — домен оқиғаларын жеткізу/аудиттеу үшін қолданылатын техникалық мәндіктер.
