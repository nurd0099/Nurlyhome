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

export default async function DormPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  const search = await searchParams;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;
  const t = dictionaries[locale];

  const dorm = (await getDormById(id)) || exampleDorms.find((item) => item.id === id);
  if (!dorm) notFound();

  const isDemo = id.startsWith("sample-");
  const reviews = isDemo ? [] : await getDormReviews(id);
  const images = isDemo
    ? [
        dorm.image,
        "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80",
      ]
    : dorm.gallery?.length
      ? dorm.gallery
      : dorm.image
        ? [dorm.image]
        : [];
  const checkIn = search.from || (!isDemo ? dorm.semesterStart : undefined);
  const checkOut = search.to || (!isDemo ? dorm.semesterEnd : undefined);
  const beds = !isDemo && checkIn && checkOut ? await getAvailableBeds(id, checkIn, checkOut) : [];

  let signedIn = false;
  if (hasSupabaseConfig()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      signedIn = Boolean(data.user);
    }
  }
  const canRequest = !isDemo && hasSupabaseConfig() && Boolean(checkIn && checkOut) && signedIn;
  const text = {
    ru: {
      verified: "Проверено",
      rules: "Правила проживания",
      noReviews: "Пока нет опубликованных отзывов.",
      demo: "Это демонстрационный объект: он не принимает заявки, наличие мест не подтверждено.",
      availability: "Наличие мест проверяется на выбранные даты. Заявка сохраняется в базе данных; оплата станет доступна после подключения платёжного провайдера.",
      check: "Проверить места",
      noBeds: "Свободных мест на выбранные даты нет.",
      chooseDates: "Укажите даты, чтобы проверить свободные места.",
      manager: "Администратор",
      managerInfo: "Контакты администратора появятся после проверки объекта.",
      withoutPayment: "Заявка без списания средств",
      payOnSite: "Оплата на месте",
      kaspi: "Kaspi",
      contact: "Ваш номер телефона / Kaspi",
    },
    kk: {
      verified: "Тексерілген",
      rules: "Тұру ережелері",
      noReviews: "Әзірге жарияланған пікір жоқ.",
      demo: "Бұл демонстрациялық нысан: өтінім қабылдамайды, бос орындардың бар-жоғы расталмаған.",
      availability: "Бос орындар таңдалған күндерге тексеріледі. Өтінім дерекқорға сақталады; төлем провайдері қосылғаннан кейін қолжетімді болады.",
      check: "Орындарды тексеру",
      noBeds: "Таңдалған күндерге бос орын жоқ.",
      chooseDates: "Бос орындарды тексеру үшін күндерді көрсетіңіз.",
      manager: "Әкімші",
      managerInfo: "Әкімшінің байланыстырушы деректері нысан тексерілгеннен кейін көрсетіледі.",
      withoutPayment: "Ақша алынбай өтінім жіберу",
      payOnSite: "Орнында төлеу",
      kaspi: "Kaspi",
      contact: "Телефон / Kaspi нөміріңіз",
    },
    en: {
      verified: "Verified",
      rules: "House rules",
      noReviews: "No published reviews yet.",
      demo: "This illustrative listing cannot accept applications or confirm availability.",
      availability: "Availability is checked for the selected dates. Requests are stored in the database; payments require a configured provider.",
      check: "Check availability",
      noBeds: "No beds are available for these dates.",
      chooseDates: "Choose dates to check bed availability.",
      manager: "Manager",
      managerInfo: "Manager contact details appear after property review.",
      withoutPayment: "Request without payment",
      payOnSite: "Pay on site",
      kaspi: "Kaspi",
      contact: "Your phone / Kaspi number",
    },
  }[locale];

  return (
    <>
      <SiteHeader locale={locale} />
      <main className="container">
        <div style={{ paddingTop: 25 }}>
          <Link className="text-link" href={`/${locale}/search`}>
            <ArrowLeft size={16} /> {t.back}
          </Link>
        </div>
        <div className="page-head">
          <span className="badge" style={{ position: "static", display: "inline-block" }}>
            {isDemo ? t.example : text.verified}
          </span>
          <h1>{dorm.name}</h1>
          <div className="muted">
            <MapPin size={15} style={{ display: "inline", verticalAlign: "-2px" }} /> {dorm.address} · {dorm.city} · {dorm.distance} km
          </div>
          <p style={{ marginTop: 8 }}>
            {dorm.rating > 0 && (
              <>
                <Star size={15} fill="currentColor" style={{ display: "inline", verticalAlign: "-2px", color: "#a58b31" }} /> {dorm.rating.toFixed(1)}
                {dorm.reviewCount ? ` · ${dorm.reviewCount.toLocaleString(locale === "en" ? "en-US" : "ru-RU")} ${t.reviewCount}` : ""} ·
              </>
            )} {dorm.university}
          </p>
        </div>

        {images.length > 0 && (
          <div className="detail-gallery">
            {images.map((image, index) => <div key={index} style={{ backgroundImage: `url('${image}')` }} />)}
          </div>
        )}

        <div className="detail-layout">
          <section>
            <h2>{t.address}</h2>
            <p className="muted">{dorm.description}</p>
            {dorm.rules && (
              <>
                <h2 style={{ marginTop: 32 }}>{text.rules}</h2>
                <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{dorm.rules}</p>
              </>
            )}
            <h2 style={{ marginTop: 32 }}>{t.facilities}</h2>
            <div className="amenity-row">
              {dorm.amenities.map((amenity) => <span className="amenity" key={amenity}>{amenity}</span>)}
            </div>
            <section aria-labelledby="reviews-heading" style={{ marginTop: 32 }}>
              <h2 id="reviews-heading">{t.reviews}</h2>
              {reviews.length ? (
                <div className="room-list">
                  {reviews.map((review, index) => (
                    <article className="room-row" key={`${review.created_at}-${index}`}>
                      <div>
                        <b aria-label={`${t.rating}: ${review.rating} / 5`}>
                          <Star size={14} fill="currentColor" style={{ display: "inline", color: "#a58b31" }} /> {review.rating}/5
                        </b>
                        <small>{review.created_at.slice(0, 10)} · {t.cleanliness}: {review.cleanliness ?? "—"} · {t.conditions}: {review.conditions ?? "—"} · {t.facilitiesScore}: {review.facilities ?? "—"}</small>
                        <p style={{ margin: "10px 0 0", whiteSpace: "pre-wrap" }}>{review.text}</p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : <p className="muted">{text.noReviews}</p>}
            </section>

            {isDemo ? (
              <div className="disclaimer">{text.demo}</div>
            ) : (
              <>
                <div className="disclaimer">{text.availability}</div>
                <form method="get" className="room-row" style={{ marginTop: 15 }}>
                  <div>
                    <label>{t.moveIn}<input type="date" name="from" required defaultValue={checkIn} readOnly={!isDemo} style={{ display: "block", marginTop: 6, padding: 9, border: "1px solid var(--line)", borderRadius: 8, background: "var(--bg)", color: "var(--ink)" }} /></label>
                  </div>
                  <div>
                    <label>{t.moveOut}<input type="date" name="to" required defaultValue={checkOut} readOnly={!isDemo} style={{ display: "block", marginTop: 6, padding: 9, border: "1px solid var(--line)", borderRadius: 8, background: "var(--bg)", color: "var(--ink)" }} /></label>
                  </div>
                  <button className="outline-button" type="submit">{text.check}</button>
                </form>
                {checkIn && checkOut ? (
                  beds.length ? (
                    <div className="room-list">
                      {beds.map((bed) => (
                        <div className="room-row" key={bed.bed_id}>
                          <div>
                            <b>{t.floor} {bed.floor_number} · {t.room} {bed.room_number} · {t.bed} {bed.bed_number}</b>
                            <small>{(bed.room_amenities || []).join(" · ")} · {Number(bed.semester_price).toLocaleString("ru-RU")} ₸ / semester</small>
                          </div>
                          {canRequest ? (
                            <form action={submitBooking}>
                              <input type="hidden" name="locale" value={locale} />
                              <input type="hidden" name="bedId" value={bed.bed_id} />
                              <input type="hidden" name="checkIn" value={checkIn} />
                              <input type="hidden" name="checkOut" value={checkOut} />
                              <select name="paymentMethod" defaultValue="on_site">
                                <option value="on_site">{text.payOnSite}</option>
                                <option value="kaspi_remote">{text.kaspi}</option>
                              </select>
                              <input name="paymentContact" type="tel" required placeholder={text.contact} />
                              <button className="primary-button">{t.request}</button>
                            </form>
                          ) : <Link className="outline-button" href={`/${locale}/auth/login`}>{t.login}</Link>}
                        </div>
                      ))}
                    </div>
                  ) : <div className="empty" style={{ marginTop: 14 }}>{text.noBeds}</div>
                ) : <p className="muted" style={{ marginTop: 16 }}>{text.chooseDates}</p>}
              </>
            )}
            <h2 style={{ marginTop: 32 }}>{text.manager}</h2>
            <p className="muted">{text.managerInfo}</p>
          </section>
          <aside className="booking-box">
            <b className="price">{t.from} {dorm.price.toLocaleString("ru-RU")} ₸ <span>{t.semester}</span></b>
            <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "18px 0" }} />
            <p className="muted"><ShieldCheck size={15} style={{ display: "inline", verticalAlign: "-3px" }} /> {text.withoutPayment}</p>
            <p className="muted" style={{ fontSize: 12 }}>{t.bookingNotice}</p>
          </aside>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

