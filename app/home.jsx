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

export function Brand() {
  return (
    <a href="/" className="brand" aria-label="ikiva ana sayfa">
      ikiva<i>.</i>
    </a>
  );
}

const stories = {
  romantic: [
    Orbit,
    "Birlikte ne kadar zaman geçirmek istersiniz?",
    "Yakınlık, iletişim ve birlikte geçirdiğiniz zaman için ikinizin de beklentilerine bakın.",
    "Birlikte geçireceğiniz akşamlar ikiniz için de önemli. Gün içinde ne sıklıkla yazışmak istediğinizi konuşabilirsiniz.",
  ],
  friend: [
    Users,
    "Aynı şeylere mi gülüyorsunuz?",
    "Ortak ilgi alanlarınızı, mizahınızı ve sosyalleşme temponuzu karşılaştırın.",
    "İkiniz de doğa yürüyüşlerini seviyorsunuz. Biriniz kalabalık gezileri, diğeriniz baş başa yürümeyi tercih ediyor.",
  ],
  mind: [
    MessagesSquare,
    "Farklı düşününce sohbet nasıl ilerliyor?",
    "Merak ettiğiniz konuları ve fikir ayrılıklarına ne kadar açık olduğunuzu keşfedin.",
    "İkinizi de psikoloji ve felsefe heyecanlandırıyor. İlk sohbet için bir soru: Son zamanlarda hangi konuda fikrin değişti?",
  ],
  project: [
    Shapes,
    "Birlikte bir şey üretseniz kim ne yapar?",
    "İş bölümünü, ayırabileceğiniz zamanı ve çalışma temponuzu yan yana görün.",
    "Biriniz planlamayı, diğeriniz uygulamayı seviyor. Başlamadan önce haftada kaç saat ayırabileceğinizi netleştirin.",
  ],
};
export function ModePicker({ active, select }) {
  return (
    <div className="ik-options" role="group" aria-label="Bağlantı türü">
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
            {modes[id].label}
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
    <section className="ik-sample" aria-label="Etkileşimli örnek">
      <div className="ik-switch">
        {["Kişisel atlas", "Ortak rapor"].map((s, i) => (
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
          {pair ? "Örnek · Arkadaşlık" : "Örnek · Değerlerin"}
        </span>
        <h3>{pair ? "Ortak merak, farklı tempo" : "Özerklik ve yenilik"}</h3>
        <p>
          {pair
            ? "İkiniz de yeni yerler keşfetmeyi seviyorsunuz. Biriniz her hafta, diğeriniz ayda bir buluşmak istiyor."
            : "Kendi kararlarını vermek ve yeni şeyler denemek, değerlerin arasında öne çıkıyor."}
        </p>
      </div>
    </section>
  );
}
const faq = [
  [
    "Flört etmek istemesem de kullanabilir miyim?",
    "Evet. Atlasını yalnız kendin için kullanabilir, bir arkadaşına davet gönderebilir veya sadece ilgilendiğin keşif modlarını açabilirsin. Romantik keşif ayrı çalışır.",
  ],
  [
    "Uyum nasıl hesaplanıyor?",
    "Her mod farklı sorulara bakar. Romantik modda iki tarafın beklentilerini ayrı ayrı hesaplarız. Birlikte üretirken iş bölümüne de bakarız. Endeks, yanıtlarınızdaki örtüşmeyi özetler.",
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
    "Kartlarda yok. İstersen bir fotoğraf eklersin; sadece eşleştiğin kişi, eşleşmeden 10 dakika sonra görür. O da eklemediyse ikinize de açılmaz.",
  ],
  ["Ücretli mi?", "Hayır. Reklam da yok."],
];
export function Landing({ start }) {
  const [mode, setMode] = useState("friend");
  const [, question, body, example] = stories[mode];
  return (
    <div className="ik-page">
      <header className="ik-head">
        <Brand />
        <nav>
          <a href="/bilim">Bilimsel yöntem</a>
          <button className="outline" onClick={() => start("login")}>
            Giriş
          </button>
        </nav>
      </header>
      <main>
        <section className="ik-intro">
          <div>
            <span className="ik-tag">Kişilik ve uyum · 18+</span>
            <h1>
              Önce kendini tanı.
              <br />
              <em>Sonra uyumu bul.</em>
            </h1>
            <p className="ik-lead">
              Kişisel atlasında değerlerini, meraklarını ve ilişkide neye
              ihtiyaç duyduğunu keşfet. Birini davet et, nerede buluştuğunuzu
              birlikte görün.
            </p>
            <div className="ik-actions">
              <button className="primary" onClick={() => start("guest")}>
                Atlasımı oluştur <ArrowRight size={19} />
              </button>
              <a href="#davet">
                <Link2 size={18} />
                Davetle karşılaştır
              </a>
            </div>
            <p className="ik-fine">
              Ücretsiz · Yaklaşık {minutes(core)} dakika · Kayıt şart değil
            </p>
          </div>
          <Preview />
        </section>
        <section className="ik-section" id="modlar">
          <span className="ik-tag">Dört bağlantı türü</span>
          <h2>Kiminle, ne için?</h2>
          <p className="ik-text">
            Tanıdığın biriyle karşılaştırabilir veya ilgini çeken modları ayrı
            ayrı açıp yeni insanlarla tanışabilirsin. Keşif kartlarında fotoğraf
            yok.
          </p>
          <ModePicker active={mode} select={setMode} />
          <div className="ik-demo" aria-live="polite">
            <div>
              <h3>{question}</h3>
              <p>{body}</p>
              <a href={"/bilim#" + mode}>
                Nasıl hesaplanıyor? <ArrowUpRight size={16} />
              </a>
            </div>
            <div>
              <span className="ik-tag">Örnek karşılaştırma</span>
              <p>{example}</p>
            </div>
          </div>
        </section>
        <section className="ik-section ik-invite" id="davet">
          <div>
            <span className="ik-tag">Davetle karşılaştır</span>
            <h2>Aklında biri var mı?</h2>
            <p className="ik-text">
              Partnerinle, arkadaşınla ya da bir projeye birlikte başlamak
              istediğin kişiyle deneyebilirsin. Keşfi açman gerekmiyor.
            </p>
            <button className="primary" onClick={() => start("guest")}>
              Atlasımla başla <ArrowRight size={18} />
            </button>
          </div>
          <ol>
            {[
              [
                "Atlasını oluştur",
                "Kısa değerlendirmeyi tamamla. İstediğin zaman yeni bölümler ekleyebilir veya atlas kartını indirebilirsin.",
              ],
              [
                "Bağlantını gönder",
                "Atlasında “Karşılaştırma daveti oluştur” seçeneğine dokun. Türü seçip 7 gün geçerli bağlantıyı paylaş.",
              ],
              [
                "Birlikte inceleyin",
                "İkiniz de onaylayınca ortak rapor açılır. Tek tek yanıtlarınız ve kişilik puanlarınız size özel kalır.",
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
            <h2>Merak edilenler</h2>
            <a href="/bilim">
              <Compass size={18} /> Yöntem ve kaynaklar
            </a>
          </div>
          <div>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus size={18} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="ik-foot">
        <Brand />
        <button onClick={() => start("signup")}>Hesap aç</button>
        <a href="/gizlilik">Gizlilik</a>
        <a href="/kosullar">Kullanım Koşulları</a>
        <a href="/yonetim">Yönetim</a>
        <span>18+</span>
      </footer>
    </div>
  );
}
