import { Brand } from "../home";
export const metadata = { title: "Gizlilik | İkiva" };
export default function Privacy() {
  return (
    <article className="doc stack">
      <Brand />
      <h2>Gizlilik ve kontrol</h2>
      <p>
        İkiva deneme aşamasında bir proje. Yaş beyanı kimlik doğrulaması
        sağlamaz. Sağlık bilgisi veya başkalarına ait bilgi girme.
      </p>
      <h3>Kayıtsız kullandığında</h3>
      <p>
        Takma adını, yaşından hesaplanan yaklaşık doğum tarihini, ayarlarını ve
        test cevaplarını sunucuda bir profil olarak tutarız. Bu profile sadece
        tarayıcındaki oturum çereziyle ulaşılır. Çerez silinirse profile geri
        dönülemez. 30 gün kullanılmayan kayıtsız profiller, mesajları ve
        eşleşmeleriyle birlikte silinir.
      </p>
      <h3>Hesap açtığında</h3>
      <p>
        Yukarıdakilere ek olarak kullanıcı adını ve şifreden türetilmiş bir
        doğrulama kaydını tutarız. Şifrenin kendisi sunucuya gelmez. Barındırma
        ve veri saklama için Cloudflare Workers ve D1 kullanılır. Veriler yurt
        dışında işlenebilir.
      </p>
      <p>
        Keşfi açarsan takma ad, yaş, şehir, tanıtım, ilgi alanları ve karşılıklı
        uyum özetin sana uyan kişilere görünür. Tek tek cevapların paylaşılmaz.
        Özetlerden bazı tercihlerin tahmin edilebilir. Keşfi kapatmak mevcut
        sohbetlerini sonlandırmaz. Davetler yedi gün geçerli ve iptal
        edilebilir.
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
        uca şifreleme yok. Moderasyon ekranı sadece şikâyet metnini ve işlem
        durumunu gösterir. İki taraf da isterse önerilerin günü, sırası, kapsamı
        ve puanları ile buluşma ve iletişim değerlendirmeleri kaydedilir. İzin
        geri alındığında ilgili değerlendirmeler silinir.
      </p>
      <h3>Verilerini yönet</h3>
      <p>
        Profilin açık kaldıkça profil ve konuşmalar saklanır. Verilerini profil
        sayfasından indirebilirsin. Profilini sildiğinde aktif veritabanındaki
        bağlantılı kayıtlar da kaldırılır. Sağlayıcının yedekleri ayrı sürelere
        tabi olabilir.
      </p>
      <a className="link" href="/">
        Ana sayfa
      </a>
    </article>
  );
}
