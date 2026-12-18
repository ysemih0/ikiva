import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Orbit,
  Users,
  MessagesSquare,
  Shapes,
  Link2,
  Compass,
  Plus,
} from "lucide-react";
import { core, minutes } from "./assessment";
import { modes, modeIds } from "../core/modes.mjs";
import "./showcase.css";
import InstallApp from "./InstallApp";
import { t, N_, href, home, LangSwitch } from "./i18n";

export function Brand({ onHome }) {
  return (
    <a
      href={home()}
      onClick={onHome}
      className="brand"
      aria-label={t("ikiva ana sayfa")}
    >
      ikiva<i>.</i>
    </a>
  );
}

const stories = {
  romantic: [
    Orbit,
    N_("Birlikte ne kadar zaman geçirmek istersiniz?"),
    N_(
      "Yakınlık, iletişim ve birlikte geçirdiğiniz zaman için ikinizin de beklentilerine bakın.",
    ),
    N_(
      "Birlikte geçireceğiniz akşamlar ikiniz için de önemli. Gün içinde ne sıklıkla yazışmak istediğinizi konuşabilirsiniz.",
    ),
  ],
  friend: [
    Users,
    N_("Aynı şeylere mi gülüyorsunuz?"),
    N_(
      "Ortak ilgi alanlarınızı, mizahınızı ve sosyalleşme temponuzu karşılaştırın.",
    ),
    N_(
      "İkiniz de doğa yürüyüşlerini seviyorsunuz. Biriniz kalabalık gezileri, diğeriniz baş başa yürümeyi tercih ediyor.",
    ),
  ],
  mind: [
    MessagesSquare,
    N_("Farklı düşününce sohbet nasıl ilerliyor?"),
    N_(
      "Merak ettiğiniz konuları ve fikir ayrılıklarına ne kadar açık olduğunuzu keşfedin.",
    ),
    N_(
      "İkinizi de psikoloji ve felsefe heyecanlandırıyor. İlk sohbet için bir soru: Son zamanlarda hangi konuda fikrin değişti?",
    ),
  ],
  project: [
    Shapes,
    N_("Birlikte bir şey üretseniz kim ne yapar?"),
    N_(
      "İş bölümünü, ayırabileceğiniz zamanı ve çalışma temponuzu yan yana görün.",
    ),
    N_(
      "Biriniz planlamayı, diğeriniz uygulamayı seviyor. Başlamadan önce haftada kaç saat ayırabileceğinizi netleştirin.",
    ),
  ],
};
export function ModePicker({ active, select }) {
  return (
    <div className="ik-options" role="group" aria-label={t("Bağlantı türü")}>
      {modeIds.map((id) => {
        const Icon = stories[id][0];
        return (
          <button
            key={id}
            type="button"
            aria-pressed={id === active}
            onClick={() => select(id)}
          >
            <Icon size={18} aria-hidden="true" />
            {t(modes[id].label)}
          </button>
        );
      })}
    </div>
  );
}

