import { notFound } from "next/navigation";
import { isLocale, dictionaries } from "@/lib/i18n";
import { exampleDorms } from "@/lib/dorms";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Catalog } from "@/components/catalog";
import { getAvailableBeds, getPublicDorms } from "@/lib/data";
import { hasSupabaseConfig } from "@/lib/supabase";

const messages = {
  ru: {
    listingError: "Не удалось загрузить реальные общежития. Показаны демонстрационные карточки.",
    dateMismatch: "Заявки доступны только на полный семестр. Даты должны совпадать с датами семестра общежития.",
    availabilityError: "Не удалось проверить наличие мест для части общежитий. Результаты могут быть неполными.",
    login: "Войдите, чтобы отправить заявку.",
    unavailable: "Место уже занято на эти даты. Обновите поиск.",
    requestError: "Не удалось отправить заявку. Проверьте даты и настройки.",
    liveNotice: "Показаны только одобренные объекты; свободные места проверяются по выбранному семестру.",
    demoNotice: "Демонстрационный режим: карточки не являются реальными объектами и не подтверждают наличие мест."
  },
  kk: {
    listingError: "Нақты жатақханаларды жүктеу мүмкін болмады. Демонстрациялық карточкалар көрсетілді.",
    dateMismatch: "Өтінім тек толық семестрге қабылданады. Күндер жатақхананың семестр күндерімен сәйкес болуы керек.",
    availabilityError: "Кейбір жатақханалардағы бос орындарды тексеру мүмкін болмады. Нәтижелер толық болмауы мүмкін.",
    login: "Өтінім жіберу үшін кіріңіз.",
    unavailable: "Бұл күндерде орын бос емес. Іздеуді жаңартыңыз.",
    requestError: "Өтінім жіберілмеді. Күндер мен баптауларды тексеріңіз.",
    liveNotice: "Тек мақұлданған нысандар көрсетіледі; бос орындар таңдалған семестр бойынша тексеріледі.",
    demoNotice: "Демонстрациялық режим: карточкалар нақты нысан емес және бос орындарды растамайды."
  },
  en: {
    listingError: "Could not load live dorms. Demo listings are shown.",
    dateMismatch: "Requests are only available for a full semester. Dates must match the dorm's published semester.",
    availabilityError: "Availability could not be checked for some dorms. Results may be incomplete.",
    login: "Sign in to request a bed.",
    unavailable: "That bed is no longer available for those dates. Refresh your search.",
    requestError: "Could not submit the request. Check dates and configuration.",
    liveNotice: "Only approved properties are shown; available beds are checked against the selected semester.",
    demoNotice: "Demo mode: listings are illustrative and do not confirm real availability."
  }
} as const;

export default async function SearchPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    city?: string;
    university?: string;
    from?: string;
    to?: string;
    gender?: string;
    maxPrice?: string;
    maxDistance?: string;
    minRating?: string;
    availableOnly?: string;
    capacity?: string;
    amenities?: string | string[];
    sort?: string;
    error?: string;
  }>;
}) {
  const { locale: raw } = await params;
  const rawParams = await searchParams;
  if (!isLocale(raw)) notFound();

  const locale = raw;
  const t = dictionaries[locale];
  const copy = messages[locale];
  const amenities = Array.isArray(rawParams.amenities)
    ? rawParams.amenities
    : rawParams.amenities
      ? [rawParams.amenities]
      : [];
  const initial = {
    ...rawParams,
    availableOnly: rawParams.availableOnly === "1" || rawParams.availableOnly === "true",
    amenities
  };

  const listingResult = await getPublicDorms();
  const liveMode = hasSupabaseConfig();
  const hasLiveDorms = Boolean(liveMode && listingResult && !listingResult.error && listingResult.dorms.length);
  const useDemoListings = !hasLiveDorms;
  const sourceDorms = hasLiveDorms && listingResult ? listingResult.dorms : exampleDorms;
  const dateRangeMismatch = Boolean(
    liveMode &&
    !useDemoListings &&
    initial.from &&
    initial.to &&
    sourceDorms.length &&
    !sourceDorms.some(dorm => dorm.semesterStart === initial.from && dorm.semesterEnd === initial.to)
  );
  let dorms = sourceDorms;
  let availabilityError = false;

  if (liveMode && !useDemoListings && initial.from && initial.to) {
    const availability = await Promise.all(sourceDorms.map(async dorm => ({
      dorm,
      result: await getAvailableBeds(dorm.id, initial.from!, initial.to!)
    })));
    availabilityError = availability.some(item => item.result.error);
    dorms = availability
      .filter(item => !item.result.error && item.result.beds.length > 0)
      .map(item => ({ ...item.dorm, beds: item.result.beds.length }));
  }

  const errorText = listingResult?.error
    ? copy.listingError
    : dateRangeMismatch
      ? copy.dateMismatch
      : availabilityError
        ? copy.availabilityError
        : initial.error === "login"
          ? copy.login
          : initial.error === "unavailable"
            ? copy.unavailable
            : initial.error
              ? copy.requestError
              : null;

  return (
    <>
      <SiteHeader locale={locale} />
      <main className="container">
        <div className="page-head">
          <div className="eyebrow">{t.searchLabel}</div>
          <h1>{t.catalog}</h1>
          <p className="muted">{initial.city ? `${initial.city} · ` : ""}{initial.university || t.intro}</p>
          {initial.from && initial.to && <p className="muted">{t.moveIn}: {initial.from} · {t.moveOut}: {initial.to}</p>}
          {errorText && <div className="disclaimer" role="alert">{errorText}</div>}
          <div className="disclaimer">{!useDemoListings ? copy.liveNotice : copy.demoNotice}</div>
        </div>
        <Catalog dorms={dorms} locale={locale} initial={initial} />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
