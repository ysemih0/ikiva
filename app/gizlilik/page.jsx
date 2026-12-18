import { Brand } from "../home";
import { Kunye, Translated, usePolicy } from "../kunye";
import { t, N_, rich, href, home, lang, LangSwitch } from "../i18n";
export const metadata = { title: N_("Gizlilik | İkiva") };
const retention = [
  [
    N_("Kayıtsız profil"),
    N_("30 gün kullanılmayınca günlük temizlikte silinir."),
  ],
  [N_("Hesap, profil ve cevaplar"), N_("Profilini silene kadar.")],
  [
    N_("Mesajlar, eşleşmeler, şikâyetler"),
    N_("Taraflardan biri profilini silince birlikte silinir."),
  ],
  [N_("Araştırma kayıtları"), N_("İznini geri alınca veya profilini silince.")],
  [N_("Hassas tercihler"), N_("Açık rızanı geri alınca hemen silinir.")],
  [N_("Erişim (trafik) kayıtları"), N_("1 yıl, sonra silinir.")],
  [N_("KVKK başvuruları"), N_("Yanıtlandıktan 1 yıl sonra silinir.")],
  [
    N_("İmha kayıtları"),
    N_(
      "Ne zaman ve neden silindiği 3 yıl tutulur. Hangi profil olduğu 35 gün sonra silinir. İçerik tutulmaz.",
    ),
  ],
  [N_("Şifreli günlük yedekler"), N_("30 gün, sonra silinir.")],
];
// Hukuki sebep cümleleri bağlantı ve vurguyla birlikte tek parça çevrilir.
const purposes = [
  N_(
    "Hesabı ve profili oluşturmak, uyum analizini yapmak, keşifte uygun kişileri göstermek, eşleşme ve mesajlaşmayı sağlamak: <b>sözleşmenin kurulması ve ifası için gerekli olması (KVKK m.5/2-c)</b>. Sözleşme, kayıtta kabul ettiğin <a>Kullanım Koşullarıdır</a>.",
  ),
  N_(
    "Görmek istediğin cinsiyet ve ilişki modeli cevabın (cinsel hayata ilişkin özel nitelikli veri sayılabilir): <b>açık rızan (KVKK m.6/3)</b>. Rıza isteğe bağlıdır, vermezsen bu iki tercih boş kalır ve hizmetin geri kalanı aynen çalışır. Rızanı profilinden istediğin an geri alabilirsin, o zaman bu cevaplar silinir.",
  ),
  N_(
    "Araştırmaya katılım (öneri sırası, puanlar, buluşma ve iletişim değerlendirmeleri): <b>açık rızan (KVKK m.5/1)</b>. Profilinden kapatınca ilgili kayıtlar silinir.",
  ),
  N_(
    "Kötüye kullanımı önlemek, şikâyetleri incelemek, hız sınırı ve güvenlik: <b>temel hak ve özgürlüklerine zarar vermemek kaydıyla meşru menfaat (KVKK m.5/2-f)</b>.",
  ),
  N_(
    "Erişim kayıtlarını 1 yıl saklamak ve yetkili makamların kanuni taleplerini karşılamak: <b>kanunlarda öngörülme ve hukuki yükümlülük (KVKK m.5/2-a ve ç; 5651 sayılı Kanun m.5)</b>.",
  ),
  N_(
    "KVKK başvurularını yanıtlamak ve imha kaydını tutmak: <b>hukuki yükümlülük (KVKK m.5/2-ç, m.13)</b>.",
  ),
];
const tags = {
  b: (s) => <strong>{s}</strong>,
  a: (s) => (
    <a className="link" href={href("terms")}>
      {s}
    </a>
  ),
};
export default function Privacy() {
  const info = usePolicy();
  return (
    <article className="doc stack">
      <div className="between">
        <Brand />
        <LangSwitch />
      </div>
      <h2>{t("Kişisel verilerin işlenmesine ilişkin aydınlatma metni")}</h2>
      <p className="muted">
        {t("İkiva · 18+ · Sürüm {0}", [info?.notice || "…"])}
      </p>
      <p>
        {t(
          "Bu metin 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) madde 10 uyarınca, İkiva'yı kullandığında verilerinin nasıl işlendiğini anlatır.",
        )}
      </p>
      <Translated />
      <Kunye info={info} />

      <h3>{t("Hangi verileri, nasıl topluyoruz")}</h3>
      <p>
        {t(
          "Verileri, sitedeki formlara elektronik olarak yazdıkların ve sunucunun bağlantı sırasında otomatik tuttuğu kayıtlar yoluyla topluyoruz:",
        )}
      </p>
      <ul className="plain">
        <li>
          {t(
            "Profil: takma ad, yaşından hesaplanan yaklaşık doğum tarihi, şehir, isteğe bağlı ülke, cinsiyetin, tanıtım, ilgi alanları, ayarların.",
          )}
        </li>
        <li>
          {t(
            "Değerlendirme cevapları: kişilik, değerler, ilişki beklentileri, iletişim ve yaşam tarzı soruları.",
          )}
        </li>
        <li>
          {t(
            'İsteğe bağlı keşif modülleri: düşünme tarzı, ilgi alanları, mizah, yaşam amaçları ve birlikte üretme tarzı. "Duygular ve esneklik" ile "Temel ihtiyaçlar" cevapları yalnız sana görünür, hiçbir eşleşmede ve karşılaştırma raporunda kullanılmaz. Din ve siyasi görüş sorulmaz.',
          )}
        </li>
        <li>
          {t(
            "Hesap: kullanıcı adı, şifre doğrulayıcısı ve oturum çerezi. Eski hesaplarda kurtarma anahtarının özeti bulunabilir. E-posta ile girişte ve e-posta koduyla şifre yenilerken şifre, şifreli bağlantıdan İkiva sunucusuna iletilir. Şifrenin kendisi kaydedilmez.",
          )}
        </li>
        <li>
          {t(
            "Kullanım: beğeni ve geçişler, eşleşmeler, mesajlar, şikâyetler, isteğe bağlı reveal fotoğrafı, KVKK başvuruların.",
          )}
        </li>
        <li>
          {t(
            "Erişim kaydı: IP adresi, tarih ve saat, istenen sayfa, işlem ve sonucu. Çerezler ve adres satırındaki parametreler kayda yazılmaz.",
          )}
        </li>
      </ul>
      <p>
        {t(
          "Yaş beyanı kimlik doğrulaması sağlamaz. Hassas bilgileri ve başka kişilerin verilerini serbest metin alanlarına yazma.",
        )}
      </p>

      <h3>{t("Amaçlar ve hukuki sebepler")}</h3>
      <ul className="plain">
        {purposes.map((text) => (
          <li key={text}>{rich(t(text), tags)}</li>
        ))}
      </ul>

      <h3>{t("Otomatik analiz")}</h3>
      <p>
        {t(
          "Uyum endeksi ve keşif sırası cevaplarından otomatik olarak hesaplanır. Kesin şart olarak işaretlediğin tercihlere uymayan kişiler birbirine gösterilmez. Kişilik puanları eşleşmeye katılmaz. Otomatik analizle aleyhine bir sonuç çıktığını düşünüyorsan itiraz edebilirsin.",
        )}
      </p>

      <h3>{t("Kimler görür, kime aktarılır")}</h3>
      <ul className="plain">
        <li>
          {t(
            "Diğer üyeler: keşfi açarsan takma ad, yaş, şehir ve belirttiysen ülke, tanıtım, ilgi alanları ve karşılıklı uyum özeti; eşleşince mesajların ve reveal fotoğrafın. Ham cevapların gösterilmez, ama uyum notlarından bazı tercihlerin çıkarılabilir.",
          )}
        </li>
        <li>
          {t(
            "Yeni karşılaştırma davetlerinde gönderen bağlantıyı oluştururken, bağlantıyı ilk kullanan kişi de kabul ederken paylaşımı onaylar. İki taraf birbirinin takma adını, düşünce kartlarını ve seçilen türde ortak raporu görebilir. Rapor boyut puanlarını, ortak eğilimleri ve ilgiler, amaçlar, mizah veya proje rolleri gibi konularda özetleri içerebilir. Tek tek cevaplar ve kişisel ölçek puanları gösterilmez. İki taraf da daveti iptal edebilir. İptal edildiğinde veya 7 günün sonunda rapor ikiniz için de kapanır.",
          )}
        </li>
        <li>
          {t(
            'Arkadaşlık, entelektüel ve proje keşfi: her biri ayrı açılır. Açtığın modda, o modu açmış ve yaş aralığınız karşılıklı uyan kişiler takma adını, yaşını, şehrini, tanıtımını, ilgi etiketlerini ve o moddaki uyum özetinizi görür. Romantik tercihlerin, kişilik, duygu ve ihtiyaç puanların bu modlarda kullanılmaz ve gösterilmez. "Yalnız kendi cinsiyetimden" seçeneği için profildeki cinsiyetin kullanılır. Engellediğin kişi seni hiçbir modda göremez.',
          )}
        </li>
        <li>
          {t(
            "Düşünce kartları: yazdığın en çok 3 kısa yanıt yalnız karşılıklı eşleştiğin ve karşılaştırmayı onayladığın kişilere görünür, keşifte gösterilmez ve hiçbir puana girmez. Şikâyet edilirse moderatör kartları görür ve kaldırabilir. Kartları istediğin an silebilirsin; hesabını silince kartlar da silinir. Sağlık, inanç veya siyasi görüş gibi bilgileri kartlara yazmamanı öneririz.",
          )}
        </li>
        <li>
          {t(
            "Barındırma sağlayıcısı: İkiva, Sunucun Bilgi İletişim Teknolojileri (ViHyper) tarafından İstanbul'daki veri merkezinde sağlanan sanal sunucuda çalışır. Sağlayıcı veri işleyen olarak altyapıyı sunar, hizmet paketi kapsamında sunucunun haftalık yedeğini alır ve teknik destek talebinde sunucuya erişebilir. Bu yedeklerin saklama süresi sağlayıcının hizmet koşullarına bağlıdır.",
          )}
        </li>
        <li>
          {t(
            "Yetkili kamu kurum ve kuruluşları ile yargı mercileri: yalnız kanuni talep olduğunda ve talep edilen kadarıyla.",
          )}
        </li>
      </ul>
      <p>
        {t(
          "Uygulama veritabanı Türkiye’dedir. Alan adının DNS kaydı Cloudflare'de tutulur, sayfa istekleri ve veriler Cloudflare'den geçmez. Kaynak kodu GitHub'da tutulur ve kişisel veri içermez. Hizmet 16 Aralık 2026'ya kadar Cloudflare, Inc. altyapısında çalıştı ve o tarihe kadarki veriler Türkiye dışındaki sunucularda işlenmiş olabilir. Bu veriler Türkiye'deki sunucuya taşındı. Taşıma sırasında veritabanı kopyası şifreli bağlantıyla, yalnız aktarım süresince GitHub'ın yurt dışındaki geçici bir sunucusundan geçti ve orada saklanmadı. Eski altyapıdaki kopyalar silinecek.",
        )}
      </p>

      <h3>{t("E-posta doğrulaması ve kurtarma")}</h3>
      <p>
        {t(
          "E-posta doğrulaması etkin olduğunda girdiğin adres, hesap kurmak, doğrulamak ve erişimini geri kazandırmak için kullanılır (KVKK m.5/2-c). İkiva uygulama veritabanında adres yerine gizli anahtarla üretilen bir özet tutulur. Bu da kişisel veridir; diğer üyelere gösterilmez, profil silindiğinde silinir. Kodun kendisi kaydedilmez. 10 dakika sonra geçersiz olur; süre dolan kod kayıtları ve kişisel veri içerebilen geçici güvenlik sayaçları en geç bir sonraki günlük temizlikte silinir.",
        )}
      </p>
      <p>
        {t(
          "Kod gönderiminde adres, tek kullanımlık kod, iletinin amacı ve teslimat bilgileri gönderim hizmeti ve seçtiğin posta kutusu sağlayıcısı tarafından işlenir. Bu bilgiler, sağlayıcıların ülkelerine ve alt işleyenlerine göre Türkiye dışında işlenebilir veya posta kutusunda ya da iletim günlüklerinde kalabilir. Psikolojik profil, test sonuçları, mesajlar ve partner tercihleri bu iletilere eklenmez. Misafir olarak e-posta vermeden devam edebilirsin.",
        )}
      </p>
      {info?.emailAuth && info.mailProvider && (
        <p>{info.mailProvider[lang()] || info.mailProvider.tr}</p>
      )}

      <h3>{t("Saklama süreleri")}</h3>
      <ul className="plain">
        {retention.map(([k, v]) => (
          <li key={k}>
            <strong>{t(k)}:</strong> {t(v)}
          </li>
        ))}
      </ul>
      <p>
        {t(
          "Profilini sildiğinde aktif veritabanındaki bağlantılı kayıtlar hemen silinir. Yedekler kendi sürelerinin sonunda kendiliğinden silinir; bir yedekten geri dönülürse silinmiş profiller yeniden silinir. Bağlantı Let's Encrypt sertifikasıyla şifrelenir, yedekler şifreli tutulur.",
        )}
      </p>

      <h3>{t("Reveal fotoğrafı")}</h3>
      <p>
        {t(
          "İsteğe bağlı. Yüklemeden önce cihazında küçültülür ve konum gibi dosya bilgileri silinir. Sadece karşılıklı eşleştiğin kişi, eşleşmeden 10 dakika sonra ve ikiniz de fotoğraf eklediyseniz görür. Şikâyet edilen fotoğrafı moderasyon görebilir ve kaldırabilir. Karşı tarafın ekran görüntüsü almasını engelleyemeyiz.",
        )}
      </p>

      <h3>{t("Mesajlar")}</h3>
      <p>
        {t(
          "Yazışmalar sunucuda saklanır, model eğitimine girmez ve uçtan uca şifreli değildir. Moderasyon yalnız şikâyet metnini ve fotoğraf şikâyetinde ilgili fotoğrafı görür.",
        )}
      </p>

      <h3>{t("Hakların ve başvuru")}</h3>
      <p>
        {t(
          "KVKK madde 11 uyarınca verilerinin işlenip işlenmediğini öğrenme, işlendiyse bilgi isteme, amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlendiyse düzeltilmesini, şartları oluştuğunda silinmesini veya yok edilmesini ve bu işlemlerin aktarılan kişilere bildirilmesini isteme, yalnız otomatik sistemlerle analiz edilmesi sonucu aleyhine çıkan sonuca itiraz etme ve kanuna aykırı işleme nedeniyle zararının giderilmesini isteme hakların var.",
        )}
      </p>
      <p>
        {t(
          "Başvurunu profil sayfandaki “KVKK başvurusu” bölümünden yapabilirsin; yanıt aynı yerde görünür. Profilin yoksa veya ona ulaşamıyorsan yukarıdaki adrese yazılı olarak başvurabilirsin. Başvuruları en geç 30 gün içinde ücretsiz yanıtlarız. Verilerini indirmek ve profilini silmek için profil sayfasındaki düğmeler beklemeden çalışır. Başvuruda şifre veya kurtarma anahtarı paylaşma. Yanıttan memnun kalmazsan Kişisel Verileri Koruma Kurulu'na şikâyette bulunabilirsin.",
        )}
      </p>
      <a className="link" href={home()}>
        {t("Ana sayfa")}
      </a>
    </article>
  );
}