// Decorative contours. No profile data is used.
function Contours({ pair }) {
  return (
    <svg viewBox="0 0 460 244" aria-hidden="true" className="ik-art">
      {[0, 1].map((side) => (
        <g
          key={side}
          transform={`translate(${230 + (side ? 1 : -1) * (pair ? 67 : 30)} 122) rotate(${side ? -31 : 31})`}
          stroke={side ? "#ff621c" : "#ffe3bd"}
          fill="none"
        >
          {Array.from({ length: 38 }, (_, i) => (
            <ellipse
              key={i}
              cx={i * 0.76 - 14}
              cy={0}
              rx={143 - i * 1.72}
              ry={62 + i * 0.32}
              transform={`rotate(${(side ? -1 : 1) * i * 1.72})`}
              strokeOpacity={0.85 - i * 0.015}
              strokeWidth={i % 9 === 0 ? 1.45 : 0.85}
            />
          ))}
          <circle
            r="6"
            fill={side ? "#ff621c" : "#ffe3bd"}
            stroke="#171512"
            strokeWidth="2"
          />
        </g>
      ))}
    </svg>
  );
}
function Preview() {
  const [pair, setPair] = useState(false);
  return (
    <section className="ik-sample" aria-label={t("Etkileşimli örnek")}>
      <div className="ik-switch">
        {[t("Kişisel atlas"), t("Ortak rapor")].map((s, i) => (
          <button
            key={s}
            onClick={() => setPair(Boolean(i))}
            aria-pressed={pair === Boolean(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <Contours pair={pair} />
      <div aria-live="polite" className="ik-caption">
        <span className="ik-tag">
          {pair ? t("Örnek · Arkadaşlık") : t("Örnek · Değerlerin")}
        </span>
        <h3>
          {pair ? t("Ortak merak, farklı tempo") : t("Özerklik ve yenilik")}
        </h3>
        <p>
          {pair
            ? t(
                "İkiniz de yeni yerler keşfetmeyi seviyorsunuz. Biriniz her hafta, diğeriniz ayda bir buluşmak istiyor.",
              )
            : t(
                "Kendi kararlarını vermek ve yeni şeyler denemek, değerlerin arasında öne çıkıyor.",
              )}
        </p>
      </div>
    </section>
  );
}
const faq = [
  [
    N_("Flört etmek istemesem de kullanabilir miyim?"),
    N_(
      "Evet. Atlasını yalnız kendin için kullanabilir, bir arkadaşına davet gönderebilir veya sadece ilgilendiğin keşif modlarını açabilirsin. Romantik keşif ayrı çalışır.",
    ),
  ],
  [
    N_("Uyum nasıl hesaplanıyor?"),
    N_(
      "Her mod farklı sorulara bakar. Romantik modda iki tarafın beklentilerini ayrı ayrı hesaplarız. Birlikte üretirken iş bölümüne de bakarız. Endeks, yanıtlarınızdaki örtüşmeyi özetler.",
    ),
  ],
  [
    N_("Kişilik testim eşleşmeyi etkiliyor mu?"),
    N_(
      "Hayır. Araştırmalar kişilik benzerliğinin ilişki tatminine ek katkısının çok küçük olduğunu gösteriyor. Kişilik profilin kendini tanıman için; kimseyi “daha iyi” ya da “daha kötü” partner diye sıralamıyoruz.",
    ),
  ],
  [
    N_("Cevaplarımı kim görür?"),
    N_(
      "Diğer üyeler tek tek cevaplarını ve kişilik puanlarını görmez. Takma adını, yaşını, şehrini, yazdığın kısa tanıtımı ve aranızdaki uyumun özetini görür; bu özetten bazı tercihlerin çıkarılabilir.",
    ),
  ],
  [
    N_("Kayıt olmadan kullanabilir miyim?"),
    N_(
      "Evet. Atlasını oluşturabilir, kartını indirebilir ve biriyle karşılaştırabilirsin. Misafir profiline erişim bu tarayıcıya bağlıdır. Çerezini silmeden önce kalıcı hesaba geçersen aynı verilerle başka cihazdan da giriş yapabilirsin.",
    ),
  ],
  [
    N_("Fotoğraf hiç yok mu?"),
    N_(
      "Kartlarda yok. İstersen bir fotoğraf eklersin; sadece eşleştiğin kişi, eşleşmeden 10 dakika sonra görür. O da eklemediyse ikinize de açılmaz.",
    ),
  ],
  [N_("Ücretli mi?"), N_("Hayır. Reklam da yok.")],
];
export function Landing({ start, active, guest }) {
  const [mode, setMode] = useState("friend");
  const [, question, body, example] = stories[mode].map((x) =>
    typeof x === "string" ? t(x) : x,
  );
  return (
    <div className="ik-page">
      <header className="ik-head ik-head-home">
        <Brand />
        <nav>
          <LangSwitch />
          {active ? (
            <button className="primary" onClick={() => start("resume")}>
              {t("Devam et")} <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <>
              <button className="primary" onClick={() => start("signup")}>
                {t("Kayıt ol")}
              </button>
              <button className="outline" onClick={() => start("login")}>
                {t("Giriş yap")}
              </button>
            </>
          )}
        </nav>
      </header>
      <main>
        <section className="ik-intro">
          <div>
            <span className="ik-tag">{t("Kişilik ve uyum · 18+")}</span>
            <h1>
              {t("Önce kendini tanı.")}
              <br />
              <em>{t("Sonra uyumu bul.")}</em>
            </h1>
            <p className="ik-lead">
              {t(
                "Kişisel atlasında değerlerini, meraklarını ve ilişkide neye ihtiyaç duyduğunu keşfet. Birini davet et, nerede buluştuğunuzu birlikte görün.",
              )}
            </p>
            <div className="ik-actions">
              <button
                className="primary"
                onClick={() => start(active ? "atlas" : "guest")}
              >
                {active ? t("Atlasım") : t("Atlasımı oluştur")}{" "}
                <ArrowRight size={19} />
              </button>
              <a href="#davet">
                <Link2 size={18} />
                {t("Davetle karşılaştır")}
              </a>
            </div>
            <p className="ik-fine">
              {t("Ücretsiz · Yaklaşık {0} dakika · Kayıt şart değil", [
                minutes(core),
              ])}
            </p>
            <a className="ik-science-link" href={href("science")}>
              {t("Bilimsel yöntem")}{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <InstallApp />
          </div>
          <Preview />
        </section>
        <section className="ik-section" id="modlar">
          <span className="ik-tag">{t("Dört bağlantı türü")}</span>
          <h2>{t("Kiminle, ne için?")}</h2>
          <p className="ik-text">
            {t(
              "Tanıdığın biriyle karşılaştırabilir veya ilgini çeken modları ayrı ayrı açıp yeni insanlarla tanışabilirsin. Keşif kartlarında fotoğraf yok.",
            )}
          </p>
          <ModePicker active={mode} select={setMode} />
          <div className="ik-demo" aria-live="polite">
            <div>
              <h3>{question}</h3>
              <p>{body}</p>
              <a href={href("science", "#" + mode)}>
                {t("Nasıl hesaplanıyor?")} <ArrowUpRight size={16} />
              </a>
            </div>
            <div>
              <span className="ik-tag">{t("Örnek karşılaştırma")}</span>
              <p>{example}</p>
            </div>
          </div>
        </section>
        <section className="ik-section ik-invite" id="davet">
          <div>
            <span className="ik-tag">{t("Davetle karşılaştır")}</span>
            <h2>{t("Aklında biri var mı?")}</h2>
            <p className="ik-text">
              {t(
                "Partnerinle, arkadaşınla ya da bir projeye birlikte başlamak istediğin kişiyle deneyebilirsin. Keşfi açman gerekmiyor.",
              )}
            </p>
            <button className="primary" onClick={() => start("card")}>
              {active ? t("Uyum kartıma git") : t("Uyum kartı oluştur")}{" "}
              <ArrowRight size={18} />
            </button>
          </div>
          <ol>
            {[
              [
                t("Atlasını oluştur"),
                t(
                  "Kısa değerlendirmeyi tamamla. İstediğin zaman yeni bölümler ekleyebilir veya atlas kartını indirebilirsin.",
                ),
              ],
              [
                t("Bağlantını gönder"),
                t(
                  "Atlasında “Karşılaştırma daveti oluştur” seçeneğine dokun. Türü seçip 7 gün geçerli bağlantıyı paylaş.",
                ),
              ],
              [
                t("Birlikte inceleyin"),
                t(
                  "İkiniz de onaylayınca ortak rapor açılır. Tek tek yanıtlarınız ve kişilik puanlarınız size özel kalır.",
                ),
              ],
            ].map(([title, desc]) => (
              <li key={title}>
                <strong>{title}</strong>
                <p>{desc}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="ik-section ik-faq">
          <div>
            <h2>{t("Merak edilenler")}</h2>
            <a href={href("science")}>
              <Compass size={18} /> {t("Yöntem ve kaynaklar")}
            </a>
          </div>
          <div>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {t(q)}
                  <Plus size={18} />
                </summary>
                <p>{t(a)}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="ik-foot">
        <Brand />
        {!active || guest ? (
          <button onClick={() => start("signup")}>
            {guest ? t("Kalıcı hesaba geç") : t("Hesap aç")}
          </button>
        ) : (
          <button onClick={() => start("resume")}>{t("Devam et")}</button>
        )}
        <a href={href("privacy")}>{t("Gizlilik")}</a>
        <a href={href("terms")}>{t("Kullanım Koşulları")}</a>
        <a href="/yonetim">{t("Yönetim")}</a>
        <span>18+</span>
        <LangSwitch />
      </footer>
    </div>
  );
}
