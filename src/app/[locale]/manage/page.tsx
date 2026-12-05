import { notFound, redirect } from "next/navigation";
import { isLocale, statusLabel } from "@/lib/i18n";
import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { generateInventory, recordOnSitePayment, updateBookingStatus } from "@/app/actions-manager";

type FloorInventory = {
  rooms: { id: string; room_number: string; beds: { id: string; bed_number: number; is_active: boolean }[] }[];
};
type ManagerBooking = {
  id: string;
  status: string;
  check_in: string;
  check_out: string;
  total_amount: number;
  currency: string;
  created_at: string;
};

const translations = {
  ru: {
    title: "Управление общежитием", sub: "Ваши общежития, структура мест и заявки студентов.",
    rooms: "Комнат", beds: "Мест", totalBeds: "Всего мест", pending: "Ожидают рассмотрения",
    inventory: "Создать структуру автоматически", floors: "Этажей", roomsPer: "Комнат на этаже",
    bedsPer: "Кроватей в комнате", generate: "Создать структуру", requests: "Заявки студентов",
    none: "Заявок пока нет.", paid: "Отмечайте оплату только после фактического получения суммы в общежитии.",
    created: "Структура создана.", updated: "Статус заявки обновлён.", paymentRecorded: "Оплата получена и записана.",
    setup: "Настройте Supabase согласно README.", error: "Операция не выполнена. Проверьте права, сумму и статус заявки.",
    amount: "К оплате", confirm: "Подтверждаю получение суммы", markPaid: "Отметить оплату полученной",
    payOnSite: "Оплата в общежитии", currency: "₸"
  },
  kk: {
    title: "Жатақхананы басқару", sub: "Жатақханалар, орындар құрылымы және студент өтінімдері.",
    rooms: "Бөлмелер", beds: "Орындар", totalBeds: "Барлық орын", pending: "Қаралуда",
    inventory: "Құрылымды автоматты жасау", floors: "Қабат саны", roomsPer: "Қабаттағы бөлме",
    bedsPer: "Бөлмедегі төсек", generate: "Құрылымды жасау", requests: "Студент өтінімдері",
    none: "Әзірге өтінім жоқ.", paid: "Төлемді жатақханада нақты алынғаннан кейін ғана белгілеңіз.",
    created: "Құрылым жасалды.", updated: "Өтінім мәртебесі жаңартылды.", paymentRecorded: "Төлем алынды және тіркелді.",
    setup: "README бойынша Supabase баптаңыз.", error: "Әрекет орындалмады. Құқықтарды, соманы және өтінім мәртебесін тексеріңіз.",
    amount: "Төленуге тиіс", confirm: "Соманы алғанымды растаймын", markPaid: "Төлем алынды деп белгілеу",
    payOnSite: "Жатақханада төлеу", currency: "₸"
  },
  en: {
    title: "Dorm management", sub: "Your dorms, bed inventory and student requests.",
    rooms: "Rooms", beds: "Beds", totalBeds: "Total beds", pending: "Pending review",
    inventory: "Generate inventory", floors: "Floors", roomsPer: "Rooms per floor",
    bedsPer: "Beds per room", generate: "Generate structure", requests: "Student requests",
    none: "No requests yet.", paid: "Only mark payment after receiving the full amount at the dorm.",
    created: "Inventory created.", updated: "Booking status updated.", paymentRecorded: "Payment received and recorded.",
    setup: "Configure Supabase as described in README.", error: "Action failed. Check permissions, amount and booking status.",
    amount: "Amount due", confirm: "I confirm receiving this amount", markPaid: "Mark payment received",
    payOnSite: "Pay at the dorm", currency: "KZT"
  }
} as const;

