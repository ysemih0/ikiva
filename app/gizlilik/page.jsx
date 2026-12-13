import { Brand } from "../home";
export const metadata = { title: "Gizlilik | İkiva" };
export default function Privacy() {
  return (
    <article className="desk stack">
      <Brand />
      <h2>Gizlilik ve kontrol</h2>
      <p>
        Bu sürüm yalnızca proje sahibinin denemesi içindir. Kurgusal bilgiler
        kullan. Gerçek kişisel, mahrem veya sağlık bilgisi girme. Yaş beyanı
        kimlik doğrulaması sağlamaz.
      </p>
      <h3>Bu cihazda</h3>
      <p>
        Hesapsız testte yanıtlar yalnız bu tarayıcıda saklanır. Cihazı paylaşan
        başkaları bunları görebilir. Ayarlardan kaldırabilirsin.
      </p>
      <h3>Hesap açtığında</h3>
      <p>
        ChatGPT oturumuna bağlı site kimliğini, yaş hesabı için doğum tarihini,
        takma adını, ayarlarını ve yanıtlarını sunucuda tutarız. Barındırma ve
        oturum için OpenAI Sites, veri saklamak için D1 kullanılır. Yurt dışında
        işleme söz konusu olabilir. Profilin başlangıçta gizli.
      </p>
      <p>
        Keşfi açarsan takma ad, yaş, şehir, tanıtım, ilgi alanları ve karşılıklı
        uyum özetin uygun adaylara görünür. Ham cevaplar paylaşılmaz. Özetlerden
        bazı tercihlerin çıkarılabilir. Keşfi kapatmak mevcut bağlantılarını
        sonlandırmaz. Davetler yedi gün geçerli ve ayrıca iptal edilebilir.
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
        Hesap açık kaldıkça profil ve konuşmalar saklanır. Kendi verilerini
        indirip hesabı sildiğinde aktif veritabanındaki bağlantılı kayıtlar da
        kaldırılır. Sağlayıcının yedekleri ayrı sürelere tabi olabilir. Bu işlem
        ChatGPT hesabını etkilemez.
      </p>
      <a className="link" href="/">
        Ana sayfa
      </a>
    </article>
  );
}
