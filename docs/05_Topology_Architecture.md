# 05 — Топология және архитектура

## Нақты іске асырылған топология

```mermaid
flowchart LR
  Browser["Браузер<br/>Next.js беттері, клиент UI"]
  Next["Next.js App Router<br/>Server Components + Server Actions<br/>Zod validation, localized redirects"]
  Auth["Supabase Auth<br/>сессия / email verification"]
  DB[("Supabase PostgreSQL<br/>кестелер, RLS, RPC, транзакциялар")]
  Storage[("Supabase Storage<br/>жатақхана фотолары")]
  SMTP["Supabase жобасының SMTP баптауы<br/>Auth email"]

  Browser -->|"HTTPS: бет / форма / сұрау"| Next
  Next -->|"Auth клиенті, cookie-сессия"| Auth
  Next -->|"Supabase session арқылы SELECT/RPC"| DB
  Next -->|"иесінің папкасына upload"| Storage
  Auth -->|"тіркелу/қалпына келтіру хаттары"| SMTP
  DB -->|"RLS және қорғалған RPC нәтижесі"| Next
  Next -->|"бет/redirect және локализацияланған нәтиже"| Browser
```

**Шекара:** бұл Next.js монолитті веб-қосымшасы + Supabase BaaS. Репозиторийде бөлек REST backend, дербес контроллер сервері не платформаішілік queue жоқ. Сондықтан сызбада ойдан шығарылған API микросервисі көрсетілмейді. Form Server Actions — қолданбалы логика шекарасы; DB RPC маңызды транзакцияны және рөлді қайта тексереді.

| Компонент | Жауапкершілігі |
|---|---|
| Browser/UI | RU/KZ/EN беттерін, тізімді, формаларды, бос/қате нәтижені көрсетеді; құпия құқықты өзі шешпейді. |
| Next.js App Router | Server Components арқылы дерек оқиды; Server Actions Zod тексеру мен redirect нәтижесін береді; Supabase сессиясын береді. |
| Supabase Auth | Аккаунт, парольді қауіпсіз сақтау, сессия және SMTP орнатылғандағы растау/қалпына келтіру хаты. |
| PostgreSQL/RLS/RPC | Тұрақты дерек, сыртқы кілттер, рөл/tenant шектеуі, бронь қабаттасуына қарсы constraint және төлем/күй транзакциялары. |
| Supabase Storage | Хост өтініміндегі фотолар; upload пайдаланушы папкасына шектелген. |
| SMTP | Supabase Auth хабарламаларын жеткізудің сыртқы конфигурациясы; бөлек транзакциялық email интеграциясы әзірге жоқ. |

## Қате ағымы және архитектурамен айырма

Server Action қатесі RU/KZ/EN бетіне `?error=...` коды арқылы қайтады; UI оны адамға түсінікті мәтінге айналдырады. Күтпеген DB қатесінің техникалық мәтіні клиентке берілмейді. Қазіргі жүйеде бөлек HTTP REST API жоқ болғандықтан RFC 9457 `application/problem+json` жауабы енгізілмеген; болашақта REST endpoint қосылса, сол endpoint үшін орталық problem-details handler және `traceId` талап етіледі. Бұл — берілген бастапқы диаграммадан нақты іске асыруға бейімделген айырмашылық, іске қосылған компонент ретінде көрсетілмейді.

## Негізгі байланыстардың мақсаты

1. Browser→Next: locale URL-мен экран/форма сұрайды.
2. Next→Auth: кірген пайдаланушыны server-side растау.
3. Next→DB: оқу/жазу; жеке дерек RLS, қауіпті күй ауысуы RPC арқылы қорғалады.
4. Next→Storage: хост фотоларын жүктеу; bucket policy пайдаланушы папкасын шектейді.
5. Auth→SMTP: email растау/қалпына келтіру. SMTP жоқ болса бұл интеграция жұмыс істемейді.