export default async function ManagePage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ created?: string; updated?: string; paymentRecorded?: string; error?: string }>;
}) {
  const { locale: raw } = await params;
  const query = await searchParams;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const t = translations[locale];

  if (!hasSupabaseConfig()) redirect(`/${locale}/auth/login?error=not-configured`);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`/${locale}/auth/login?error=not-configured`);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/auth/login`);
  const { data: memberships } = await supabase
    .from("dorm_members")
    .select("dormitory_id")
    .eq("user_id", user.id)
    .eq("member_role", "manager");
  if (!memberships?.length) notFound();

  const dormIds = memberships.map(membership => membership.dormitory_id);
  const { data: dorms } = await supabase
    .from("dormitories")
    .select("id,name,city,available_beds,room_count")
    .in("id", dormIds);
  const activeDorm = dorms?.[0];
  if (!activeDorm) notFound();

  const { data: bookings } = await supabase
    .from("bookings")
    .select("id,status,check_in,check_out,total_amount,currency,created_at")
    .eq("dormitory_id", activeDorm.id)
    .order("created_at", { ascending: false })
    .limit(30);
  const { data: floors } = await supabase
    .from("floors")
    .select("id,floor_number,rooms(id,room_number,beds(id,bed_number,is_active))")
    .eq("dormitory_id", activeDorm.id)
    .order("floor_number");
  const inventoryFloors = (floors || []) as unknown as FloorInventory[];
  const roomCount = inventoryFloors.reduce((sum, floor) => sum + floor.rooms.length, 0);
  const bedCount = inventoryFloors.reduce((sum, floor) =>
    sum + floor.rooms.reduce((total, room) => total + room.beds.length, 0), 0);

  return (
    <>
      <SiteHeader locale={locale} />
      <main className="container">
        <div className="page-head">
          <div className="eyebrow">nurlyhome · manager</div>
          <h1>{t.title}</h1>
          <p className="muted">{activeDorm.name} · {activeDorm.city} — {t.sub}</p>
        </div>

        <div className="benefits" style={{ marginBottom: 30 }}>
          <div className="benefit"><h3>{t.rooms}</h3><p style={{ fontSize: 28, fontWeight: 800, color: "var(--ink)" }}>{roomCount || activeDorm.room_count}</p></div>
          <div className="benefit"><h3>{t.beds}</h3><p style={{ fontSize: 28, fontWeight: 800, color: "var(--ink)" }}>{bedCount || activeDorm.available_beds}</p></div>
          <div className="benefit"><h3>{t.totalBeds}</h3><p style={{ fontSize: 28, fontWeight: 800, color: "var(--ink)" }}>{bedCount}</p></div>
        </div>

        {query.created && <p className="disclaimer" role="status">{t.created}</p>}
        {query.updated && <p className="disclaimer" role="status">{t.updated}</p>}
        {query.paymentRecorded && <p className="disclaimer" role="status">{t.paymentRecorded}</p>}
        {query.error && <p className="disclaimer" role="alert">{query.error === "setup" ? t.setup : t.error}</p>}

        <section className="benefit" style={{ marginBottom: 28 }}>
          <h2>{t.inventory}</h2>
          {floors?.length ? (
            <p className="muted">{roomCount} · {bedCount}</p>
          ) : (
            <form action={generateInventory} style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="dormId" value={activeDorm.id} />
              {([["floors", t.floors, 3], ["rooms", t.roomsPer, 8], ["beds", t.bedsPer, 2]] as const).map(([name, label, value]) => (
                <label key={name} style={{ display: "grid", gap: 7, fontWeight: 700, fontSize: 13 }}>
                  {label}
                  <input name={name} type="number" min="1" defaultValue={value} required style={{ padding: 11, width: 145, borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink)" }} />
                </label>
              ))}
              <button className="primary-button">{t.generate}</button>
            </form>
          )}
        </section>

        <h2>{t.requests}</h2>
        <p className="disclaimer">{t.paid}</p>
        {bookings?.length ? (
          <div className="room-list">
            {(bookings as ManagerBooking[]).map(booking => (
              <article className="room-row" key={booking.id}>
                <div>
                  <b>{booking.check_in} — {booking.check_out}</b>
                  <small>{Number(booking.total_amount).toLocaleString(locale === "en" ? "en-US" : "ru-RU")} {booking.currency} · {booking.created_at.slice(0, 10)}</small>
                  <span className="amenity">{statusLabel(locale, booking.status)}</span>
                  {booking.status === "payment_pending" && (
                    <>
                      <small>{t.payOnSite}</small>
                      <form action={recordOnSitePayment} style={{ display: "grid", gap: 7, marginTop: 8 }}>
                        <input type="hidden" name="locale" value={locale} />
                        <input type="hidden" name="bookingId" value={booking.id} />
                        <input type="hidden" name="amount" value={booking.total_amount} />
                        <label>
                          <input type="checkbox" name="confirmed" value="received" required /> {t.confirm}
                        </label>
                        <button className="primary-button">{t.markPaid}</button>
                      </form>
                    </>
                  )}
                </div>
                <form action={updateBookingStatus} style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="bookingId" value={booking.id} />
                  {booking.status === "pending_review" && (
                    <>
                      <button className="primary-button" name="decision" value="approve">{locale === "ru" ? "Одобрить" : locale === "kk" ? "Мақұлдау" : "Approve"}</button>
                      <button className="outline-button" name="decision" value="reject">{locale === "ru" ? "Отклонить" : locale === "kk" ? "Қабылдамау" : "Reject"}</button>
                    </>
                  )}
                  {booking.status === "confirmed" && <button className="primary-button" name="decision" value="check_in">{locale === "ru" ? "Заселить" : locale === "kk" ? "Орналастыру" : "Check in"}</button>}
                  {booking.status === "checked_in" && <button className="outline-button" name="decision" value="check_out">{locale === "ru" ? "Выселить" : locale === "kk" ? "Шығару" : "Check out"}</button>}
                </form>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty">{t.none}</div>
        )}
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
