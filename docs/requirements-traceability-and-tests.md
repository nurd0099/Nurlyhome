# Nurlyhome — талаптарды қадағалау және тестілеу

**Нұсқа:** 1.1
**Күні:** 2026-11-24
**Ескерту:** FR/NFR идентификаторлары презентацияға ыңғайлы жұмыс нөмірлері ретінде берілді. Егер ресми спецификацияда басқа нөмірлеу болса, ID-лерді соған ауыстыруға болады.

## 0. Апталар бойынша осы уақытқа дейін жасалған жұмыстар

Төмендегі кесте жоба репозиторийіндегі нақты кодқа, құжаттарға және commit тарихына сүйенеді. Апта нөмірі пәннің тапсыру жоспарына сәйкестендірілді; commit даталары Git тарихындағы техникалық даталар.

| Апта | Кезең | Nurlyhome бойынша жасалған жұмыс | Дәлел/файл | Қорғауда айту |
|---|---|---|---|---|
| 5 | Мәселе және шекаралар | Студентке жатақхана іздеу, салыстыру және өтінім беру мақсаты белгіленді; студент, менеджер және Super Admin рөлдері бөлінді. | `MASTER_PROMPT.md`, `README.md`, `DEVELOPMENT_STATUS.md` | «Жүйе жатақхана іздеу мен өтінім беруді қамтиды, ал төлем шлюзі бұл семестрде scope-тан тыс.» |
| 6 | Талаптар | FR/NFR талаптары функционалдарға байланыстырылды: search, auth, booking, manager/admin, validation, security және build. | Осы файлдың FR/NFR матрицасы; `MASTER_PROMPT.md` | «Әр талаптың тексеру критерийі және тест ID-і бар.» |
| 7 | Use Case | Студенттің іздеу/booking, менеджердің өтінім басқару және Admin-нің тексеру сценарийлері кодта іске асырылды. | `src/app/[locale]/dorms/[id]/page.tsx`, `src/app/[locale]/manage/page.tsx`, `src/app/[locale]/admin/page.tsx` | «Негізгі рөлдер нақты экрандармен және server actions-пен байланысқан.» |
| 8 | Деректер моделі | Supabase relational schema, profiles, dormitories, rooms, beds, bookings, reviews, notifications, host_applications және FK/RLS құрылымы қолданылды. | `supabase/migrations/`, `src/lib/bookings.ts`, `src/lib/data.ts` | «Деректер моделі интерфейстегі нақты өрістермен сәйкес келеді.» |
| 9 | Топология және архитектура | Next.js App Router + Server Actions + Supabase Auth/PostgreSQL/Storage архитектурасы қолданылды; UI → action/RPC → database ағыны жасалды. | `README.md`, `src/app/actions*.ts`, `src/lib/supabase.ts` | «Бөлек ойдан шығарылған backend көрсетілмейді: server actions пен Supabase нақты қолданылған.» |
| 10 | Жүйе әрекеті | Booking lifecycle, host application approval, manager approve/reject/check-in/check-out және review status логикасы іске асырылды. | `supabase/migrations/`, `src/app/actions-booking.ts`, `src/app/actions-manager.ts`, `src/app/actions-admin.ts` | «Күй ауысулары server-side тексеріледі.» |
| 11 | Интерфейс құрылымы | Home, Search, Dorm details, Auth, Account, Host, Manage және Admin беттері жасалды; негізгі user flow-лар байланыстырылды. | `src/app/[locale]/`, `src/components/` | «Кемінде бес экраннан тұратын толық навигациялық flow бар.» |
| 12 | Интерфейс. 1-нұсқа | Фильтрлер, amenities checkbox, URL-backed search, profile, review, manager/admin және host интерфейстері жетілдірілді. | `src/components/catalog.tsx`, `src/app/[locale]/account/`, `src/app/[locale]/host/`; commits `3a8f918`, `966b610`, `d5a5ee0` | «Бұл — жұмыс істейтін Next.js интерфейсі; payment gateway ғана mock/manual scope-та.» |
| 13 | Қадағалау және тестілеу | Traceability matrix, 21 test-case, demo checklist жасалды; typecheck/build тексерілді; UTF-8 build қатесі түзетілді. | Осы файл, `docs/presentation-1.8.md`, commit `13dc89d` | «12 FR және NFR талаптары тесттермен қамтылды, production-dependent сценарийлер бөлек белгіленді.» |

### Осы кезеңде нақты орындалған негізгі өзгерістер

