# 03 — Use Case модельдері

## Use Case диаграммасы
```mermaid
flowchart LR
  Student[Студент]
  Applicant[Host өтінім беруші]
  Manager[Жатақхана менеджері]
  Admin[Super Admin]
  subgraph NH[Nurlyhome веб-жүйесі]
	UC1((UC-01 Іздеу және фильтрлеу))
	UC2((UC-02 Жатақхана мәліметін көру))
	UC3((UC-03 Booking request жіберу))
	UC4((UC-04 Профиль және review басқару))
	UC5((UC-05 Жатақхана ұсыну))
	UC6((UC-06 Inventory және booking басқару))
	UC7((UC-07 Жатақхананы тексеру/модерациялау))
  end
  Student --> UC1
  Student --> UC2
  Student --> UC3
  Student --> UC4
  Applicant --> UC5
  Manager --> UC6
  Admin --> UC7
```

## UC-01 — Жатақхана табу және салыстыру
- **Актер:** Студент немесе қонақ.
- **Мақсат:** Қала/университет пен қосымша критерийлерге сай жатақхана табу.
- **Алғышарт:** Home/Search route қолжетімді.
- **Негізгі сценарий:** Search ашу → қала/университет және фильтрлерді таңдау → нәтиже тізімін қарау → жатақхана detail ашу.
- **Балама/қате:** Нәтиже жоқ болса empty state көрсетіледі; data fetch қатесі болса ескерту/қате күйі көрсетіледі.
- **Нәтиже:** Таңдалған query URL-де сақталып, сәйкес каталог көрсетіледі.
- **Қатысты талаптар:** FR-01, FR-02, FR-03.

## UC-02 — Студент booking request жіберу
- **Актер:** Кірген студент; менеджер — алушы.
- **Мақсат:** Таңдалған bed үшін жарамды күндермен өтінім сақтау.
- **Алғышарт:** Auth session бар; жатақхана approved/active; сұралған күндерге bed қолжетімді.
- **Негізгі сценарий:** Detail ашу → күндерді таңдау → бос bed тексеру → bed таңдау → төлем тәсілін таңдау → `kaspi_remote` болса студент өз contact нөмірін енгізу → submit → server action schema validation → user-ді Supabase Auth-тен анықтау → `request_bed_booking` RPC → DB eligibility/overlap/45-day тексеруі → booking пен manager notification сақтау → account бетіне redirect.
- **Балама/қате:** Кірмеген болса login; invalid date/contact болса validation; bed бос болмаса unavailable; Supabase орнатылмаса setup error. DB transaction сәтсіз болса booking жасалмайды.
- **Нәтиже:** Pending booking және менеджерге студент деректері бар notification. Төлем gateway іске қосылмаған; ақша алынбайды.
- **Қатысты талаптар:** FR-06, FR-07, FR-09, NFR-02, NFR-05.

## UC-03 — Host өтінімін беру және тексеру
- **Негізгі актерлер:** Host өтінім беруші, Super Admin.
- **Алғышарт:** Өтінім беруші кірген; міндетті property деректері бар.
- **Негізгі сценарий:** `/host` form толтыру → amenity таңдау → максимум 8 фото тіркеу → server-side size/type/schema validation → storage upload → `host_applications` pending review күйінде сақталады → Admin review жасайды.
- **Балама/қате:** 8-ден көп файл, 25 MiB-тан үлкен файл, рұқсат етілмеген MIME немесе invalid field болса submit қабылданбайды. Upload қатесі болса өтінім аяқталмаған күйде қалады.
- **Нәтиже:** Өтінім admin queue-ға түседі; мақұлданған соң manager мүшелігі беріледі.
- **Қатысты талаптар:** FR-10, FR-11, NFR-02, NFR-03.

## UC-04 — Менеджер booking-ті өңдеу
- **Актер:** Жатақхана менеджері.
- **Алғышарт:** Кірген user менеджер ретінде `dorm_members`-те тіркелген; booking сол dorm-ға тиесілі.
- **Негізгі сценарий:** Manage ашу → booking және студент contact деректерін көру → approve/reject → қажет кезде check-in/check-out.
- **Балама/қате:** Мүшелік жоқ, басқа dorm booking-і немесе заңсыз transition болса сервер әрекетті қабылдамайды.
- **Нәтиже:** Booking мәртебесі рұқсат етілген келесі күйге өтеді; журнал/notification ережелері орындалады.
- **Қатысты талаптар:** FR-08, FR-09, NFR-02, NFR-05.

## UC-05 — Super Admin жатақхананы модерациялау
- **Актер:** Super Admin.
- **Алғышарт:** Auth session және `super_admin` рөлі бар.
- **Негізгі сценарий:** Admin queue ашу → өтінім деректерін қарау → approve/reject/changes requested таңдау → шешімді RPC арқылы сақтау → audit log жаңарту.
- **Балама/қате:** Қате ID, қайталанған/рұқсатсыз шешім болса action қате күйіне redirect жасайды.
- **Нәтиже:** Өтінім мәртебесі жаңарады; approved property жарияланады және manager мүшелігі беріледі.
- **Қатысты талаптар:** FR-11, NFR-02.

## Экран/Use Case сәйкестігі
| Use Case | Экрандар |
|---|---|
| UC-01 | Home, Search, catalog |
| UC-02 | Dorm details, Account |
| UC-03 | Host, Admin |
| UC-04 | Manage |
| UC-05 | Admin |
