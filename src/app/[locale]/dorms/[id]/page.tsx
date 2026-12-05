import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, ShieldCheck, Star } from "lucide-react";
import { isLocale, dictionaries } from "@/lib/i18n";
import { exampleDorms } from "@/lib/dorms";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getAvailableBeds, getDormById, getDormReviews } from "@/lib/data";
import { submitBooking } from "@/app/actions-booking";
import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase";

const localized = {
  ru: {
    verified: "Проверено",
    rules: "Правила проживания",
    noReviews: "Пока нет опубликованных отзывов.",
    reviewError: "Не удалось загрузить отзывы. Попробуйте позже.",
    demoNotice: "Демонстрационный объект не принимает заявки и не подтверждает наличие мест.",
    bookingNotice: "Заявка не списывает деньги. После одобрения управляющий отмечает оплату, полученную в общежитии.",
    onSitePayment: "Оплата в общежитии после одобрения заявки",
    checkAvailability: "Проверить места",
    availabilityError: "Не удалось проверить наличие мест. Попробуйте позже.",
    noBeds: "На выбранные даты свободных мест нет.",
    chooseDates: "Укажите даты, чтобы проверить свободные места.",
    manager: "Управляющий",
    managerNotice: "Контакт управляющего предоставляется после проверки объекта.",
    perSemester: "за семестр",
    paymentReceived: "Оплата производится управляющему в общежитии; онлайн-платёж не подключён."
  },
  kk: {
    verified: "Тексерілген",
    rules: "Тұру ережелері",
    noReviews: "Әзірге жарияланған пікір жоқ.",
    reviewError: "Пікірлерді жүктеу мүмкін болмады. Кейінірек қайталап көріңіз.",
    demoNotice: "Демонстрациялық нысан өтінім қабылдамайды және бос орындарды растамайды.",
    bookingNotice: "Өтінім ақша алмайды. Мақұлданғаннан кейін әкімші жатақханада алынған төлемді белгілейді.",
    onSitePayment: "Өтінім мақұлданғаннан кейін жатақханада төлеу",
    checkAvailability: "Орындарды тексеру",
    availabilityError: "Бос орындарды тексеру мүмкін болмады. Кейінірек қайталап көріңіз.",
    noBeds: "Таңдалған күндерге бос орын жоқ.",
    chooseDates: "Бос орындарды тексеру үшін күндерді көрсетіңіз.",
    manager: "Әкімші",
    managerNotice: "Әкімшінің байланысы нысан тексерілгеннен кейін беріледі.",
    perSemester: "семестрге",
    paymentReceived: "Төлем жатақханада әкімшіге жасалады; онлайн-төлем қосылмаған."
  },
  en: {
    verified: "Verified",
    rules: "House rules",
    noReviews: "No published reviews yet.",
    reviewError: "Reviews could not be loaded. Please try again later.",
    demoNotice: "This illustrative listing cannot accept requests or confirm availability.",
    bookingNotice: "Submitting a request does not charge you. After approval, the manager records payment received at the dorm.",
    onSitePayment: "Pay at the dorm after your request is approved",
    checkAvailability: "Check availability",
    availabilityError: "Availability could not be checked. Please try again later.",
    noBeds: "No beds are available for the selected dates.",
    chooseDates: "Choose dates to check bed availability.",
    manager: "Manager",
    managerNotice: "Manager contact details are provided after property review.",
    perSemester: "per semester",
    paymentReceived: "Pay the manager at the dorm; online payment is not enabled."
  }
} as const;