- Super Admin MVP, approval queue, dorm archive/activation және audit trail қосылды.
- Authentication/profile persistence түзетілді; студент профилі мен рөлге негізделген рұқсаттар жасалды.
- Search фильтрлері: қала, университет, gender, баға, қашықтық, рейтинг, бос орын, amenities, capacity және sort; таңдалған мәндер URL-ге сақталады.
- Amenities select орнына бірнеше checkbox және AND-фильтрация енгізілді.
- Dorm photos және shared amenities тізімі қосылды; host form-де 8 файлға дейін, әр файлға 25 MB лимит қойылды.
- Booking RPC 45 күн лимитін, overlap және рұқсаттарды тексереді.
- Студент booking кезінде өзінің телефон/Kaspi contact-ын енгізеді; иесі Kaspi нөмірін енгізбейді.
- Manager booking lifecycle және студенттің contact мәліметін көрсету іске асырылды.
- Verified-stay reviews, рейтинг агрегаты және read-only payment history қосылды.
- Соңғы локалды тексеру: typecheck өтті; lint 0 қате/4 ескерту; production build 34 route-пен өтті. Төменде әр команда үшін дәл ағымдағы нәтиже берілген.

### Қоса дайындалған жобалық артефакттар

- 1.1 мәселе, scope, рөлдер және бизнес-процестер: [`01_Problem_and_Scope.md`](./01_Problem_and_Scope.md).
- 1.2 — 12 FR және 6 NFR: [`02_Requirements.md`](./02_Requirements.md).
- 1.3 — Use Case diagram және толық сценарийлер: [`03_Use_Cases.md`](./03_Use_Cases.md).
- 1.4 — entity, ER diagram және Class diagram: [`04_Data_Model.md`](./04_Data_Model.md).
- 1.5 — нақты архитектура және data flow: [`05_Topology_Architecture.md`](./05_Topology_Architecture.md), [`../architecture.mmd`](../architecture.mmd).
- 1.6 — Activity, Sequence және State diagram: [`06_Behavior.md`](./06_Behavior.md).
- 1.7 — Screen map және екі негізгі сценарий: [`07_Interface.md`](./07_Interface.md).
- 1.9 — өзгерістер журналы: [`09_Changes.md`](./09_Changes.md).
- Қорытынды жинақ: [`10_Final.md`](./10_Final.md).

## 1. Талаптарды қадағалау матрицасы

| Талап ID | Use Case | Экран/функция | Деректер мәндігі | Тест-кейс ID |
|---|---|---|---|---|
| FR-01 | Қоғам жатақханаларын табу | Home/Search, каталог | Dormitory, city, university | TC-01, TC-02 |
| FR-02 | Фильтрлер мен сұрыптауды қолдану | Search filters | amenities, gender, price, distance, rating, beds | TC-03, TC-04 |
| FR-03 | Жатақхана мәліметін көру | Dorm details | dormitories, rooms, beds, reviews | TC-05 |
| FR-04 | Студент аккаунтын тіркеу және кіру | Register/Login/Account | auth.users, profiles | TC-06, TC-07 |
| FR-05 | Студент профилін өзгерту | Account profile | full_name, student_number, university, faculty, course, phone | TC-08 |
| FR-06 | Бос орынға өтінім жіберу | Dorm details booking form | bookings, check_in, check_out, student_id | TC-09, TC-10, TC-11 |
| FR-07 | Студенттің төлем байланысын сақтау | Booking form/account | payment_method, payment_contact, student_phone | TC-12 |
| FR-08 | Менеджердің өтінімдерді басқаруы | Manager dashboard | booking status lifecycle | TC-13, TC-14 |
| FR-09 | Иесінің/менеджердің студент мәліметін алуы | Notifications/Manage | notifications, profiles, student contact | TC-15 |
| FR-10 | Жатақхана туралы өтінім беру | Host application | host_applications, photos, amenities | TC-16, TC-17 |
| FR-11 | Супер Admin тексеруі және архивтеу | Admin panel | approval_status, audit log, roles | TC-18 |
| FR-12 | Пікір және рейтинг қою | Account/Dorm details | reviews, dorm rating aggregate | TC-19 |
| NFR-01 | Көптілді және responsive интерфейс | RU/KK/EN, mobile layout | locale, URL | TC-20 |
| NFR-02 | Қауіпсіздік және рұқсаттарды бөлу | RLS, server actions | auth session, role, ownership | TC-07, TC-13, TC-18 |
| NFR-03 | Валидация және файл лимиті | Forms | field constraints, JPG/PNG/WebP, 25 MB | TC-16, TC-17 |
| NFR-04 | Build және қолдау мүмкіндігі | CI/Vercel build | TypeScript, Next.js routes | TC-21 |

## 2. Тест-кейстер

Мәртебе әдейі нақты тексеру нәтижесіне қарай толтырылады. «Өтті» — локалды тексеруде немесе интерфейсте расталған; «Не тексерілді» — production/Supabase деректері қажет.

