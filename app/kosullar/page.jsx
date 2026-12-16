import { Brand } from "../home";
import { Kunye, usePolicy } from "../kunye";
import { terms } from "../../core/access.mjs";
import { t, N_, href, home, LangSwitch } from "../i18n";
import { Translated } from "../kunye";
export const metadata = { title: N_("Kullanım Koşulları | İkiva") };
const sections = [
  [
    N_("Hizmet"),
    [
      N_(
        "İkiva ücretsiz, bireysel olarak geliştirilen bir kişilik ve ilişki uyumu platformudur. Değerlendirme, uyum analizi, keşif, eşleşme ve mesajlaşma sunar.",
      ),
      N_(
        "Uyum endeksi, iki kişinin beyanlarının karşılıklı örtüşmesinin özetidir. İlişkinin tutacağına dair bir tahmin, psikolojik tanı veya profesyonel danışmanlık değildir. Bir eşleşme veya ilişki sonucu garanti etmeyiz.",
      ),
      N_(
        "Hizmet geliştirme aşamasındadır. Özellikleri değiştirebilir, geçici olarak durdurabilir veya makul bir süre önceden duyurarak sonlandırabiliriz.",
      ),
    ],
  ],
  [
    N_("Kimler kullanabilir"),
    [
      N_(
        "İkiva yalnız 18 yaşını doldurmuş kişiler içindir. Yaşını doğru beyan etmen gerekir.",
      ),
      N_(
        "Her kişi yalnız bir profil kullanır. Başkası adına veya sahte kimlikle profil açılamaz.",
      ),
    ],
  ],
  [
    N_("Kurallar"),
    [
      N_(
        "Taciz, tehdit, nefret söylemi, ayrımcılık, müstehcenlik ve cinsel içerik paylaşılamaz.",
      ),
      N_(
        "Reşit olmayanlara ilişkin her türlü cinsel içerik kesinlikle yasaktır ve yetkili makamlara bildirilir.",
      ),
      N_(
        "Başkalarının kişisel verilerini, fotoğrafını veya yazışmalarını izinsiz paylaşamazsın. Reveal fotoğrafı sana ait olmalı ve seni göstermeli.",
      ),
      N_(
        "Reklam, dolandırıcılık, para isteme, toplu mesaj ve otomatik araçlarla kullanım yasaktır.",
      ),
      N_("Hukuka aykırı içerik ve davranışlar yasaktır."),
    ],
  ],
  [
    N_("Şikâyet ve moderasyon"),
    [
      N_(
        "Kurallara aykırı bir profil, mesaj veya fotoğrafı uygulama içinden şikâyet edebilir ya da aşağıdaki iletişim adresine bildirebilirsin.",
      ),
      N_(
        "Şikâyetleri inceleriz. Gerekirse içeriği kaldırır, profili geçici olarak askıya alır veya kapatırız. Hukuka aykırı içerik bize bildirildiğinde 5651 sayılı Kanun uyarınca yayından kaldırılır.",
      ),
    ],
  ],
  [
    N_("Güvenliğin"),
    [
      N_(
        "Tanımadığın biriyle buluşurken kalabalık bir yer seç, bir yakınına haber ver ve kişisel bilgilerini aceleyle paylaşma.",
      ),
      N_(
        "Karşı tarafın ekran görüntüsü almasını teknik olarak engelleyemeyiz.",
      ),
    ],
  ],
  [
    N_("Hesabın sona ermesi"),
    [
      N_("Profilini istediğin an profil sayfasından silebilirsin."),
      N_(
        "Bu koşulları ağır veya tekrar eden biçimde ihlal eden profilleri kapatabiliriz.",
      ),
      N_("Kayıtsız profiller 30 gün kullanılmayınca silinir."),
    ],
  ],
  [
    N_("Sorumluluk"),
    [
      N_(
        "Hizmeti özenle sunarız, ancak kesintisiz veya hatasız çalışacağını taahhüt edemeyiz.",
      ),
      N_(
        "Üyelerin birbirleriyle paylaştıkları içerikten ve kendi aralarındaki ilişkilerden, kanunun izin verdiği ölçüde sorumlu değiliz. Kast ve ağır ihmalden doğan sorumluluk saklıdır.",
      ),
    ],
  ],
  [
    N_("Kişisel veriler"),
    [
      N_(
        "Verilerini nasıl işlediğimizi aydınlatma metninde anlatıyoruz. Görmek istediğin cinsiyet ve ilişki modeli gibi hassas tercihler yalnız ayrıca verdiğin açık rızayla işlenir.",
      ),
    ],
  ],
  [
    N_("Değişiklikler ve uygulanacak hukuk"),
    [
      N_(
        "Bu koşulları değiştirirsek önemli değişiklikleri bir sonraki girişinde gösterir ve onayını isteriz.",
      ),
      N_(
        "Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Tüketici olarak kanunun sana tanıdığı başvuru yolları saklıdır.",
      ),
    ],
  ],
];
export default function Terms() {
  const info = usePolicy();
  return (
    <article className="doc stack">
      <div className="between">
        <Brand />
        <LangSwitch />
      </div>
      <h2>{t("Kullanım Koşulları")}</h2>
      <p className="muted">{t("İkiva · 18+ · Sürüm {0}", [terms])}</p>
      <Translated />
      <Kunye info={info} />
      {sections.map(([title, items]) => (
        <section key={title} className="stack">
          <h3>{t(title)}</h3>
          {items.map((tv) => (
            <p key={tv}>{t(tv)}</p>
          ))}
        </section>
      ))}
      <p>
        <a className="link" href={href("privacy")}>
          {t("Aydınlatma metni")}
        </a>
      </p>
      <a className="link" href={home()}>
        {t("Ana sayfa")}
      </a>
    </article>
  );
}
