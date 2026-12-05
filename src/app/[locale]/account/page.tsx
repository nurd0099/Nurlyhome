import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { isLocale, dictionaries, paymentStatusLabel, statusLabel } from "@/lib/i18n";
import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { cancelBooking, signOut, submitStudentReview, updateStudentProfile } from "@/app/actions";

type AccountBooking = {
  id: string;
  status: string;
  check_in: string;
  check_out: string;
  total_amount: number;
  currency: string;
  dormitories: { name: string } | { name: string }[] | null;
};
type AccountReview = { booking_id: string; rating: number; text: string; created_at: string };
type AccountPayment = { id: string; booking_id: string; status: string; amount: number; currency: string; created_at: string };

export default async function AccountPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ cancelled?: string; error?: string; profileUpdated?: string; profileError?: string; reviewSubmitted?: string; reviewError?: string }>;
}) {
  const { locale: raw } = await params;
  const query = await searchParams;
  if (!isLocale(raw)) notFound();

  const locale = raw;
  const t = dictionaries[locale];
  if (!hasSupabaseConfig()) redirect(`/${locale}/auth/login?error=not-configured`);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`/${locale}/auth/login?error=not-configured`);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/auth/login`);

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name,role,student_number,university,housing_preference,faculty,course,phone")
    .eq("id", user.id)
    .maybeSingle();
  const { data: bookings } = await supabase
    .from("bookings")
    .select("id,status,check_in,check_out,total_amount,currency,dormitories(name)")
    .eq("student_id", user.id)
    .order("created_at", { ascending: false });
  const { data: notifications } = await supabase
    .from("notifications")
    .select("id,title,body,created_at,read_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);
  const { data: reviews } = await supabase
    .from("reviews")
    .select("booking_id,rating,text,created_at")
    .eq("student_id", user.id);
  const { data: payments } = await supabase
    .from("payments")
    .select("id,booking_id,status,amount,currency,created_at")
    .order("created_at", { ascending: false });
  const reviewedBookingIds = new Set(((reviews || []) as AccountReview[]).map(review => review.booking_id));
  const roleLabel = profile?.role === "super_admin"
    ? "Super Admin"
    : profile?.role === "dorm_manager"
      ? locale === "ru" ? "Администратор общежития" : locale === "kk" ? "Жатақхана әкімшісі" : "Dorm manager"
      : locale === "ru" ? "Студент" : locale === "kk" ? "Студент" : "Student";

  return (
    <>
      <SiteHeader locale={locale} />
      <main className="container">
        <div className="page-head">
          <div className="eyebrow">{t.account}</div>
          <h1>{profile?.full_name || user.email}</h1>
          <p className="muted">{user.email} · {roleLabel}</p>
          <form action={signOut}>
            <input type="hidden" name="locale" value={locale} />
            <button className="outline-button">{locale === "ru" ? "Выйти" : locale === "kk" ? "Шығу" : "Sign out"}</button>
          </form>
        </div>

        <section className="section" style={{ paddingTop: 0 }}>
          <h2>{t.profile}</h2>
          {query.profileUpdated && <p className="disclaimer" role="status">{t.profileSaved}</p>}
          {query.profileError && (
            <p className="disclaimer" role="alert">
              {locale === "ru" ? "Не удалось сохранить профиль. Проверьте данные и попробуйте ещё раз." : locale === "kk" ? "Профильді сақтау мүмкін болмады. Деректерді тексеріп, қайталап көріңіз." : "Could not save the profile. Check the details and try again."}
            </p>
          )}
          <form action={updateStudentProfile} className="profile-form">
            <input type="hidden" name="locale" value={locale} />
            <div className="form-field"><label>{t.fullName}<input required name="fullName" autoComplete="name" minLength={3} maxLength={160} defaultValue={profile?.full_name || ""} /></label></div>
            <div className="form-field"><label>{t.studentNumber}<input required name="studentNumber" minLength={2} maxLength={60} defaultValue={profile?.student_number || ""} /></label></div>
            <div className="form-field"><label>{t.university}<input required name="university" minLength={2} maxLength={160} defaultValue={profile?.university || ""} /></label></div>
            <div className="form-field">
              <label>{t.housingPreference}
                <select name="housingPreference" required defaultValue={profile?.housing_preference || "mixed"}>
                  <option value="women">{t.women}</option><option value="men">{t.men}</option><option value="mixed">{t.mixed}</option>
                </select>
              </label>
            </div>
            <div className="form-field"><label>{t.faculty}<input required name="faculty" minLength={2} maxLength={160} defaultValue={profile?.faculty || ""} /></label></div>
            <div className="form-field"><label>{t.course}<input required type="number" min={1} max={12} name="course" defaultValue={profile?.course || 1} /></label></div>
            <div className="form-field"><label>{t.phone}<input required type="tel" name="phone" autoComplete="tel" minLength={7} maxLength={24} defaultValue={profile?.phone || ""} /></label></div>
            <button className="primary-button" type="submit">{t.saveChanges}</button>
          </form>
        </section>

        {query.reviewSubmitted && <p className="disclaimer" role="status">{t.reviewSubmitted}</p>}
        {query.reviewError && <p className="disclaimer" role="alert">{t.reviewError}</p>}
        {query.cancelled && <p className="disclaimer">{locale === "ru" ? "Заявка отменена." : locale === "kk" ? "Өтінімнен бас тартылды." : "Request cancelled."}</p>}
        {query.error && <p className="disclaimer" role="alert">{locale === "ru" ? "Действие не выполнено. Возможно, заявка уже оплачена или закрыта." : locale === "kk" ? "Әрекет орындалмады. Өтінім төленген немесе жабылған болуы мүмкін." : "Action failed. The request may already be paid or closed."}</p>}

        <h2>{locale === "ru" ? "Мои заявки и бронирования" : locale === "kk" ? "Өтінімдерім мен брондауларым" : "My requests and bookings"}</h2>
        {bookings?.length ? (
          <div className="room-list">
            {(bookings as AccountBooking[]).map(booking => {
              const property = Array.isArray(booking.dormitories) ? booking.dormitories[0] : booking.dormitories;
              return (
                <article className="room-row" key={booking.id}>
                  <div>
                    <b>{property?.name || "Dorm"}</b>
                    <small>{booking.check_in} — {booking.check_out} · {Number(booking.total_amount).toLocaleString(locale === "en" ? "en-US" : "ru-RU")} {booking.currency}</small>
                    <span className="amenity">{statusLabel(locale, booking.status)}</span>
                  </div>
                  {["pending_review", "approved", "payment_pending"].includes(booking.status) && (
                    <form action={cancelBooking} style={{ display: "grid", gap: 5, fontSize: 11 }}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="bookingId" value={booking.id} />
                      <label><input type="checkbox" name="confirm" value="yes" required /> {locale === "ru" ? "Подтверждаю отмену" : locale === "kk" ? "Бас тартуды растаймын" : "Confirm cancellation"}</label>
                      <button className="outline-button">{locale === "ru" ? "Отменить заявку" : locale === "kk" ? "Өтінімнен бас тарту" : "Cancel request"}</button>
                    </form>
                  )}
                  {booking.status === "checked_out" && !reviewedBookingIds.has(booking.id) && (
                    <form action={submitStudentReview} className="review-form">
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="bookingId" value={booking.id} />
                      {([["rating", t.rating], ["cleanliness", t.cleanliness], ["conditions", t.conditions], ["facilities", t.facilitiesScore]] as const).map(([name, label]) => (
                        <label key={name}>{label}<select name={name} required defaultValue=""><option value="" disabled>—</option>{Array.from({ length: 5 }, (_, index) => index + 1).map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                      ))}
                      <label className="review-text">{t.reviewText}<textarea name="text" minLength={5} maxLength={4000} rows={4} required /></label>
                      <button className="outline-button" type="submit">{t.leaveReview}</button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty">
            <h3>{locale === "ru" ? "Пока нет заявок" : locale === "kk" ? "Әзірге өтінімдер жоқ" : "No requests yet"}</h3>
            <Link className="primary-button" href={`/${locale}/search`}>{t.search}</Link>
          </div>
        )}

        <section className="section" style={{ paddingTop: 24, paddingBottom: 24 }}>
          <h2>{t.payments}</h2>
          {payments?.length ? (
            <div className="room-list">
              {(payments as AccountPayment[]).map(payment => (
                <article className="room-row" key={payment.id}>
                  <div><b>{Number(payment.amount).toLocaleString(locale === "en" ? "en-US" : "ru-RU")} {payment.currency}</b><small>{payment.created_at.slice(0, 10)}</small></div>
                  <span className="amenity">{paymentStatusLabel(locale, payment.status)}</span>
                </article>
              ))}
            </div>
          ) : <p className="muted">{t.noPayments}</p>}
        </section>

        <section className="section" style={{ paddingBottom: 24 }}>
          <h2>{locale === "ru" ? "Уведомления" : locale === "kk" ? "Хабарландырулар" : "Notifications"}</h2>
          {notifications?.length ? (
            <div className="room-list">
              {notifications.map(item => (
                <article className="room-row" key={item.id}>
                  <div><b>{item.title}</b><small>{item.body}</small></div>
                  <small>{item.read_at ? "" : "● "}{item.created_at.slice(0, 10)}</small>
                </article>
              ))}
            </div>
          ) : <p className="muted">{locale === "ru" ? "Новых уведомлений нет." : locale === "kk" ? "Жаңа хабарландыру жоқ." : "No notifications yet."}</p>}
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
