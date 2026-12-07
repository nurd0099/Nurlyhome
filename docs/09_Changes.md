# Nurlyhome — өзгерістер журналы

Бұл журнал 5-аптадан бастап орындалған негізгі өзгерістерді пәннің 1.9 талабына сәйкестендіреді. Git commit-тері техникалық дәлел ретінде көрсетілді.

| Кезең | Күні | Өзгеріс | Себебі | Әсер еткен құжаттар/бөліктер | Дәлел |
|---|---|---|---|---|---|
| 5–6 | 2026-11-23 | Студенттік housing платформасының негізгі scope-ы, auth/profile persistence және demo listing flow бекітілді. | Негізгі проблема мен рөлдерді іске асыру. | `MASTER_PROMPT.md`, `README.md`, auth/profile/data қабаты | `3760af9` |
| 7–8 | 2026-11-23 | Super Admin MVP, approval queue, dorm application review, audit және role management қосылды. | Жатақхана жарияланымдарын модерациялау және рұқсаттарды бөлу. | `src/app/[locale]/admin/`, `src/app/actions-admin.ts`, Supabase migrations | `682c017`, `ea49548`, `266647a` |
| 9–10 | 2026-11-23 | Amenities, dorm photos және payment foundation қосылды; каталогта amenities фильтрлері біріктірілді. | Жатақхананы сипаттау және іздеуді жақсарту. | `src/lib/amenities.ts`, catalog, host form, migrations | `1bf7644`, `3a8f918` |
| 11–12 | 2026-11-24 | Студент payment моделіне ауыстырылды: студент өзінің contact нөмірін енгізеді, менеджерге студент мәліметтері жіберіледі. | Иесі Kaspi нөмірін енгізетін қате модельді жою. | booking action/RPC, manage/account, migration `202610270008` | `0a9c373` |
| 12 | 2026-11-24 | Host формасынан payment method және Kaspi нөмірі толығымен алынды. | Төлем тәсілі студенттің booking flow-ында ғана таңдалуы тиіс. | `src/components/host-application-form.tsx`, `src/app/actions-host.ts` | `966b610` |
| 12 | 2026-11-24 | Host photo лимиті бір файлға 5 MB-тан 25 MB-қа өзгертілді. | Үлкенірек жатақхана фотоларын қабылдау. | Host form labels, `actions-host.ts` server validation | `d5a5ee0` |
| 13 | 2026-11-24 | Dorm details page UTF-8 кодировкасы түзетілді. | Vercel build `stream did not contain valid UTF-8` қатесі. | `src/app/[locale]/dorms/[id]/page.tsx` | `13dc89d`; `npm run build` өтті |
| 13 | 2026-11-24 | Requirements traceability, 21 test-case және презентация сценарийі дайындалды. | 1.8 талабына және қорғауға дайындалу. | `docs/requirements-traceability-and-tests.md`, `docs/presentation-1.8.md` | Құжаттар репозиторийде |
| 13 | 2026-11-24 | Жобаны 1.1–1.9 рубрикасына сәйкестендіру үшін scope, 12 FR/6 NFR, Use Case, ER/Class, архитектура, Activity/Sequence/State, Screen Map және final package құжаттары қосылды; трассировка 23 test-case-ке жаңартылды. | Қорғауда талаптан кодқа дейінгі байланысты көрсету және нақты жүзеге аспаған интеграцияларды ашық белгілеу. | `docs/01_Problem_and_Scope.md` … `docs/10_Final.md`, `architecture.mmd`, `docs/requirements-traceability-and-tests.md` | Тек локалды құжаттау; production feature бар дегенді білдірмейді |
| 13 | 2026-11-24 | Host photos үшін Server Action multipart жолы тікелей authenticated Supabase Storage upload-қа ауыстырылды; server action photo path ownership-ті тексереді; bucket-ке 25 MiB және MIME шектеуі бар migration қосылды. | Next.js request body шегінен тәуелсіз 25 MiB файлды қолдау және storage policy-де лимитті мәжбүрлеу. | `src/components/host-application-form.tsx`, `src/app/actions-host.ts`, `supabase/migrations/202610270009_photo_storage_limit.sql` | Typecheck/lint/build локалды тексерілді; migration live Supabase-та қолданылғаны расталмаған |

## Әр өзгерістің әсерін бағалау

- **Деректер моделі:** booking payment contact және student phone өрістері қосылды; ескі owner Kaspi моделінің қолданылуы тоқтатылды.
- **Интерфейс:** host form қарапайымданды; booking form студенттің payment contact-ын қабылдайды.
- **Қауіпсіздік:** студент мәліметтері authenticated user арқылы server-side алынады; рөлдер мен ownership тексеріледі.
- **Тестілеу:** әр өзгеріс typecheck/build арқылы тексерілді; production-dependent сценарийлер тест құжатында бөлек белгіленді.
- **Шектеу:** Kaspi Pay gateway, автоматты payout және SMTP production интеграциялары іске қосылмаған.
