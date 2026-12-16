import { useEffect, useState } from "react";
import { Brand } from "../home";
export const metadata = { title: "Gizlilik | İkiva" };
export default function Privacy() {
  const [info, set] = useState(null);
  useEffect(() => {
    fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-ikiva": "1" },
      body: JSON.stringify({ op: "policy" }),
    })
      .then((r) => r.json())
      .then(set)
      .catch(() => set({}));
  }, []);
  return (
    <article className="doc stack">
      <Brand />
      <h2>Kişisel verilerin işlenmesi</h2>
      <p>İkiva · 18+ · {info?.notice || "16 Aralık 2026"}</p>
      {info?.controller && info?.contact ? (
        <p>
          Veri sorumlusu {info.controller}. Başvuru ve itiraz için{" "}
          {info.contact}
        </p>
      ) : (
        <p>
          Veri sorumlusu ve başvuru kanalı henüz ilan edilmedi. Bu metin mevcut
          işleyişi açıklar.
        </p>
      )}
      <p>
        Formlardan elektronik olarak verdiğin bilgiler ve bağlantı sırasında
        oluşan teknik kayıtlar işlenir. Sunucu, güvenlik amacıyla IP adresini,
        istenen adresi ve tarayıcı bilgisini erişim kaydında yedi gün tutar. Yaş
        beyanı kimlik doğrulaması sağlamaz.
      </p>
      <h3>Amaç ve hukuki dayanak</h3>
      <p>
        Hesap açtığında hesap ve mesaj hizmeti için gerekli veriler sözleşmenin
        kurulması ve ifası, kötüye kullanımı önlemek için sınırlı güvenlik
        kayıtları hak ve özgürlüklerin gözetilmesi koşuluyla meşru menfaat,
        zorunlu resmi talepler hukuki yükümlülük kapsamında değerlendirilir.
        İsteğe bağlı profil analizi, görünürlük ve araştırma için seçimlerin
        ayrı alınır. Hassas bilgileri ve başka kişilerin verilerini serbest
        metne yazma.
      </p>
      <h3>Kayıtsız kullandığında</h3>
      <p>
        Takma adını, yaşından hesaplanan yaklaşık doğum tarihini, ayarlarını ve
        test cevaplarını sunucuda bir profil olarak tutarız. Bu profile sadece
        tarayıcındaki oturum çereziyle ulaşılır. Çerez silinirse profile geri
        dönülemez. 30 gün kullanılmayan kayıtsız profiller, mesajları ve
        eşleşmeleriyle birlikte silinir. İstersen kullanıcı adı ve şifre
        ekleyerek profilini hesaba çevirebilirsin.
      </p>
      <h3>Hesap açtığında</h3>
      <p>
        Kullanıcı adını, şifreden cihazında türetilen doğrulama kaydını,
        kurtarma anahtarının özetini, yaş hesabı için yaklaşık doğum tarihini,
        takma adını, ayarlarını ve yanıtlarını sunucuda tutarız. Hizmet
        sağlayıcısı ve yasal olarak yetkili makamlar dışında, diğer üyeler
        yalnızca paylaşmayı seçtiğin bilgileri ve onlara gönderdiğin mesajları
        görür. Oturum çerezi kullanıldıkça uzar ve 30 gün kullanılmazsa geçersiz
        olur. Profilin başlangıçta gizli.
      </p>
      <p>
        Keşfi açarsan takma ad, yaş, şehir, tanıtım, ilgi alanları ve karşılıklı
        uyum özetin uygun adaylara görünür. Ham cevaplar paylaşılmaz. Özetlerden
        bazı tercihlerin çıkarılabilir. Keşfi kapatmak mevcut bağlantılarını
        sonlandırmaz. Davetler yedi gün geçerli ve ayrıca iptal edilebilir.
      </p>
      <h3>Barındırma</h3>
      <p>
        İkiva, Sunucun Bilgi İletişim Teknolojileri (ViHyper) tarafından
        İstanbul'daki veri merkezinde sağlanan sanal sunucuda çalışır. Profil,
        cevap, fotoğraf, mesaj ve oturum kayıtları bu sunucuda saklanır ve
        işlenir; sağlayıcı yalnızca altyapıyı sunar. Kişisel veriler yurt dışına
        aktarılmaz. Alan adının DNS kaydı Cloudflare'de tutulur; bu kayıt
        yalnızca adresin sunucuyu göstermesini sağlar, sayfa istekleri ve
        veriler Cloudflare'den geçmez. Bağlantı Let's Encrypt sertifikasıyla
        şifrelenir. Kaynak kodu GitHub'da tutulur ve kişisel veri içermez.
        Hizmet 16 Aralık 2026'ya kadar Cloudflare, Inc. altyapısında çalıştı ve
        o tarihe kadarki veriler Türkiye dışındaki sunucularda işlenmiş
        olabilir. Bu veriler Türkiye'deki sunucuya taşındı. Taşıma sırasında
        veritabanı kopyası şifreli bağlantıyla, yalnızca aktarım süresince
        GitHub'ın yurt dışındaki geçici bir sunucusundan geçti ve orada
        saklanmadı. Eski altyapıdaki kopyalar geçiş doğrulandıktan sonra
        silinir.
      </p>
      <h3>Reveal fotoğrafı</h3>
      <p>
        Reveal fotoğrafı isteğe bağlı. Yüklemeden önce cihazında küçültülür ve
        yeniden kaydedilir; bu sırada konum gibi dosya bilgileri silinir.
        Fotoğrafı sunucuda saklarız. Sadece karşılıklı eşleştiğin kişi,
        eşleşmeden 10 dakika sonra ve ikiniz de fotoğraf eklediyseniz görür.
        Engellediğinde erişim kapanır. Şikâyet edilen fotoğrafı moderasyon
        görebilir ve kaldırabilir. Fotoğrafını profil sayfasından istediğin an
        değiştirebilir veya silebilirsin. Karşı tarafın ekran görüntüsü almasını
        engelleyemeyiz.
      </p>
      <h3>Mesajlar ve araştırma</h3>
      <p>
        Yazışmalar sunucuda saklanır. İçerikler model eğitimine girmez. Uçtan
        uca şifreleme yok. Moderasyon ekranı şikâyet metnini, işlem durumunu ve
        fotoğraf şikâyetinde ilgili fotoğrafı gösterir. İki taraf da isterse
        önerilerin günü, sırası, kapsamı ve puanları ile buluşma ve iletişim
        değerlendirmeleri kaydedilir. İzin geri alındığında ilgili
        değerlendirmeler silinir.
      </p>
      <h3>Verilerini yönet</h3>
      <p>
        Hesap açık kaldıkça profil ve konuşmalar saklanır. Kendi verilerini
        indirip hesabı sildiğinde aktif veritabanındaki bağlantılı kayıtlar da
        kaldırılır. Veritabanının şifreli günlük yedekleri aynı sunucuda en çok
        30 gün tutulur, sonra silinir.
      </p>
      <p>
        Keşif ve araştırma izinlerini profil sayfasından kapatabilirsin. Hesap
        kapsamındaki iznini geri almak için verilerini indirebilir ve hesabını
        silebilirsin.
      </p>
      <h3>Başvuru ve itiraz</h3>
      <p>
        KVKK madde 11 kapsamında işleme durumunu, amacını ve alıcıları öğrenme,
        bilgi isteme, düzeltme, şartları oluştuğunda silme veya yok etme, ilgili
        işlemlerin alıcılara bildirilmesini isteme, yalnız otomatik analizle
        aleyhine çıkan sonuca itiraz ve kanuna aykırı işlem nedeniyle zararının
        giderilmesini isteme hakkın var. Başvuruda şifre veya kurtarma anahtarı
        paylaşma.
      </p>
      <a className="link" href="/">
        Ana sayfa
      </a>
    </article>
  );
}