| ID | Түрі | Байланысты FR/NFR | Алғышарттар | Қадамдар | Күтілетін нәтиже | Нақты нәтиже | Мәртебе |
|---|---|---|---|---|---|---|---|
| TC-01 | Оң | FR-01 | Каталог қолжетімді | Home ашу; қала немесе университет енгізу; іздеуді басу | Сәйкес жатақханалар көрсетіледі | Код пен route бар; браузерлік сценарий осы раундта іске қосылған жоқ | Не тексерілді |
| TC-02 | Теріс | FR-01 | Іздеу экраны ашық | Нәтиже жоқ қала енгізу | Бос күй және түсінікті хабарлама көрсетіледі | Empty state кодта бар; браузерлік сценарий іске қосылған жоқ | Не тексерілді |
| TC-03 | Оң | FR-02 | Бірнеше жатақхана бар | Amenities ішінен екі опция таңдау | Екі ыңғайлылығы да бар объектілер ғана қалады | AND-фильтрация кодта бар; runtime UI тексеруі жоқ | Не тексерілді |
| TC-04 | Шекаралық | FR-02 | Search ашық | Баға 0, distance 0, rating 5 және beds минималды мәндерін енгізу | Рұқсат етілген шекара қабылданады, қате мән қабылданбайды | URL-backed filters іске асқан; production UI тексеруі қажет | Не тексерілді |
| TC-05 | Оң | FR-03 | Каталогта объект бар | Dorm details ашу; фото, адрес, amenities, beds қарау | Объект туралы толық ақпарат ашылады | Detail route build құрамында бар; production data тексерілмеді | Не тексерілді |
| TC-06 | Оң | FR-04 | Supabase Auth бапталған | Міндетті студент өрістерін толтыру; тіркелу; email растау; кіру | Аккаунт құрылады, session ашылып account бетіне кіреді | Auth flow бар; production email/auth end-to-end іске қосылмаған | Не тексерілді |
| TC-07 | Теріс | FR-04, NFR-02 | Қолданушы кірмеген | `/account`, `/manage`, `/admin` беттерін ашу | Login-ге бағыттайды немесе рұқсат бермейді; бөтен PII көрінбейді | Protected route/auth code бар; browser/RLS negative test орындалмаған | Не тексерілді |
| TC-08 | Оң | FR-05 | Supabase қосылған, студент кірген | Profile деректерін өзгерту; сақтау; қайта жүктеу | Өзгерістер сақталып, role өзгермейді | RLS және column grants бар; live DB persistence сынағы қажет | Не тексерілді |
| TC-09 | Оң | FR-06 | Supabase қосылған, студент кірген, бос bed бар | Күн/bed таңдау; request жіберу | Booking pending болып сақталып, account-та көрінеді | Server action/RPC код бар; production E2E сынағы жоқ | Не тексерілді |
| TC-10 | Теріс | FR-06, NFR-03 | Booking формасы ашық | Шығу күнін кіру күнінен бұрын қою | Валидация қатесі, booking жасалмайды | Schema және RPC күнді тексереді; runtime сынағы орындалған жоқ | Не тексерілді |
| TC-11 | Шекаралық | FR-06 | Booking flow қолжетімді | 45 күннен ұзақ диапазон енгізу немесе бір орынға параллель сұрау жіберу | RPC өтінімді қабылдамайды; overlap/45-day қате шығады | DB/RPC шектеулері бар; production тесті қажет | Не тексерілді |
| TC-12 | Оң/шекаралық | FR-07 | Студент booking формасында | `on_site`; `kaspi_remote`; contact 7 таңба; бос және 6 таңба нұсқаларын жіберу | Remote үшін contact 7–24 таңба, бос/қысқа мән қабылданбайды | Server schema min/max тексереді; browser/RPC интеграциялық сынағы орындалмаған | Не тексерілді |
| TC-13 | Оң | FR-08, NFR-02 | Менеджер аккаунты және pending booking бар | Manage ашу; approve/reject; check-in/check-out басу | Тек рұқсатты dorm booking статусы өзгереді | Manager actions/RPC бар | Не тексерілді |
| TC-14 | Теріс | FR-08 | Booking жабылған немесе дұрыс емес transition | Қайта approve/reject немесе жабық booking өзгерту | Action қабылданбайды, статус бұзылмайды | Status transition серверде қорғалған | Не тексерілді |
| TC-15 | Оң | FR-09 | Студент өтінім жіберген | Manager dashboard/notification ашу | ФИО, email, студент телефоны, payment contact көрсетіледі | RPC notification мәтінін қалыптастырады | Не тексерілді |
| TC-16 | Оң | FR-10, NFR-03 | Supabase Auth/Storage қосылған, host кірген | 1–8 JPEG/PNG/WebP файлды, әрқайсысы ≤25 MiB, тікелей Storage-қа жүктеу; өтінім жіберу | Storage object жасалып, өтінім pending review болып сақталады | Direct Storage upload коды мен bucket limit migration қосылған; production migration/upload сынағы қажет | Не тексерілді |
| TC-17 | Теріс/шекаралық | FR-10, NFR-03 | Host form және Storage қосылған | 9-файл; >25 MiB; рұқсат етілмеген формат жіберу | Клиент және Storage қабылдамайды; application жасалмайды | Client/server және bucket MIME/size validation кодта бар; production negative test жоқ | Не тексерілді |
| TC-18 | Оң/қауіпсіздік | FR-11, NFR-02 | Super Admin аккаунты бар | Pending host application ашу; approve/reject/archive; audit log қарау | Тек Super Admin шешім қабылдайды, audit жазылады | Admin queue/audit функционалы бар | Не тексерілді |
| TC-19 | Оң/теріс | FR-12 | Checked-out booking бар | 1–5 рейтинг және мәтін жіберу; рұқсатсыз booking ID қолдану | Өз booking-ке бір пікір сақталады; бөтен booking қабылданбайды | Ownership/status/unique тексерулері бар | Не тексерілді |
| TC-20 | Шекаралық | NFR-01, NFR-04 | Сайт ашық | RU/KK/EN ауыстыру; 360/768/1280px viewport-та form және каталог қарау | Тілге сай мәтін, көлденең overflow жоқ | Locale routes бар; viewport қолмен тексерілмеді | Не тексерілді |
| TC-21 | Регрессиялық | NFR-06 | Репозиторийде код бар | `npm run lint`; `npm run typecheck`; `npm run build` орындау | Үш команда exit code 0 қайтарады | Typecheck өтті; lint 0 қате (4 ескерту); build 34 route-пен өтті | Өтті |
| TC-22 | Теріс/сенімділік | FR-06, NFR-05 | Supabase қосылған, DB/RPC уақытша қолжетімсіз | Booking request жіберу; overlap error туғызу | Бақыланатын error redirect; қайталанған booking жазылмайды | Error mapping және exclusion constraint кодта бар; fault-injection test орындалмаған | Не тексерілді |
| TC-23 | Теріс/құпиялылық | FR-09, NFR-02 | Екі студент және екі dorm бар | Студент A сұранысымен студент B профилін/booking-ін оқу немесе басқа dorm manager ретінде сұрау | Деректерге рұқсат жоқ, жеке деректер ашылмайды | RLS/ownership policies кодта бар; екі аккаунтты production test қажет | Не тексерілді |

