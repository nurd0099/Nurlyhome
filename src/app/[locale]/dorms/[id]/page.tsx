import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, ShieldCheck, Star } from "lucide-react";
import { isLocale, dictionaries } from "@/lib/i18n";
import { exampleDorms } from "@/lib/dorms";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getDormById, getDormFloorMap, getDormReviews, getPublicDormContact, getPublicDormFloors } from "@/lib/data";
import { DormFloorMap } from "@/components/dorm-floor-map";
import { DormGalleryManager } from "@/components/dorm-gallery-manager";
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
  const sherterLayout = /шертер|sherter|shelter/i.test(dorm.name);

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
  const [beds, publicContact, dormFloors] = !isDemo
    ? await Promise.all([
        checkIn && checkOut ? getDormFloorMap(id, checkIn, checkOut) : Promise.resolve([]),
        getPublicDormContact(id),
        getPublicDormFloors(id),
      ])
    : [[], null, []];

  let signedIn = false;
  let canManagePhotos = false;
  if (hasSupabaseConfig()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      signedIn = Boolean(data.user);
      if (data.user && !isDemo) {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
        canManagePhotos = profile?.role === "super_admin";
      }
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
      bedFloor: "Этаж",
      bedRoom: "Комната",
      bedPlace: "Место",
      bookPlace: "Забронировать место",
      galleryHeading: "Фотографии общежития",
      galleryDescription: "Добавьте до 8 фотографий в формате JPG, PNG или WebP, до 25 МБ каждая.",
      galleryAdd: "Добавить фотографии",
      galleryUploading: "Загрузка фотографий…",
      galleryLimit: "Достигнут лимит в 8 фотографий.",
      mapTitle: "Карта свободных мест",
      floor: "Этаж",
      room: "Комната",
      place: "Место",
      available: "Свободно",
      reserved: "Забронировано",
      occupied: "Занято",
      closed: "Недоступно",
      chooseFloor: "Выберите этаж",
      chooseRoom: "Выберите комнату",
      emptyMap: "На выбранные даты карта мест недоступна.",
      mapSetup: "Это схема вместимости. Для реальных мест примените миграцию Supabase 202611250001 и создайте инвентарь этажей.",
      login: "Войдите, чтобы отправить заявку",
      galleryTitle: "Фотографии общежития",
      galleryHelp: "Добавьте до 8 фотографий в формате JPG, PNG или WebP, до 25 МБ каждая.",
      galleryChoose: "Добавить фотографии",
      gallerySave: "Сохранить фотографии",
      gallerySaving: "Загрузка фотографий…",
      galleryError: "Не удалось сохранить фотографии. Проверьте права доступа и подключение.",
      gallerySaved: "Фотографии сохранены.",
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
      bedFloor: "Қабат",
      bedRoom: "Бөлме",
      bedPlace: "Орын",
      bookPlace: "Орынға өтінім беру",
      galleryHeading: "Жатақхана фотолары",
      galleryDescription: "Әрқайсысы 25 МБ дейінгі JPG, PNG немесе WebP форматында 8 фотосуретке дейін қосыңыз.",
      galleryAdd: "Фотосурет қосу",
      galleryUploading: "Фотосуреттер жүктелуде…",
      galleryLimit: "8 фотосурет лимитіне жеттіңіз.",
      mapTitle: "Бос орындар картасы",
      floor: "Қабат",
      room: "Бөлме",
      place: "Орын",
      available: "Бос",
      reserved: "Брондалған",
      occupied: "Орналасқан",
      closed: "Қолжетімсіз",
      chooseFloor: "Қабатты таңдаңыз",
      chooseRoom: "Бөлмені таңдаңыз",
      emptyMap: "Таңдалған күндерге орындар картасы қолжетімсіз.",
      mapSetup: "Бұл — орын сыйымдылығының сызбасы. Нақты орындар үшін Supabase 202611250001 миграциясын қолданып, қабат инвентарін жасаңыз.",
      login: "Өтінім беру үшін кіріңіз",
      galleryTitle: "Жатақхана фотолары",
      galleryHelp: "Әрқайсысы 25 МБ дейінгі JPG, PNG немесе WebP форматында 8 фотосуретке дейін қосыңыз.",
      galleryChoose: "Фотосурет қосу",
      gallerySave: "Фотосуреттерді сақтау",
      gallerySaving: "Фотосуреттер жүктелуде…",
      galleryError: "Фотосуреттер сақталмады. Құқықтар мен қосылымды тексеріңіз.",
      gallerySaved: "Фотосуреттер сақталды.",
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
      bedFloor: "Floor",
      bedRoom: "Room",
      bedPlace: "Bed",
      bookPlace: "Request this bed",
      galleryHeading: "Dorm photos",
      galleryDescription: "Add up to 8 JPG, PNG, or WebP photos, up to 25 MB each.",
      galleryAdd: "Add photos",
      galleryUploading: "Uploading photos…",
      galleryLimit: "The 8-photo limit has been reached.",
      mapTitle: "Available beds map",
      floor: "Floor",
      room: "Room",
      place: "Bed",
      available: "Available",
      reserved: "Reserved",
      occupied: "Occupied",
      closed: "Unavailable",
      chooseFloor: "Choose floor",
      chooseRoom: "Choose room",
      emptyMap: "The map is unavailable for the selected dates.",
      mapSetup: "This is an indicative capacity plan. Apply Supabase migration 202611250001 and create floor inventory to show actual beds.",
      login: "Sign in to request a bed",
      galleryTitle: "Dorm photos",
      galleryHelp: "Add up to 8 JPG, PNG, or WebP photos, up to 25 MB each.",
      galleryChoose: "Add photos",
      gallerySave: "Save photos",
      gallerySaving: "Uploading photos…",
      galleryError: "Could not save photos. Check permissions and connection.",
      gallerySaved: "Photos saved.",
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
                {checkIn && checkOut ? <DormFloorMap
                  beds={beds}
                  floors={dormFloors}
                  locale={locale}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  canRequest={canRequest}
                  sherterLayout={sherterLayout}
                  mapSetup={text.mapSetup}
                  labels={{ title: text.mapTitle, floor: text.bedFloor, room: text.bedRoom, place: text.bedPlace, available: text.available, reserved: text.reserved, occupied: text.occupied, closed: text.closed, chooseFloor: text.chooseFloor, chooseRoom: text.chooseRoom, empty: text.emptyMap, login: text.login, request: text.bookPlace, payOnSite: text.payOnSite, kaspi: text.kaspi, contact: text.contact }}
                /> : <p className="muted" style={{ marginTop: 16 }}>{text.chooseDates}</p>}
              </>
            )}
            <h2 style={{ marginTop: 32 }}>{text.manager}</h2>
            <p className="muted">{text.managerInfo}</p>
            {publicContact && <p><a className="text-link" href={`tel:${publicContact}`}>{text.manager}: {publicContact}</a></p>}
            {canManagePhotos && !isDemo && <DormGalleryManager
              dormId={id}
              initialImages={dorm.gallery || (dorm.image ? [dorm.image] : [])}
              labels={{ title: text.galleryHeading, help: text.galleryDescription, choose: text.galleryAdd, saving: text.galleryUploading, error: text.galleryError, saved: text.gallerySaved, limit: text.galleryLimit }}
            />}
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

