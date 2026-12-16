import { core, minutes } from "./assessment";

export function Brand() {
  return (
    <a href="/" className="brand" aria-label="ikiva ana sayfa">
      ikiva<i>.</i>
    </a>
  );
}

const steps = [
  [
    "Kendini tanı",
    "Yaklaşık " +
      minutes(core) +
      " dakikalık temel değerlendirme: ilişki hedeflerin, kısa Big Five kişilik formu, değerlerin ve ihtiyaçların. Sonuçların hemen hazır.",
  ],
  [
    "Uyumunu anla",
    "Kartlarda fotoğraf yok. Her kişide neden önerildiğini, hangi beklentilerinizin karşılıklı örtüştüğünü ve nerede farklı olduğunuzu görürsün.",
  ],
  [
    "Bağ kur",
    "İkiniz de ilgilenirseniz sohbet açılır. 10 dakika sonra fotoğraflarınız ikinize aynı anda açılır.",
  ],
];
const faq = [
  [
    "Flört etmek istemesem de kullanabilir miyim?",
    "Evet. Kişilik ve değer profilin, ilişkide neye ihtiyaç duyduğunun analizi ve paylaşılabilir kartın ücretsiz. Bir arkadaşını ya da partnerini davet edip, ikiniz de onaylarsanız karşılıklı uyumunuza birlikte bakabilirsiniz.",
  ],
  [
    "Uyum nasıl hesaplanıyor?",
    "Değerler, ilişki beklentileri, karşılıklı ihtiyaçlar, iletişim, entelektüel paylaşım ve yaşam tarzı ayrı ayrı ve iki yönlü değerlendirilir. O sana uyuyor ama sen ona uymuyorsan uyum düşer. Endeks bir başarı olasılığı değil; neden önerildiğinizi ve farklarınızı açıkça gösteriyoruz.",
  ],
  [
    "Kişilik testim eşleşmeyi etkiliyor mu?",
    "Hayır. Araştırmalar kişilik benzerliğinin ilişki tatminine ek katkısının çok küçük olduğunu gösteriyor. Kişilik profilin kendini tanıman için; kimseyi “daha iyi” ya da “daha kötü” partner diye sıralamıyoruz.",
  ],
  [
    "Cevaplarımı kim görür?",
    "Diğer üyeler tek tek cevaplarını ve kişilik puanlarını görmez. Takma adını, yaşını, şehrini, yazdığın kısa tanıtımı ve aranızdaki uyumun özetini görür; bu özetten bazı tercihlerin çıkarılabilir.",
  ],
  [
    "Kayıt olmadan kullanabilir miyim?",
    "Evet. Profilin bu tarayıcının çerezine bağlı kalır. Çerezleri silersen profilin ve sohbetlerin de gider. İstediğin an kullanıcı adı ve şifre ekleyip kalıcı yapabilirsin.",
  ],
  [
    "Fotoğraf hiç yok mu?",
    "Kartlarda yok. Bir reveal fotoğrafı eklersin; sadece eşleştiğin kişi, eşleşmeden 10 dakika sonra görür. O da eklemediyse ikinize de açılmaz.",
  ],
  ["Ücretli mi?", "Hayır. Reklam da yok."],
];

export function Landing({ start }) {
  return (
    <div className="landing">
      <header className="top">
        <Brand />
        <button className="pill" onClick={() => start("login")}>
          Giriş
        </button>
      </header>
      <section className="hero">
        <span className="kicker">
          Araştırmalara dayanan kişilik ve ilişki uyumu · 18+
        </span>
        <h1>
          Önce kendini tanı.
          <br />
          Sonra <span className="hot">uyumu</span> bul.
        </h1>
        <p>
          Kişiliğin, değerlerin ve ilişkide neye ihtiyaç duyduğun üzerinden, iki
          yönlü ve açıklanabilir uyum. Fotoğraf sonra gelir. Kayıt şart değil.
        </p>
        <div className="mock" aria-hidden="true">
          <div className="insightdemo">
            <div className="between">
              <strong>Deniz, 29</strong>
              <span className="muted small">endeks 78 · kapsam 85</span>
            </div>
            <span className="kicker">Neden önerildi</span>
            <ul className="plain why">
              <li>İkinizin de öncelikli değeri: Özerklik</li>
              <li>Çocuk sahibi olmak · beklentin karşılanıyor</li>
              <li>Birlikte zaman geçirmek · beklentin karşılanıyor</li>
            </ul>
            <span className="kicker">Konuşmaya değer farklar</span>
            <ul className="plain gap">
              <li>Gün içinde mesajlaşmak</li>
            </ul>
          </div>
        </div>
        <button className="primary wide big" onClick={() => start("guest")}>
          Hemen başla
        </button>
        <button className="outline wide" onClick={() => start("signup")}>
          Hesap aç
        </button>
      </section>
      <section className="steps">
        {steps.map(([t, d], i) => (
          <div key={t}>
            <b>0{i + 1}</b>
            <div>
              <h3>{t}</h3>
              <p className="muted">{d}</p>
            </div>
          </div>
        ))}
      </section>
      <section className="faq">
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p className="muted">{a}</p>
          </details>
        ))}
      </section>
      <footer className="foot">
        <a href="/bilim">Puan nasıl hesaplanıyor?</a>
        <a href="/gizlilik">Gizlilik</a>
        <a href="/kosullar">Kullanım Koşulları</a>
        <a href="/yonetim">Yönetim</a>
        <span>18+</span>
      </footer>
    </div>
  );
}
