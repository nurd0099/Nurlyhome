import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { requestPasswordReset } from "@/app/actions";

const translations = {
  ru: {
    title: "Восстановление пароля",
    copy: "Укажите email аккаунта. Если адрес зарегистрирован, на него придёт письмо для сброса пароля.",
    email: "Электронная почта",
    send: "Отправить письмо",
    sent: "Если адрес зарегистрирован, письмо для сброса отправлено. Проверьте почту.",
    invalid: "Введите корректный email.",
    invalidLink: "Ссылка недействительна или устарела. Запросите письмо для сброса ещё раз.",
    error: "Не удалось отправить письмо. Проверьте настройки Supabase Auth и SMTP.",
    back: "Назад ко входу"
  },
  kk: {
    title: "Құпиясөзді қалпына келтіру",
    copy: "Аккаунт email мекенжайын енгізіңіз. Тіркелген болса, қалпына келтіру сілтемесі жіберіледі.",
    email: "Электрондық пошта",
    send: "Хат жіберу",
    sent: "Егер мекенжай тіркелген болса, қалпына келтіру хаты жіберілді.",
    invalid: "Дұрыс email мекенжайын енгізіңіз.",
    invalidLink: "Сілтеме жарамсыз немесе мерзімі өткен. Қалпына келтіру хатын қайта сұраңыз.",
    error: "Хатты жіберу мүмкін болмады. Supabase Auth және SMTP баптауларын тексеріңіз.",
    back: "Кіруге оралу"
  },
  en: {
    title: "Reset your password",
    copy: "Enter your account email. If it is registered, you will receive a password reset link.",
    email: "Email address",
    send: "Send reset link",
    sent: "If that address is registered, a reset email has been sent.",
    invalid: "Enter a valid email address.",
    invalidLink: "This link is invalid or expired. Request a new reset email.",
    error: "Could not send reset email. Check your Supabase Auth and SMTP configuration.",
    back: "Back to sign in"
  }
} as const;

export default async function RecoverPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string; sent?: string }>;
}) {
  const { locale: raw } = await params;
  const query = await searchParams;
  if (!isLocale(raw)) notFound();

  const locale = raw;
  const words = translations[locale];
  const errorMessage = query.error === "invalid"
    ? words.invalid
    : query.error === "invalid-link"
      ? words.invalidLink
      : query.error
        ? words.error
        : null;

  return (
    <>
      <SiteHeader locale={locale} />
      <main className="auth-wrap">
        <div className="auth-card">
          <h1>{words.title}</h1>
          <p>{words.copy}</p>
          {query.sent ? (
            <div className="disclaimer" role="status">{words.sent}</div>
          ) : (
            <form action={requestPasswordReset}>
              <input type="hidden" name="locale" value={locale} />
              <div className="form-field">
                <label>{words.email}</label>
                <input name="email" type="email" autoComplete="email" required />
              </div>
              {errorMessage && <div className="disclaimer" role="alert">{errorMessage}</div>}
              <button className="primary-button">{words.send}</button>
            </form>
          )}
          <p style={{ marginTop: 20 }}>
            <Link href={`/${locale}/auth/login`} className="text-link">{words.back}</Link>
          </p>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
