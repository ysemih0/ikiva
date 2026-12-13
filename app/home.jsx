import { quick } from "./assessment";

export function Brand() {
  return (
    <a href="/" className="brand" aria-label="ikiva ana sayfa">
      ikiva<i>.</i>
    </a>
  );
}

const steps = [
  [
    "Testi çöz",
    quick.length +
      " soru. Sen nasılsın, karşındakinden ne beklersin. Üç dakika.",
  ],
  [
    "Kaydır",
    "Kartta fotoğraf yok. Yaş, şehir, birkaç satır ve aranızdaki uyum puanı.",
  ],
  [
    "Yaz",
    "İkiniz de sağa kaydırdıysanız sohbet açılır. 10 dakika sonra fotoğraflarınız aynı anda açılır.",
  ],
];
const faq = [
  [
    "Kayıt olmadan kullanabilir miyim?",
    "Evet. Profilin bu tarayıcının çerezine bağlı kalır. Çerezleri silersen profilin ve sohbetlerin de gider. İstediğin an kullanıcı adı ve şifre ekleyip kalıcı yapabilirsin.",
  ],
  [
    "Uyum puanı neye göre?",
    "İkinizin cevaplarına ve birbirinizden beklentilerinize göre, iki yönlü hesaplanır. O sana uyuyor ama sen ona uymuyorsan puan düşer. Bir tahmin değil, başlangıç noktası.",
  ],
  [
    "Cevaplarımı kim görür?",
    "Kimse. Diğerleri sadece takma adını, yaşını, şehrini, yazdığın kısa tanıtımı ve aranızdaki puanı görür.",
  ],
  [
    "Fotoğraf hiç yok mu?",
    "Kartlarda yok. Bir reveal fotoğrafı eklersin; sadece eşleştiğin kişi, eşleşmeden 10 dakika sonra görür. O da eklemediyse ikinize de açılmaz. Sahte ya da yapay zekâ ile yapılmış gibi duran fotoğrafı tek dokunuşla şikâyet edebilirsin.",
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
        <span className="kicker">Önce uyum, sonra yüz · 18+</span>
        <h1>
          Önce test.
          <br />
          Sonra <span className="hot">kaydır.</span>
        </h1>
        <p>
          Ne istediğini söyle, sana gerçekten uyanları öne alalım. Kayıt şart
          değil.
        </p>
        <div className="mock" aria-hidden="true">
          <div className="swipecard tone0 demo">
            <div className="glyph">D</div>
            <div className="score">
              <b>87</b>
              <small>uyum</small>
            </div>
            <div className="cardbody">
              <div className="bar w70" />
              <div className="bar w40" />
            </div>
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
        <a href="/yonetim">Yönetim</a>
        <span>18+</span>
      </footer>
    </div>
  );
}
