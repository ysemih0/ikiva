"use client";
import {
  Sparkles,
  Sun,
  Moon,
  Clock3,
  ShieldCheck,
  Orbit,
  Shapes,
  Fingerprint,
  Flower2,
  Menu,
  X,
  Plus,
  Minus,
} from "lucide-react";
import { useState } from "react";
export function Brand() {
  return (
    <a href="/" className="brand">
      <img src="/favicon.svg" alt="" />
      ikiva
    </a>
  );
}
export function Theme({ dark, toggle }) {
  return (
    <button
      className="icon"
      onClick={toggle}
      aria-label={dark ? "Açık tema" : "Koyu tema"}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
const features = [
  [
    "Kendini tanı",
    "Kişiliğini, temel değerlerini ve bir ilişkide neye ihtiyaç duyduğunu keşfet.",
    "Big Five bölümünde 50 ifade var. Modüllere ara verebilir, sonuçlarını sadece kendine saklayabilirsin.",
  ],
  [
    "Uyumunu gör",
    "Beklentilerinizin iki yönde nasıl örtüştüğünü karşılaştır.",
    "Bir arkadaşını veya partnerini davet et. İkiniz de onayladığınızda ortak noktalarınızı ve konuşmaya değer farklılıkları görürsünüz.",
  ],
  [
    "Bağ kur",
    "Fotoğraflardan önce fikirlerle ve ortak ilgi alanlarıyla tanış.",
    "İstersen keşfi aç. Birbirinizi beğenirseniz mesajlaşabilirsiniz. Karar vermek için acele etmen gerekmez.",
  ],
];
export function Motif({ n }) {
  return (
    <svg
      className="motif"
      viewBox="-65 -65 130 130"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
    >
      {Array.from({ length: n === 0 ? 14 : 20 }, (_, i) =>
        n === 0 ? (
          <ellipse
            key={i}
            rx="21"
            ry="54"
            transform={"rotate(" + (i * 180) / 14 + ")"}
          />
        ) : n === 1 ? (
          <ellipse
            key={i}
            cx="0"
            cy="0"
            rx="50"
            ry="32"
            transform={
              "rotate(" + (i * 5 - 25) + ") translate(" + (i - 9) * 1.35 + " 0)"
            }
          />
        ) : (
          <path
            key={i}
            d="M-52 0 C-48 -45 -17 -45 0 0 S48 45 52 0 C48 -45 17 -45 0 0 S-48 45 -52 0"
            transform={
              "rotate(" + (i * 2 - 25) + ") scale(1 " + (0.42 + i * 0.04) + ")"
            }
          />
        ),
      )}
    </svg>
  );
}
export function Home({ start, login, theme, has }) {
  const [menu, set] = useState(false),
    [open, expand] = useState(-1);
  return (
    <>
      <header className="wrap">
        <Brand />
        <nav className={menu ? "open" : ""} onClick={() => set(false)}>
          <a href="#nasil">Nasıl çalışır?</a>
          <a href="/bilim">Bilimsel yaklaşım</a>
          <a href="#sss">Sıkça sorulanlar</a>
          <a className="mobile" href="/?yonetim=1">
            Yönetim
          </a>
        </nav>
        <div className="row">
          <Theme {...theme} />
          <button className="outline" onClick={login}>
            {has ? "Panelim" : "Giriş yap"}
          </button>
          <button
            className="icon mobile"
            aria-label="Menü"
            onClick={() => set(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <div className="intro">
            <div className="eyebrow">
              <span className="line" /> Bilim temelli tanışma
            </div>
            <h1>
              Kendini tanı.
              <br />
              <em>Uyumunu keşfet.</em>
            </h1>
            <p>
              Kişiliğin, değerlerin ve ilişki beklentilerin üzerinden sana
              uyabilecek insanlarla tanış. Fotoğrafsız, kendi hızında.
            </p>
            <div className="heroActions">
              <button className="primary big" onClick={start}>
                <Sparkles size={21} />
                {has ? "Profilime dön" : "Ücretsiz teste başla"}
              </button>
              {!has && (
                <a className="link" href="/kayit">
                  Yeni üye oluştur →
                </a>
              )}
            </div>
            <div className="meta">
              <span>
                <Clock3 />
                10–15 dakika
              </span>
              <span>
                <ShieldCheck />
                Yanıtların gizli
              </span>
            </div>
          </div>
          <div className="art" aria-hidden="true">
            <img src="/duet.svg" alt="" />
            <i className="orbit" />
            <i className="orbit second" />
            <span className="pin pin1">
              <Fingerprint />
              Kişilik
            </span>
            <span className="pin pin2">
              <Flower2 />
              Değerler
            </span>
            <span className="pin pin3">
              <Orbit />
              İhtiyaçlar
            </span>
            <b className="star s1">✦</b>
            <b className="star s2">✦</b>
            <b className="star s3">✧</b>
          </div>
        </section>
        <section id="nasil">
          <h2>Nasıl çalışır?</h2>
          <div className="features">
            {features.map(([title, desc, more], i) => (
              <button
                key={i}
                aria-expanded={open === i}
                onClick={() => expand(open === i ? -1 : i)}
              >
                <Motif n={i} />
                <h3>{title}</h3>
                <p>{desc}</p>
                {open === i && <p>{more}</p>}
                <span className="corner">
                  {open === i ? <Minus /> : <Plus />}
                </span>
              </button>
            ))}
          </div>
        </section>
        <section id="sss" className="faq">
          <h2>Sıkça sorulanlar</h2>
          <div>
            {[
              [
                "Sadece testi çözebilir miyim?",
                "Evet. Keşif varsayılan olarak kapalı. Test için fotoğraf, şehir ve partner tercihi gerekmiyor.",
              ],
              [
                "Uyum puanı ne anlama geliyor?",
                "Seçtiğiniz önceliklerin karşılıklı örtüşmesini özetler. İlişkinin başarı ihtimalini göstermez.",
              ],
              [
                "Yanıtlarımı kim görebilir?",
                "Ham yanıtlarını başka üyelere göstermiyoruz. Keşfi açarsan profil bilgilerin ve uyum özetin uygun adaylarla paylaşılır.",
              ],
              [
                "İkiva ücretsiz mi?",
                "Evet. Testler, keşif ve mesajlaşma ücretsiz. Test için kayıt gerekmez. Keşif ve mesajlaşma yalnızca hesapla kullanılabilir.",
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="wrap">
        <Brand />
        <a href="/bilim">Yöntem ve kaynaklar</a>
        <a href="/gizlilik">Gizlilik</a>
        <a href="/kayit">Yeni üye oluştur</a>
        <a href="/?yonetim=1">Yönetim</a>
        <span>18+</span>
      </footer>
    </>
  );
}
