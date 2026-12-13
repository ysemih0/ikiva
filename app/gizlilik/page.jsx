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
    <article className="desk stack">
      <Brand />
      <h2>Kişisel verilerin işlenmesi</h2>
      <p>İkiva · 18+ · {info?.notice || "13 Aralık 2026"}</p>
      {info?.controller && info?.contact ? (
        <p>
          Veri sorumlusu {info.controller}. Başvuru ve itiraz için{" "}
          {info.contact}
        </p>
      ) : (
        <p>
          Veri sorumlusu ve başvuru kanalı henüz ilan edilmedi. Bu metin mevcut
          işleyişi açıklar. Yalnız cihazda test seçeneğini kullanırsan
          yanıtların sunucuya gönderilmez.
        </p>
      )}
      <p>
        Formlardan elektronik olarak verdiğin bilgiler ve bağlantı sırasında
        oluşan teknik kayıtlar işlenir. Sayfa istekleri IP adresi ve tarayıcı
        bilgisiyle Cloudflare altyapısından geçer. Kullanıcı adı ve şifreyle
        giriş bu işlemi ortadan kaldırmaz. Yaş beyanı kimlik doğrulaması
        sağlamaz.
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
      <h3>Bu cihazda</h3>
      <p>
        Hesapsız testte yanıtlar yalnız bu tarayıcıda saklanır. Cihazı paylaşan
        başkaları bunları görebilir. Ayarlardan kaldırabilirsin.
      </p>
      <h3>Hesap açtığında</h3>
      <p>
        Kullanıcı adını, şifre doğrulama kaydını, yaş hesabı için doğum
        tarihini, takma adını, ayarlarını ve yanıtlarını sunucuda tutarız.
        Barındırma ve oturum için Cloudflare Workers, veri saklamak için D1
        kullanılır. Yurt dışında işleme söz konusu olabilir. Yurt dışı
        aktarımına ilişkin hukuki inceleme henüz tamamlanmadı. Hizmet
        sağlayıcısı ve yasal olarak yetkili makamlar dışında, diğer üyeler
        yalnızca paylaşmayı seçtiğin bilgileri ve onlara gönderdiğin mesajları
        görür. Oturum çerezi en çok yedi gün geçerlidir. Profilin başlangıçta
        gizli.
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
        kaldırılır. Sağlayıcının yedekleri ayrı sürelere tabi olabilir.
      </p>
      <p>
        Keşif ve araştırma izinlerini Ayarlar’dan kapatabilirsin. Hesap
        kapsamındaki iznini geri almak için verilerini indirebilir ve hesabını
        silebilirsin. Cihaz verileri tarayıcıyı temizleyene veya yerel profili
        kaldırana kadar kalır.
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
