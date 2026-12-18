import { N_ } from "./i18n";

// Each option has a follow-up prompt. These exercises never enter a profile or a model.
export const situations = {
  romantic: [
    {
      question: N_(
        "Ertesi gün önemli bir sunumun var. Gece yarısı partnerin bir tartışmayı bitirmeden uyuyamayacağını söylüyor. İlk adımın ne olur?",
      ),
      choices: [
        [
          N_("On dakika dinler, sabah için saat belirlerim."),
          N_(
            "On dakika dolduğunda partnerin hâlâ üzgünse konuşmayı nasıl kapatırsın?",
          ),
        ],
        [
          N_("Birlikte çözüm bulana kadar konuşurum."),
          N_(
            "Yorgunluk ses tonunu değiştirmeye başlarsa hangi işaretle ara verirsin?",
          ),
        ],
        [
          N_("Uyumaya gider, sabah ilk mesajı ben atarım."),
          N_(
            "Sessizliğinin ceza gibi anlaşılmaması için yatmadan önce ne söylersin?",
          ),
        ],
      ],
    },
    {
      question: N_(
        "İki aydır bir tatil için para biriktiriyorsunuz. Partnerinin ailesinin acil bir masrafı çıktı. Tatil bütçesinden yardım istiyor. Ne önerirsin?",
      ),
      choices: [
        [
          N_("Tatili erteler, birikimi birlikte kullanırız."),
          N_("Aynı talep bir ay sonra gelirse hangi sınır değişir?"),
        ],
        [
          N_("İkimizin de rahat ettiği bir üst sınır koyarız."),
          N_("Gelirleriniz farklıysa adil bir katkıyı nasıl tanımlarsın?"),
        ],
        [
          N_("Ortak bütçeyi korur, başka destek ararım."),
          N_(
            "Maddi katkı yapmadan yükü paylaşmanın somut bir yolu ne olabilir?",
          ),
        ],
      ],
    },
    {
      question: N_(
        "Başka bir şehirde altı aylık bir iş teklifi aldın. Üç gün içinde yanıt vermen gerekiyor. Partnerin burada yeni bir işe başladı. Önce ne yaparsın?",
      ),
      choices: [
        [
          N_("İşverenden esnek bir başlangıç isterim."),
          N_("Esneklik sağlanmazsa kararında hangi ihtiyaç ağır basar?"),
        ],
        [
          N_("Görüşme sıklığını ve masrafları birlikte planlarız."),
          N_(
            "İlk iki ziyaret iptal olursa planı ne zaman gözden geçirirsiniz?",
          ),
        ],
        [
          N_("Önce kalırsam nelerden vazgeçeceğimi düşünürüm."),
          N_(
            "Kalma kararının sonradan bir borç gibi hissedilmemesi için neye ihtiyacın var?",
          ),
        ],
      ],
    },
  ],
  friend: [
    {
      question: N_(
        "Arkadaşın üçüncü kez buluşmaya bir saat kala iptal ediyor. İşte zorlandığını biliyorsun. Bu defa ne yaparsın?",
      ),
      choices: [
        [
          N_("Yeni günü onun önermesini beklerim."),
          N_("İki hafta ses çıkmazsa beklemenin anlamı senin için değişir mi?"),
        ],
        [
          N_("Kısa bir telefon konuşması öneririm."),
          N_(
            "Senin de desteğe ihtiyacın olduğunda bunu nasıl dile getirirsin?",
          ),
        ],
        [
          N_("Ayırdığım zamanın boşa gitmesinin beni üzdüğünü söylerim."),
          N_("Arkadaşın savunmaya geçerse hangi somut değişikliği istersin?"),
        ],
      ],
    },
    {
      question: N_(
        "Bir grupta arkadaşın senin başına gelen utanç verici bir olayı şaka olarak anlatıyor. Herkes gülüyor. Nasıl karşılık verirsin?",
      ),
      choices: [
        [
          N_("Orada konuyu değiştirir, sonra özel olarak konuşurum."),
          N_("Bir daha anlatılmaması için hangi cümleyi kullanırsın?"),
        ],
        [
          N_("O anda rahatsız olduğumu söylerim."),
          N_("Şaka yaptığını söylerse niyetle etkiyi nasıl ayırırsın?"),
        ],
        [
          N_("Mizahla karşılık verir, anlatıyı kendim devralırım."),
          N_("Gülmen izin olarak yorumlanırsa sınırını nasıl gösterirsin?"),
        ],
      ],
    },
    {
      question: N_(
        "Bir arkadaşın iş arıyor. Ekibinde açık bir pozisyon var ama birlikte çalışmanın arkadaşlığınıza etkisinden emin değilsin. Ne yaparsın?",
      ),
      choices: [
        [
          N_("İlanı paylaşır, başvuruyu ona bırakırım."),
          N_("Senden referans isterse hangi konularda açıkça konuşabilirsin?"),
        ],
        [
          N_("Önce iş ve arkadaşlık sınırlarını konuşurum."),
          N_(
            "İşle ilgili bir anlaşmazlık hafta sonuna taşarsa nasıl durdurursun?",
          ),
        ],
        [
          N_("Başka ekiplerdeki fırsatları araştırırım."),
          N_(
            "Kendi ekibinden bahsetmediğini öğrenirse gerekçeni nasıl anlatırsın?",
          ),
        ],
      ],
    },
  ],
  mind: [
    {
      question: N_(
        "Bir arkadaşın ikinizin de inandığı bir görüşü çürüten araştırma gönderdi. Yalnızca on dakikan var. Önce neye bakarsın?",
      ),
      choices: [
        [
          N_("Kimlerin araştırmaya dahil edildiğine bakarım."),
          N_("Örneklem size benzemiyorsa hangi sonuç yine de işine yarar?"),
        ],
        [
          N_("Başka çalışmaların aynı sonucu bulup bulmadığını ararım."),
          N_(
            "İki çalışma çelişirse hangisine daha çok güveneceğini ne belirler?",
          ),
        ],
        [
          N_("Görüşümü değiştirmem için ne gerektiğini yazarım."),
          N_("Aynı kanıt ölçüsünü sevdiğin bir sonuca da uygular mısın?"),
        ],
      ],
    },
    {
      question: N_(
        "Bir akşam yemeğinde tanımadığın bir konu açılıyor. İki kişi birbirine zıt açıklamaları aynı güvenle savunuyor. Nasıl katılırsın?",
      ),
      choices: [
        [
          N_("İkisinden de günlük bir örnek isterim."),
          N_(
            "Örnekler aynı olayı farklı açıklıyorsa hangi ayrıntıyı sorarsın?",
          ),
        ],
        [
          N_("Anladığım farkı kendi cümlelerimle özetlerim."),
          N_(
            "Bir taraf yanlış anlaşıldığını söylerse hangi soruyla yeniden başlarsın?",
          ),
        ],
        [
          N_("Dinler, eve dönünce konuyu araştırırım."),
          N_(
            "Ertesi gün bulduğun bilgi sohbeti değiştirirse nasıl geri dönersin?",
          ),
        ],
      ],
    },
    {
      question: N_(
        "Birlikte kitap okuyorsunuz. Sen üsluba takıldın, arkadaşın ana fikri tartışmak istiyor. Yarım saatiniz var. Nasıl ilerlersin?",
      ),
      choices: [
        [
          N_("Aynı paragrafı iki açıdan okuruz."),
          N_("İki yorumdan hangisini metnin hangi sözü güçlendiriyor?"),
        ],
        [
          N_("Süreyi iki başlığa böleriz."),
          N_("İlk konu çok ilginçleşirse diğerine ne zaman geçersin?"),
        ],
        [
          N_("Önce arkadaşımın neden o fikre takıldığını sorarım."),
          N_("Kendi merakını da konuşmaya hangi noktada eklersin?"),
        ],
      ],
    },
  ],
  project: [
    {
      question: N_(
        "Teslime iki gün kaldı. Denemede kullanıcıların yarısı ana adımı bulamadı. Ortağın yeni bir özellik üzerinde çalışıyor. Ne önerirsin?",
      ),
      choices: [
        [
          N_("Yeni işi durdurur, ana adımı birlikte düzeltiriz."),
          N_("Sorunun çözüldüğüne karar vermek için en küçük denemen ne olur?"),
        ],
        [
          N_("Birimiz düzeltir, diğerimiz özelliği bitirir."),
          N_("İki değişiklik çakışırsa son kararı kim verir?"),
        ],
        [
          N_("Teslim kapsamını müşteriyle yeniden konuşurum."),
          N_("Müşteri kapsamı daraltmazsa hangi riski yazılı hale getirirsin?"),
        ],
      ],
    },
    {
      question: N_(
        "Haftada sekiz saat ayırma sözü veren ortağın son iki haftada ikişer saat çalışabildi. İşler sana kalıyor. İlk konuşmayı nasıl açarsın?",
      ),
      choices: [
        [
          N_("Önümüzdeki ay gerçekten ayırabileceği zamanı sorarım."),
          N_("Yanıt yine sekiz saatse ne zaman tekrar kontrol edersin?"),
        ],
        [
          N_("Geciken işleri ve bende kalan yükü gösteririm."),
          N_("Ek yükünün görünür olması dışında hangi telafiyi istersin?"),
        ],
        [
          N_("Görevleri daha küçük teslimlere ayırmayı öneririm."),
          N_("Küçük bir teslim aksarsa hangi sorumluluk el değiştirir?"),
        ],
      ],
    },
    {
      question: N_(
        "İkiniz de aynı ürün kararında ısrarcısınız. Bütçe yalnız bir seçeneğe yetiyor. Kararı nasıl verirsiniz?",
      ),
      choices: [
        [
          N_("İki fikri de düşük maliyetli bir taslakla deneriz."),
          N_("Sonuçlar eşitse hangi ölçütü önceden belirlemek istersin?"),
        ],
        [
          N_("Sonuçtan sorumlu kişi seçer."),
          N_("Karara katılmayan kişi süreçte nasıl söz sahibi olur?"),
        ],
        [
          N_("Bağımsız bir uzmandan görüş alırız."),
          N_("Uzmanın önerisi ikinizi de ikna etmezse nasıl ilerlersiniz?"),
        ],
      ],
    },
  ],
};
