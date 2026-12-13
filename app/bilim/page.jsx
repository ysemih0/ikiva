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
        ne kadar esnek olduğunu ayrı ayrı sorar.
      </p>
      <h3>Big Five kişilik testi</h3>
      <p>
        50 ifadenin her biri 1 ile 5 arasında. Olumsuz yönde yazılmış 24 madde
        ters puanlanır. Her boyutta 10 yanıt tamamlandığında ortalamayı
        gösteririz. Türkçe çevirimiz deneysel. Düşük ya da yüksek sonuç kişinin
        ilişki değerini belirlemez.
      </p>
      <h3>Hızlı test</h3>
      <p>
        Hızlı test, eşleştirmede ağırlığı olan dört bölümden (yaşam hedefleri,
        ilişki ihtiyaçları, zihin ve sohbet, yaşam tarzı) seçilmiş 16 sorudur.
        Detaylı testteki soruların aynısıdır, aynı şekilde puanlanır. Bir
        beklenti seçtiğinde önemi varsayılan olarak “Esnek” sayılır. Sıralı
        sorularda bir basamak fark tolerans içinde kabul edilir. Önemi soru
        ekranında değiştirebilirsin. Kişilik, değerler ve yakınlık soruları
        detaylı testte, raporun için.
      </p>
      <h3>Değerler ve bağlanma</h3>
      <p>
        On değere verdiğin puanlardan kendi ortalamanı çıkarırız. Böylece her
        şeye aynı puanı vermek sahte bir benzerlik oluşturmaz. Kaygı ve kaçınma
        bölümündeki altı özgün ifade sadece kendini gözlemlemen için. Klinik
        değerlendirme yapmıyoruz.
      </p>
      <h3>İdeal partner ve ilişki uyumu</h3>
      <p>
        Önce iki tarafın kesin koşullarını kontrol ederiz. Örneğin, mesajlaşma
        beklentin 5, karşındakinin alışkanlığı 3 ve toleransın bir basamaksa,
        dört basamakta bir puan kaybedersiniz. Bu yöndeki örtüşme 75 olur.
        Önemli bir tercih esnek olanın üç katı ağırlık taşır.
      </p>
      <p>
        Hedefler ve ihtiyaçlar 25’er, zihinsel paylaşım 20, yaşam tarzı ve
        değerler 15’er puan ağırlık taşır. Kapsam azaldıkça ilgili ağırlığı
        azaltırız. 30 puanlık kapsam oluşmadan genel endeks göstermeyiz. İki
        yönün harmonik ortalaması düşük kalan yöne daha duyarlıdır.
      </p>
      <p>
        Bu katsayılar deneme amaçlı. Endeks bir başarı olasılığı değil. Kişilik
        benzerliği ve bağlanma puanları sıralamaya girmez. İlk çekimi ve zamanla
        değişen ilişki tatminini tanışmadan önce kestirmek güç.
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
      ].map(([t, u]) => (
        <a className="link" key={u} href={u} rel="noreferrer">
          {t}
        </a>
      ))}
      <a href="/" className="primary">
        Teste başla
      </a>
    </article>
  );
}
