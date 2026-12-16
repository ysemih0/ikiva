import { Brand } from "../home";
export const metadata = {
  title: "Big Five kişilik testi ve ilişki uyumu | İkiva yöntemi",
};
export default function Science() {
  return (
    <article className="doc stack">
      <Brand />
      <h2>Uyumu nasıl ölçüyoruz?</h2>
      <p>
        İki insanın aynı şeyleri sevmesi, birbirinden aynı şeyleri beklediği
        anlamına gelmez. İkiva her iki kişinin ne sunduğunu, ne beklediğini ve
        ne kadar esnek olduğunu ayrı ayrı sorar. Uyumu tek bir sayıya
        indirgemeden, neden önerildiğinizi ve nerede farklı olduğunuzu
        gösteririz.
      </p>
      <h3>Temel değerlendirme ve modüller</h3>
      <p>
        Temel değerlendirme yaklaşık beş dakikalık 40 sorudur: dört ilişki
        hedefi, 20 maddelik kısa kişilik formu, on değer, dört ilişki ihtiyacı
        ve sigara ile alkol tercihi. Sonra istediğin zaman tam kişilik profili,
        ihtiyaçlar ve iletişim, zihin ve sohbet, yaşam tarzı, gelecek planları
        ve yakınlık modüllerini ekleyebilirsin. Eksik modül puanı düşürmez; o
        alan “henüz bilinmiyor” olarak kalır.
      </p>
      <h3>Big Five kişilik profili</h3>
      <p>
        Temel değerlendirmede Mini-IPIP kullanırız: 50 maddelik IPIP Big Five
        ölçeğinden seçilmiş, her boyutta dört maddelik, ayrıca geçerliği
        sınanmış kısa form. Tam profil modülü kalan 30 maddeyi ekler ve
        puanların 50 maddelik formla hesaplanır. Ters ifadeler 6’dan çıkarılarak
        puanlanır. Türkçe çevirimiz yerel bir geçerlik çalışmasından geçmedi, bu
        yüzden yüzdelik veya norm vermiyoruz.
      </p>
      <p>
        Kişilik puanları eşleşme endeksine katılmaz. Evli çiftlerle yapılan
        büyük çalışmalarda kişilik benzerliği, iki kişinin kendi özellikleri
        hesaba katıldıktan sonra ilişki tatmininin binde beşinden azını
        açıkladı. Bazı özelliklerin tatminle bağlantısı var, ama bunu kullanmak
        insanları “daha iyi partner” diye sıralamak olurdu. Kişilik profili
        kendini tanıman için.
      </p>
      <h3>Değerler</h3>
      <p>
        On değere verdiğin puanlardan kendi ortalamanı çıkarırız. Böylece her
        şeye aynı puanı vermek sahte bir benzerlik oluşturmaz. İki kişinin
        öncelik sıralamalarının benzerliği hesaplanır. Bu maddeler Schwartz
        kuramından esinlenen, uygulamaya özgü deneysel ifadelerdir.
      </p>
      <h3>Karşılıklı beklentiler</h3>
      <p>
        İlişki beklentileri, karşılıklı ihtiyaçlar, iletişim, entelektüel
        paylaşım ve yaşam tarzında senin beklentinle onun kendini tanımlaması,
        onun beklentisiyle de senin kendini tanımlaman ayrı ayrı
        karşılaştırılır. Örneğin mesajlaşma beklentin 5, karşındakinin
        alışkanlığı 3 ve toleransın bir basamaksa bu yöndeki örtüşme 75 olur.
        Önemli bir tercih esnek olanın üç katı ağırlık taşır. Kesin şartlar puan
        değil filtredir.
      </p>
      <p>
        İlişki beklentileri 25, karşılıklı ihtiyaçlar 20, değerler, entelektüel
        paylaşım ve yaşam tarzı 15’er, iletişim 10 ağırlık taşır. Bu katsayılar
        araştırmadan tahmin edilmiş etkiler değil, başlangıç hipotezleridir.
        Veri kapsamı azaldıkça ilgili ağırlık azalır. 30 puanlık kapsam
        oluşmadan genel endeks göstermeyiz. İki yönün harmonik ortalaması düşük
        kalan yöne daha duyarlıdır, tek taraflı uyum yüksek sonuç vermez.
      </p>
      <h3>Ne söyleyemeyiz</h3>
      <p>
        İlk çekim ve belirli bir kişiye özgü ilgi, tanışmadan önce toplanan yüzü
        aşkın ölçüyle bile büyük ölçüde öngörülemedi. Endeks, beyanların
        karşılıklı örtüşmesinin özetidir; ilişkinin tutma olasılığı değildir.
        Yakınlık (bağlanma) puanları yalnız sana görünür ve eşleşmeye katılmaz.
      </p>
      <p>
        Sonuçlar psikolojik değerlendirme, tanı veya danışmanlık değildir. Bir
        kişiyi ya da ilişkiyi “iyi” veya “kötü” diye sınıflandırmak için
        kullanılmamalıdır.
      </p>
      <h3>Kaynaklar</h3>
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
        <a className="link" key={u} href={u} rel="noreferrer">
          {t}
        </a>
      ))}
      <a href="/" className="primary">
        Kendini tanımaya başla
      </a>
    </article>
  );
}
