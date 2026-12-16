// Herkese açık sayfaların başlık ve açıklamaları (HTML, Open Graph). Derlemede vite.config.js
// her sayfa ve dil için ayrı HTML üretir; istemci dil değişince başlığı günceller.
export default {
  home: {
    title: "ikiva · Önce kendini tanı, sonra uyumu bul",
    description:
      "Ücretsiz Big Five kişilik ve değer profili. Karşılıklı ve açıklanabilir uyum, kartta fotoğraf yok. Kayıt şart değil.",
    image: "/og.png",
    imageAlt: "ikiva: önce kendini tanı, sonra uyumu bul",
  },
  science: {
    title: "Bilimsel yöntem · ikiva",
    description:
      "İkiva uyumu nasıl hesaplıyor: Mini-IPIP ve IPIP-50, Schwartz'tan esinlenen değerler, dört bağlantı modu, ağırlıklar, kapsam eşiği ve sınırlılıklar.",
    image: "/og.png",
    imageAlt: "ikiva: önce kendini tanı, sonra uyumu bul",
  },
  privacy: {
    title: "Aydınlatma metni · ikiva",
    description:
      "İkiva'nın kişisel verileri hangi amaçla, hangi hukuki sebeple ve ne kadar süre işlediği, haklarını nasıl kullanacağın.",
    image: "/og.png",
    imageAlt: "ikiva: önce kendini tanı, sonra uyumu bul",
  },
  terms: {
    title: "Kullanım Koşulları · ikiva",
    description: "İkiva'yı kullanma koşulları.",
    image: "/og.png",
    imageAlt: "ikiva: önce kendini tanı, sonra uyumu bul",
  },
};
