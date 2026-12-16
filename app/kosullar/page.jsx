import { Brand } from "../home";
import { Kunye, usePolicy } from "../kunye";
import { terms } from "../../core/access.mjs";
export const metadata = { title: "Kullanım Koşulları | İkiva" };
const sections = [
  [
    "Hizmet",
    [
      "İkiva ücretsiz, bireysel olarak geliştirilen bir kişilik ve ilişki uyumu platformudur. Değerlendirme, uyum analizi, keşif, eşleşme ve mesajlaşma sunar.",
      "Uyum endeksi, iki kişinin beyanlarının karşılıklı örtüşmesinin özetidir. İlişkinin tutacağına dair bir tahmin, psikolojik tanı veya profesyonel danışmanlık değildir. Bir eşleşme veya ilişki sonucu garanti etmeyiz.",
      "Hizmet geliştirme aşamasındadır. Özellikleri değiştirebilir, geçici olarak durdurabilir veya makul bir süre önceden duyurarak sonlandırabiliriz.",
    ],
  ],
  [
    "Kimler kullanabilir",
    [
      "İkiva yalnız 18 yaşını doldurmuş kişiler içindir. Yaşını doğru beyan etmen gerekir.",
      "Her kişi yalnız bir profil kullanır. Başkası adına veya sahte kimlikle profil açılamaz.",
    ],
  ],
  [
    "Kurallar",
    [
      "Taciz, tehdit, nefret söylemi, ayrımcılık, müstehcenlik ve cinsel içerik paylaşılamaz.",
      "Reşit olmayanlara ilişkin her türlü cinsel içerik kesinlikle yasaktır ve yetkili makamlara bildirilir.",
      "Başkalarının kişisel verilerini, fotoğrafını veya yazışmalarını izinsiz paylaşamazsın. Reveal fotoğrafı sana ait olmalı ve seni göstermeli.",
      "Reklam, dolandırıcılık, para isteme, toplu mesaj ve otomatik araçlarla kullanım yasaktır.",
      "Hukuka aykırı içerik ve davranışlar yasaktır.",
    ],
  ],
  [
    "Şikâyet ve moderasyon",
    [
      "Kurallara aykırı bir profil, mesaj veya fotoğrafı uygulama içinden şikâyet edebilir ya da aşağıdaki iletişim adresine bildirebilirsin.",
      "Şikâyetleri inceleriz. Gerekirse içeriği kaldırır, profili geçici olarak askıya alır veya kapatırız. Hukuka aykırı içerik bize bildirildiğinde 5651 sayılı Kanun uyarınca yayından kaldırılır.",
    ],
  ],
  [
    "Güvenliğin",
    [
      "Tanımadığın biriyle buluşurken kalabalık bir yer seç, bir yakınına haber ver ve kişisel bilgilerini aceleyle paylaşma.",
      "Karşı tarafın ekran görüntüsü almasını teknik olarak engelleyemeyiz.",
    ],
  ],
  [
    "Hesabın sona ermesi",
    [
      "Profilini istediğin an profil sayfasından silebilirsin.",
      "Bu koşulları ağır veya tekrar eden biçimde ihlal eden profilleri kapatabiliriz.",
      "Kayıtsız profiller 30 gün kullanılmayınca silinir.",
    ],
  ],
  [
    "Sorumluluk",
    [
      "Hizmeti özenle sunarız, ancak kesintisiz veya hatasız çalışacağını taahhüt edemeyiz.",
      "Üyelerin birbirleriyle paylaştıkları içerikten ve kendi aralarındaki ilişkilerden, kanunun izin verdiği ölçüde sorumlu değiliz. Kast ve ağır ihmalden doğan sorumluluk saklıdır.",
    ],
  ],
  [
    "Kişisel veriler",
    [
      "Verilerini nasıl işlediğimizi aydınlatma metninde anlatıyoruz. Görmek istediğin cinsiyet ve ilişki modeli gibi hassas tercihler yalnız ayrıca verdiğin açık rızayla işlenir.",
    ],
  ],
  [
    "Değişiklikler ve uygulanacak hukuk",
    [
      "Bu koşulları değiştirirsek önemli değişiklikleri bir sonraki girişinde gösterir ve onayını isteriz.",
      "Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Tüketici olarak kanunun sana tanıdığı başvuru yolları saklıdır.",
    ],
  ],
];
export default function Terms() {
  const info = usePolicy();
  return (
    <article className="doc stack">
      <Brand />
      <h2>Kullanım Koşulları</h2>
      <p className="muted">İkiva · 18+ · Sürüm {terms}</p>
      <Kunye info={info} />
      {sections.map(([title, items]) => (
        <section key={title} className="stack">
          <h3>{title}</h3>
          {items.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </section>
      ))}
      <p>
        <a className="link" href="/gizlilik">
          Aydınlatma metni
        </a>
      </p>
      <a className="link" href="/">
        Ana sayfa
      </a>
    </article>
  );
}
