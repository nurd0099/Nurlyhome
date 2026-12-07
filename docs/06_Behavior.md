# 06 — Жүйе әрекетін модельдеу

## Activity Diagram — студент booking өтінімі
```mermaid
flowchart TD
  A([Бастау]) --> B[Жатақхана detail ашу]
  B --> C[Кіру/шығу күндерін таңдау]
  C --> D{Күндер жарамды ма?}
  D -- Жоқ --> E[Қате хабарын көрсету]
  E --> C
  D -- Иә --> F[Бос bed сұрау]
  F --> G{Кірген студент пе?}
  G -- Жоқ --> H[Login бетіне бағыттау]
  H --> I([Аяқтау])
  G -- Иә --> J{Bed қолжетімді ме?}
  J -- Жоқ --> K[Unavailable күйін көрсету]
  K --> I
  J -- Иә --> L[Төлем тәсілін таңдау]
  L --> M{Kaspi remote пе?}
  M -- Иә --> N[Студент contact нөмірін енгізеді]
  M -- Жоқ --> O[Contact optional validation]
  N --> P[Server Action schema validation]
  O --> P
  P --> Q{Input valid пе?}
  Q -- Жоқ --> R[Validation error redirect]
  R --> I
  Q -- Иә --> S[request_bed_booking RPC]
  S --> T{DB eligibility/date/overlap өтеді ме?}
  T -- Жоқ --> U[DB error → unavailable/failed]
  U --> I
  T -- Иә --> V[Booking + manager notification сақтау]
  V --> W[Account request=sent]
  W --> I
```

## Sequence Diagram — booking request
```mermaid
sequenceDiagram
  actor Student as Студент
  participant UI as Dorm details UI
  participant SA as submitBooking Server Action
  participant Auth as Supabase Auth
  participant Lib as createBookingRequest()
  participant RPC as request_bed_booking RPC
  participant DB as PostgreSQL
  participant Owner as Менеджер notification
  Student->>UI: күн, bed, payment method/contact енгізу
  Student->>SA: form submit
  SA->>SA: Zod schema validation
  SA->>Auth: authenticated user/session алу
  SA->>Lib: booking input
  Lib->>Auth: getUser()
  Lib->>RPC: p_bed_id, dates, method, contact
  RPC->>DB: eligibility/date/45-day/overlap тексеру
  alt validation өтпейді
	DB-->>RPC: error
	RPC-->>Lib: failure
	Lib-->>SA: error code
	SA-->>Student: error route
  else valid
	RPC->>DB: booking және notification transaction
	DB-->>Owner: notification row бар
	RPC-->>Lib: booking id
	Lib-->>SA: success
	SA-->>Student: /account?request=sent
  end
```

## State Diagram — Booking
```mermaid
stateDiagram-v2
  [*] --> pending_review: студент өтінім жібереді
	pending_review --> payment_pending: менеджер approve
  pending_review --> rejected: менеджер reject
  pending_review --> cancelled: студент cancel (рұқсатты кезде)
  approved --> payment_pending: төлем келісімі қажет
	payment_pending --> rejected: менеджер reject
  confirmed --> checked_in: менеджер check-in
  checked_in --> checked_out: менеджер check-out
  rejected --> [*]
  cancelled --> [*]
  checked_out --> [*]
```

**Маңызды:** кодта менеджердің approve әрекеті `payment_pending` күйіне өткізеді, ал `confirmed` күйіне апаратын әрекет пен төлем provider жоқ. `checked_in` RPC тек `succeeded` payment row барда рұқсат береді, сондықтан ақылы/confirmed flow демода толық аяқталмайды.

## State Diagram — Host application
```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> pending_review: host submit
  pending_review --> approved: Super Admin approve
  pending_review --> rejected: Super Admin reject
  pending_review --> changes_requested: Super Admin changes requested
  changes_requested --> pending_review: host resubmit
	approved --> suspended: Super Admin dorm archive action
  suspended --> approved: Super Admin dorm reactivate action
  rejected --> [*]
```

## Сәйкестік ескертпесі
Диаграммалар UI мен server action/RPC-ге негізделген. Production environment-де барлық transition-ды интеграциялық тексеру қажет; диаграмма өздігінен runtime test нәтижесі болып саналмайды.