## 3. Қамту қорытындысы

- Міндетті функционалдық талаптар: **FR-01…FR-12 — барлығы кемінде бір тестпен қамтылған**.
- Тест саны: **23**.
- Тест жоспары оң сценарийлерді қамтиды: іздеу, фильтр, detail, auth, profile, booking, payment contact, manager, host, review.
- Тест жоспары теріс сценарийлерді қамтиды: бос нәтиже, рұқсатсыз бет, қате күндер, бос payment contact, артық/үлкен/қате файл, рұқсатсыз transition.
- Тест жоспары шекаралық сценарийлерді қамтиды: 0/5 мәндері, 45 күндік лимит, overlap, 8/9 файл, 25 MiB лимит, тіл және mobile layout.
- Production/Supabase E2E және қолмен тексерілмеген сценарийлер әдейі «Не тексерілді» деп белгіленді; кодта болу runtime өтуін дәлелдемейді.

## 4. Prototype пен нақты функцияны ажырату

| Объект | Мәртебе | Презентацияда қалай айту керек |
|---|---|---|
| Home/Search/catalog/detail | Нақты UI және route | «Бұл экрандар жұмыс істейтін интерфейс ретінде көрсетіледі» |
| Auth/profile | Supabase конфигурациясымен нақты | «Persistence Supabase қосылған ортада тексеріледі» |
| Booking overlap/45-day/RLS | Database/RPC деңгейіндегі нақты логика | «Шектеу server-side, тек UI-мен шектелмейді» |
| Manager/Admin workflows | Нақты action/RPC, production дерегі қажет | «Demo аккаунтпен сценарий көрсетіледі» |
| Payment | Gateway емес, manual coordination | «Платформа ақша қабылдамайды; студенттің contact нөмірі ғана сақталады» |
| Photos | Browser-to-Storage upload + owner path validation; Storage bucket 25 MiB/MIME policy migration бар | «Direct upload іске асқан кодта бар; лимиттің live Supabase-та күшіне енгенін migration apply кейін тексеру керек» |
| Email/SMTP | Конфигурацияға тәуелді | «Notification database ішінде; email SMTP қосылғаннан кейін» |
| Payment history | Read-only display | «Төлем провайдері қосылмаған, payment rows ғана көрсетіледі» |
