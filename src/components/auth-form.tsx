"use client";
import { authenticate, registerStudent } from "@/app/actions";
import { dictionaries, type Locale } from "@/lib/i18n";

export function AuthForm({
  locale,
  mode,
  error,
  checkEmail = false
}: {
  locale: Locale;
  mode: "login" | "register";
  error?: string;
  checkEmail?: boolean;
}) {
  const t = dictionaries[locale];
  const isRegister = mode === "register";
  const messages = {
    ru: {
      notConfigured: "Сервис авторизации временно недоступен.",
      credentials: "Проверьте email и пароль.",
      error: "Не удалось выполнить запрос. Проверьте введённые данные.",
      checkEmail: "Если регистрация прошла, проверьте почту для подтверждения аккаунта."
    },
    kk: {
      notConfigured: "Авторизация қызметі уақытша қолжетімсіз.",
      credentials: "Email мен құпиясөзді тексеріңіз.",
      error: "Сұрау орындалмады. Енгізілген деректерді тексеріңіз.",
      checkEmail: "Тіркелу сәтті болса, аккаунтты растау үшін поштаңызды тексеріңіз."
    },
    en: {
      notConfigured: "Authentication is temporarily unavailable.",
      credentials: "Check your email and password.",
      error: "Could not complete the request. Check your details.",
      checkEmail: "If registration succeeded, check your inbox to verify your account."
    }
  }[locale];

  return (
    <form action={isRegister ? registerStudent : authenticate}>
      <input type="hidden" name="locale" value={locale} />
      {isRegister && (
        <>
          <div className="form-field"><label>{t.fullName}</label><input required name="fullName" autoComplete="name" minLength={3} /></div>
          <div className="form-field"><label>{locale === "ru" ? "Номер студенческого" : locale === "kk" ? "Студенттік билет нөмірі" : "Student ID"}</label><input required name="studentNumber" /></div>
          <div className="form-field"><label>{t.university}</label><input required name="university" /></div>
          <div className="form-field">
            <label>{locale === "ru" ? "Предпочтительный тип общежития" : locale === "kk" ? "Жатақхана түріне таңдауыңыз" : "Dorm type preference"}</label>
            <select name="housingPreference" required>
              <option value="women">{locale === "ru" ? "Женское" : locale === "kk" ? "Әйелдерге арналған" : "Women only"}</option>
              <option value="men">{locale === "ru" ? "Мужское" : locale === "kk" ? "Ерлерге арналған" : "Men only"}</option>
              <option value="mixed">{locale === "ru" ? "Любой тип" : locale === "kk" ? "Кез келген" : "Any type"}</option>
            </select>
          </div>
          <div className="form-field"><label>{locale === "ru" ? "Факультет" : "Faculty"}</label><input required name="faculty" /></div>
          <div className="form-field"><label>{locale === "ru" ? "Курс" : locale === "kk" ? "Курс" : "Year"}</label><input required type="number" min="1" max="12" name="course" /></div>
          <div className="form-field"><label>{locale === "ru" ? "Телефон" : locale === "kk" ? "Телефон" : "Phone"}</label><input required type="tel" name="phone" autoComplete="tel" /></div>
        </>
      )}
      <div className="form-field"><label>{t.email}</label><input required type="email" name="email" autoComplete="email" /></div>
      <div className="form-field"><label>{t.password}</label><input required type="password" name="password" minLength={isRegister ? 10 : 8} autoComplete={isRegister ? "new-password" : "current-password"} /></div>
      {error && (
        <div className="disclaimer" role="alert">
          {error === "not-configured" ? messages.notConfigured : error === "credentials" ? messages.credentials : messages.error}
        </div>
      )}
      {checkEmail && <div className="disclaimer">{messages.checkEmail}</div>}
      <button className="primary-button" type="submit">{isRegister ? t.createAccount : t.signIn}</button>
    </form>
  );
}
