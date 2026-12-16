import { useEffect, useState } from "react";
import { Brand, ModePicker } from "../home";
import { categories, config } from "../../core/model.mjs";
import { modeIds, modes } from "../../core/modes.mjs";
export const metadata = {
  title: "Kişisel atlas ve dört uyum modeli | İkiva yöntemi",
};
const notes = {
  romantic: [
    "Beklentiler iki yönde de karşılanıyor mu?",
    "Her kişinin beklentisini diğerinin kendi davranışıyla karşılaştırırız. Dereceli sorularda tolerans içindeki fark puanı azaltmaz. Kategorik ilişki hedeflerinde yanıtın istenen seçenekle aynı olmasına bakarız. Önemli tercih, esnek tercihin üç katı ağırlık taşır.",
    "Mesajlaşma beklentin 5, karşındakinin alışkanlığı 3 ve toleransın bir basamaksa geriye bir basamak fark kalır. Bu yönde bu maddenin puanı 75 olur.",
    "Her boyutun ağırlığı, iki yönde de ne kadar veri olduğuna göre azalabilir. Önce iki ayrı ağırlıklı ortalama, sonra bunların harmonik ortalaması alınır. Yönler 90 ve 30 ise sonuç 45 olur. Böylece düşük kalan yön daha çok etkiler.",
  ],
  friend: [
    "Ortak ilgi ile ortak ilgisizliği nasıl ayırıyoruz?",
    "Arkadaşlıkta nelerden keyif aldığınıza ve gündelik temponuza bakarız. İlgi puanlarının her birinden 1 çıkarırız. Her konu için düşük puanları toplayıp yüksek puanların toplamına böleriz. Bu, ağırlıklı Jaccard benzerliğidir.",
    "İkiniz de satranca 1 verirseniz bu ortak ilgisizlik size puan kazandırmaz. Biriniz 5, diğeriniz 3 verirse satranç paya 2, paydaya 4 ekler.",
    "Ortak ilgi için en az sekiz konuya ikinizin de yanıt vermesi gerekir. Ortak maddelerin hepsi iki kişide de en düşük puandaysa ilgi boyutu hesaplanmaz. Sosyal ritimde birlikte yanıtlanmış en az iki madde gerekir.",
  ],
  mind: [
    "Fikir ayrılığına ikiniz de açık mısınız?",
    "Sohbetin ortak zeminini değerlendiririz. Fikir ayrılığına açıklıkta iki kişinin düşük olan puanını kullanırız. Ortak merak alanlarında ilgi örtüşmesine bakarız. Bu model zekâyı ölçmez.",
    "Birinizin açıklık puanı 5, diğerinizinki 2 ise bu boyutun puanı 25 olur. İkiniz de 2 verdiğinizde de sonuç 25’tir. Burada salt benzerlik ödüllendirilmez.",
    "İki yönde de en az iki sohbet beklentisi karşılaştırılabiliyorsa toleranslı örtüşmelerin yön ortalamalarını harmonik ortalamayla birleştiririz. Aksi halde en az dört ortak yanıttan sohbet tarzı benzerliğine bakarız.",
  ],
  project: [
    "İşin hangi bölümlerini üstlenebilirsiniz?",
    "Altı proje rolünün her biri için ikinizin verdiği puanlardan yüksek olanı alıp bu altı değerin ortalamasını 0–100 aralığına taşırız. Böylece ikilinin birlikte ne kadar işi kapsayabildiğine bakarız.",
    "Bir role biriniz 5, diğeriniz 2 verirse o rol tam katkı yapar. İkiniz de 5 verirseniz katkı aynıdır. İkiniz de 1 verirseniz o rol boş kalır.",
    "Rol dağılımını hesaplamak için ikiniz de altı rolü yanıtlamalısınız. Zaman ve taahhüt ile çalışma temposunda ise yanıtlarınız birbirine yaklaştıkça puan artar. Bu karşılaştırma beceri sınavı değildir.",
  ],
};
function fromHash() {
  const id = typeof window === "undefined" ? "" : window.location.hash.slice(1);
  return modeIds.includes(id) ? id : "romantic";
}
export default function Science() {
  const [id, setId] = useState(fromHash);
  useEffect(() => {
    const update = () => setId(fromHash());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const model = modes[id],
    romantic = id === "romantic";
  const weights = romantic
    ? categories.map((c) => [c.label, c.weight])
    : model.dims.map(([, label, , weight]) => [label, weight]);
  const [heading, summary, example, detail] = notes[id];
  return (
    <div className="ik-page ik-method">
      <header className="ik-head">
        <Brand />
        <a href="/">Ana sayfaya dön ↗</a>
      </header>
      <main>
        <section className="ik-section">
          <span className="ik-tag">Bilimsel yöntem</span>
          <h1>
            Uyumu nasıl <em>ölçüyoruz?</em>
          </h1>
          <p className="ik-lead">
            Aynı şeylere güldüğün biriyle çalışma tempon farklı olabilir. Bu
            yüzden dört bağlantı türü için farklı sorular ve ayrı hesaplar
            kullanıyoruz.
          </p>
          <p>
            Endeks, verdiğiniz yanıtların seçtiğiniz konuda ne kadar örtüştüğünü
            0–100 arasında özetler. Örneğin 80 puan, ilişkinin %80 olasılıkla
            başarılı olacağı anlamına gelmez.
          </p>
          <ModePicker
            active={id}
            select={(next) => {
              setId(next);
              window.history.replaceState(null, "", "#" + next);
            }}
          />
          <article className="ik-calc" aria-live="polite">
            <span className="ik-tag">
              {model.label} · {model.version}
            </span>
            <h2>{heading}</h2>
            <p>{summary}</p>
            <aside>
              <strong>Bir örnek</strong>
              <p>{example}</p>
            </aside>
            <h3>Başlangıç ağırlıkları</h3>
            {weights.map(([name, w]) => (
              <div className="ik-weight" key={name}>
                <span>{name}</span>
                <div aria-hidden="true">
                  <div style={{ width: w + "%" }} />
                </div>
                <b>%{w}</b>
              </div>
            ))}
            <p>{detail}</p>
            {!romantic && (
              <p>
                Hesaplanabilen boyutların ağırlıklarını toplayarak kapsamı
                buluruz. Genel puan, bu boyutların ağırlıklı ortalamasıdır.
                Örneğin 25 ve 20 ağırlıklı iki boyutta 80 ve 60 alırsanız kapsam
                45, puan ise yuvarlandığında 71 olur.
              </p>
            )}
            <p>
              <strong>
                Kapsam eşiği {romantic ? config.minimum : model.minimum}/100.
              </strong>{" "}
              Bu eşiğin altında genel puanı göstermeyiz.{" "}
              {romantic
                ? "Keşifte kesin şartlar iki yönde filtre olarak uygulanır. Davetlerde yaş, şehir ve cinsiyet filtresi uygulanmaz."
                : "Bu modda kapsam eşiğine ulaşmayan ikililer keşifte birbirine önerilmez. Romantik tercihler hesaba katılmaz."}
            </p>
          </article>
          <p>
            Ağırlıklar ve eşikler İkiva’nın başlangıç varsayımlarıdır. Bunları
            gerçek ilişki sonuçlarıyla henüz doğrulamadık. Kapsam,
            karşılaştırmaya ne kadar bilgi girdiğini gösterir. İstatistiksel
            güven düzeyi vermez.
          </p>
        </section>
        <section className="ik-section">
          <span className="ik-tag">Kişisel atlas</span>
          <h2>Yanıtlarından ne çıkarıyoruz?</h2>
          <p>
            Temel değerlendirme yaklaşık beş dakika sürer. İlişki hedefleri,
            kişilik, değerler, ihtiyaçlar, sigara ve alkol tercihleri dahil en
            fazla 40 soru içerir. İlişki modeli sorusu ayrıca onayına bağlıdır.
            Sonradan eklediğin modüller atlasını genişletir.
          </p>
          <h3>Kişilik ve bağlanma</h3>
          <p>
            Big Five’ın beş boyutunu Mini-IPIP ile ölçüyoruz. Kısa formda her
            boyutta dört madde var. Kalan 30 maddeyi de yanıtlarsan 50 maddelik
            IPIP formuna geçiyoruz. Ters ifadelerde yanıtını 6’dan çıkarıyoruz.
            Türkçe çevirimizin yerel geçerliği sınanmadığı için toplumla
            kıyaslayan yüzdelikler vermiyoruz.
          </p>
          <p>
            Evli çiftleri inceleyen Dyrenforth ve arkadaşları, iki kişinin kendi
            özellikleri hesaba katıldığında kişilik benzerliğinin tatmindeki
            değişkenliğin %0,5’inden azını açıkladığını buldu. Bu bulgu yeni
            tanışan iki kişinin geleceğini söylemez. Kişilik, bağlanma, duygular
            ve esneklik ile kişisel temel ihtiyaç puanların eşleşmede
            kullanılmaz. Romantik modun karşılıklı ilişki ihtiyaçları ayrı
            sorulardır.
          </p>
          <h3>Değerler ve öncelikler</h3>
          <p>
            Schwartz’ın kuramından esinlenen on deneysel maddede her puandan
            kendi ortalamanı çıkarıyoruz. Sonra iki kişinin değer profilleri
            arasındaki kosinüs benzerliğini 0–100 aralığına dönüştürüyoruz. Her
            değere aynı puanı verdiğinde öncelik farkı oluşmaz ve bu alan
            hesaplanmaz.
          </p>
          <h3>İçgörülerin sınırları</h3>
          <p>
            Atlasındaki açıklamalar yanıtlarına göre çalışan kurallarla
            üretilir. Araştırma bulgularını, kuramsal açıklamaları ve sana
            yönelik yorumları ayrı etiketlerle gösteriyoruz. Uygulamaya özgü
            sorular deneysel. Sonuçlar klinik tanı veya psikolojik danışmanlık
            yerine geçmez.
          </p>
        </section>
        <section className="ik-section">
          <h2>Birlikte ne görürsünüz?</h2>
          <p>
            Davette bağlantı türünü sen seçersin. İkiniz de onaylayınca ortak
            rapor açılır. Örtüşen alanlarınızı ve konuşmaya değer farkları
            görürsünüz. Tek tek cevaplarınız paylaşılmaz. Daveti iptal ettiğinde
            rapor ikiniz için de kapanır.
          </p>
          <p>
            Keşifte her mod ayrı açılır. Mesafe, adayların gösterim sırasını
            etkiler. Düşünce kartları sohbet başlatmak içindir ve puana girmez.
          </p>
        </section>
        <section className="ik-section">
          <h2>Kaynaklar</h2>
          <p>
            Bu çalışmalar ölçüm ve tasarım tercihlerimize yön verdi. İkiva’nın
            eşleştirme modellerinin başarısını doğrudan sınamıyorlar.
          </p>
          <div className="ik-refs">
            {[
              [
                "IPIP · özgün maddeler ve anahtar",
                "https://ipip.ori.org/newBigFive5broadKey.htm",
              ],
              [
                "Schwartz · temel değerler",
                "https://scholarworks.gvsu.edu/orpc/vol2/iss1/11/",
              ],
              [
                "Dyrenforth ve arkadaşları · kişilik benzerliği",
                "https://pubmed.ncbi.nlm.nih.gov/20718544/",
              ],
              [
                "Joel ve arkadaşları · ilk çekim",
                "https://pubmed.ncbi.nlm.nih.gov/28853645/",
              ],
              [
                "Joel ve arkadaşları · mevcut çiftler",
                "https://pmc.ncbi.nlm.nih.gov/articles/PMC7431040/",
              ],
              [
                "Donnellan ve arkadaşları · Mini-IPIP",
                "https://pubmed.ncbi.nlm.nih.gov/16768595/",
              ],
              ["Mini-IPIP · anahtar", "https://ipip.ori.org/MiniIPIPKey.htm"],
              [
                "Eastwick ve arkadaşları · ideal partner tercihleri",
                "https://pubmed.ncbi.nlm.nih.gov/39480282/",
              ],
              [
                "Leikas ve arkadaşları · değer ve kişilik benzerliği",
                "https://doi.org/10.1016/j.paid.2017.11.024",
              ],
            ].map(([t, u]) => (
              <a key={u} href={u} rel="noreferrer">
                {t}
              </a>
            ))}
          </div>
          <a href="/" className="primary">
            İkiva’ya dön
          </a>
        </section>
      </main>
    </div>
  );
}
