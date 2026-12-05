# 06 — Жүйе әрекеті және күйлер

## Activity Diagram: брондау және жатақханада төлем

```mermaid
flowchart TD
  A([Бастау: студент орын таңдайды]) --> B{Кірген студент пе?}
  B -- Жоқ --> X[Кіруді талап ету]
  B -- Иә --> C[Форма деректерін Zod тексереді]
  C --> D{Күн/орын жарамды ма?}
  D -- Жоқ --> E[Қате күйін көрсету]
  D -- Иә --> F[RPC рөлді, 45 күнді, семестрді, үйлесімділікті тексереді]
  F --> G{Бос орын және талаптар дұрыс па?}
  G -- Жоқ --> E
  G -- Иә --> H[DB транзакциясы: бронь + pending/on_site төлем + менеджер хабарламасы]
  H --> I[Менеджер өтінімді қарайды]
  I --> J{Шешім}
  J -- Қабылдамау --> K[Бронь rejected, pending төлем cancelled, audit]
  J -- Мақұлдау --> L[Бронь payment_pending]
  L --> M[Студент менеджерге жатақханада төлейді]
  M --> N[Менеджер нақты алынған соманы растайды]
  N --> O{Менеджер тағайындалған ба, күй/сома дұрыс па?}
  O -- Жоқ --> P[Транзакция кері қайтады, қате көрсетіледі]
  O -- Иә --> Q[DB транзакциясы: төлем succeeded, бронь confirmed, хабарлама + audit]
  Q --> R[Менеджер check-in, кейін check-out жасайды]
  R --> S([Аяқталды])
```

## Sequence Diagram: төлемді белгілеу

```mermaid
sequenceDiagram
  actor Manager as Жатақхана менеджері
  participant UI as Next.js Manage беті
  participant Action as recordOnSitePayment Server Action
  participant DB as Supabase RPC/PostgreSQL
  participant Student as Студент аккаунты
  Manager->>UI: Алынған толық соманы растау
  UI->>Action: bookingId, amount, confirmed
  Action->>Action: Zod пішімін тексеру
  Action->>DB: manager_record_on_site_payment(...)
  DB->>DB: броньды lock ету, assigned manager тексеру
  DB->>DB: payment_pending және сома дәлдігі тексеру
  alt барлығы жарамды
    DB->>DB: payment succeeded + booking confirmed
    DB->>DB: notification + audit log
    DB-->>Action: commit
    Action-->>UI: paymentRecorded redirect
    UI-->>Manager: Сәтті нәтиже
  else құқық/күй/сома қате немесе қайталау
    DB-->>Action: transaction error
    Action-->>UI: error redirect
    UI-->>Manager: Қате; күй өзгермеді
  end
```

## Рұқсат етілген күй ауысулары

| Нысан | Бастапқы күй | Оқиға/шарт | Келесі күй |
|---|---|---|---|
| Жатақхана өтінімі | `pending_review` | Super Admin approve | `approved` + жария жатақхана/менеджер мүшелігі |
| Жатақхана өтінімі | `pending_review` | Super Admin reject / corrections | `rejected` / `changes_requested` |
| Бронь | `pending_review` | Менеджер approve | `payment_pending` |
| Бронь | `pending_review`, `payment_pending` | Менеджер reject | `rejected` |
| Бронь | `pending_review`, `approved`, `payment_pending` | Студент cancel, төленбеген | `cancelled` |
| Бронь | `payment_pending` | Тағайындалған менеджер толық соманы алғанын белгілейді | `confirmed` |
| Бронь | `confirmed` | Тағайындалған менеджер check-in | `checked_in` |
| Бронь | `checked_in` | Тағайындалған менеджер check-out | `checked_out` |
| Төлем | `pending` | Бронь қабылданбады/тоқтатылды | `cancelled` |
| Төлем | `pending` | Тағайындалған менеджер алған соманы белгілейді | `succeeded` |

`checked_out`, `rejected`, `cancelled` — осы ағында терминал күй. Онлайн төлем/webhook күйі жоқ. DB-де өтінім күйін еркін update етуге болмайды; RPC рөл мен алдыңғы күйді тексереді.