export default async function DormPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { locale: raw, id } = await params;
  const search = await searchParams;
  if (!isLocale(raw)) notFound();

  const locale = raw;
  const t = dictionaries[locale];
  const copy = localized[locale];
  const dorm = (await getDormById(id)) || exampleDorms.find(item => item.id === id);
  if (!dorm) notFound();

  const isDemo = id.startsWith("sample-");
  const reviewResult = isDemo ? { reviews: [], error: false } : await getDormReviews(id);
  const reviews = reviewResult.reviews;
  const images = isDemo
    ? [
        dorm.image,
        "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80"
      ]
    : dorm.gallery?.length
      ? dorm.gallery
      : dorm.image
        ? [dorm.image]
        : [];
  const checkIn = search.from || (!isDemo ? dorm.semesterStart : undefined);
  const checkOut = search.to || (!isDemo ? dorm.semesterEnd : undefined);
  const bedResult = !isDemo && checkIn && checkOut
    ? await getAvailableBeds(id, checkIn, checkOut)
    : { beds: [], error: false };
  const beds = bedResult.beds;

  let signedIn = false;
  if (hasSupabaseConfig()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      signedIn = Boolean(data.user);
    }
  }
  const canRequest = !isDemo && hasSupabaseConfig() && Boolean(checkIn && checkOut && signedIn);

  return (
    <>
      <SiteHeader locale={locale} />
      <main className="container">
        <div style={{ paddingTop: 25 }}>
          <Link className="text-link" href={`/${locale}/search`}>
            <ArrowLeft size={16} />
            {t.back}
          </Link>
        </div>
        <div className="page-head">
          <span className="badge" style={{ position: "static", display: "inline-block" }}>
            {isDemo ? t.example : copy.verified}
          </span>
          <h1>{dorm.name}</h1>
          <div className="muted">
            <MapPin size={15} style={{ display: "inline", verticalAlign: "-3px" }} /> {dorm.address} · {dorm.city} · {dorm.distance} km
          </div>
          <p style={{ marginTop: 8 }}>
            {dorm.rating > 0 && (
              <>
                <Star size={15} fill="currentColor" style={{ display: "inline", verticalAlign: "-2px", color: "#a58b31" }} />{" "}
                {dorm.rating.toFixed(1)}
                {dorm.reviewCount ? ` · ${dorm.reviewCount.toLocaleString(locale === "en" ? "en-US" : "ru-RU")} ${t.reviewCount}` : ""} ·{" "}
              </>
            )}
            {dorm.university}
          </p>
        </div>

        {images.length > 0 && (
          <div className="detail-gallery">
            {images.map((image, index) => <div key={`${image}-${index}`} style={{ backgroundImage: `url('${image}')` }} />)}
          </div>
        )}

        <div className="detail-layout">
          <section>
            <h2>{t.address}</h2>
            <p className="muted">{dorm.description}</p>
            {dorm.rules && (
              <>
                <h2 style={{ marginTop: 32 }}>{copy.rules}</h2>
                <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{dorm.rules}</p>
              </>
            )}
            <h2 style={{ marginTop: 32 }}>{t.facilities}</h2>
            <div className="amenity-row">
              {dorm.amenities.map(amenity => <span className="amenity" key={amenity}>{amenity}</span>)}
            </div>

            <section aria-labelledby="reviews-heading" style={{ marginTop: 32 }}>
              <h2 id="reviews-heading">{t.reviews}</h2>
              {reviewResult.error ? (
                <p className="disclaimer" role="alert">{copy.reviewError}</p>
              ) : reviews.length ? (
                <div className="room-list">
                  {reviews.map((review, index) => (
                    <article className="room-row" key={`${review.created_at}-${index}`}>
                      <div>
                        <b aria-label={`${t.rating}: ${review.rating} / 5`}>
                          <Star size={14} fill="currentColor" style={{ display: "inline", color: "#a58b31" }} /> {review.rating}/5
                        </b>
                        <small>
                          {review.created_at.slice(0, 10)} · {t.cleanliness}: {review.cleanliness ?? "—"} · {t.conditions}: {review.conditions ?? "—"} · {t.facilitiesScore}: {review.facilities ?? "—"}
                        </small>
                        <p style={{ margin: "10px 0 0", whiteSpace: "pre-wrap" }}>{review.text}</p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="muted">{copy.noReviews}</p>
              )}
            </section>

            {isDemo ? (
              <div className="disclaimer">{copy.demoNotice}</div>
            ) : (
              <>
                <div className="disclaimer">{copy.bookingNotice} {copy.paymentReceived}</div>
                <form method="get" className="room-row" style={{ marginTop: 15 }}>
                  <div>
                    <label>
                      {t.moveIn}
                      <input type="date" name="from" required defaultValue={checkIn} readOnly style={{ display: "block", marginTop: 6, padding: 9, border: "1px solid var(--line)", borderRadius: 8, background: "var(--bg)", color: "var(--ink)" }} />
                    </label>
                  </div>
                  <div>
                    <label>
                      {t.moveOut}
                      <input type="date" name="to" required defaultValue={checkOut} readOnly style={{ display: "block", marginTop: 6, padding: 9, border: "1px solid var(--line)", borderRadius: 8, background: "var(--bg)", color: "var(--ink)" }} />
                    </label>
                  </div>
                  <button className="outline-button" type="submit">{copy.checkAvailability}</button>
                </form>

                {bedResult.error ? (
                  <div className="disclaimer" role="alert" style={{ marginTop: 14 }}>{copy.availabilityError}</div>
                ) : checkIn && checkOut ? (
                  beds.length ? (
                    <div className="room-list">
                      {beds.map(bed => (
                        <div className="room-row" key={bed.bed_id}>
                          <div>
                            <b>{t.floor} {bed.floor_number} · {t.room} {bed.room_number} · {t.bed} {bed.bed_number}</b>
                            <small>{(bed.room_amenities || []).join(" · ")} · {Number(bed.semester_price).toLocaleString(locale === "en" ? "en-US" : "ru-RU")} ₸ / {copy.perSemester}</small>
                          </div>
                          {canRequest ? (
                            <form action={submitBooking}>
                              <input type="hidden" name="locale" value={locale} />
                              <input type="hidden" name="bedId" value={bed.bed_id} />
                              <input type="hidden" name="checkIn" value={checkIn} />
                              <input type="hidden" name="checkOut" value={checkOut} />
                              <button className="primary-button">{t.request}</button>
                            </form>
                          ) : (
                            <Link className="outline-button" href={`/${locale}/auth/login`}>{t.login}</Link>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty" style={{ marginTop: 14 }}>{copy.noBeds}</div>
                  )
                ) : (
                  <p className="muted" style={{ marginTop: 16 }}>{copy.chooseDates}</p>
                )}
              </>
            )}
          </section>

          <aside className="booking-box">
            <b className="price">{t.from} {dorm.price.toLocaleString(locale === "en" ? "en-US" : "ru-RU")} ₸ <span>{t.semester}</span></b>
            <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "18px 0" }} />
            <p className="muted">
              <ShieldCheck size={15} style={{ display: "inline", verticalAlign: "-3px" }} /> {copy.bookingNotice}
            </p>
          </aside>
        </div>

        <h2 style={{ marginTop: 32 }}>{copy.manager}</h2>
        <p className="muted">{copy.managerNotice}</p>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
