// Düşünce kartları: kişinin kendi sesiyle kısa yanıtlar. Ölçüm değildir, hiçbir modelin girdisi değildir.
// Yalnız karşılıklı eşleşmede ve iki tarafın onayladığı karşılaştırma davetinde görünür.
// Soru kimlikleri kalıcıdır: metin değişirse kimlik değişmez, soru kaldırılırsa kimlik yeniden kullanılmaz.
export const limit = 3;
export const length = 280;
export const prompts = [
  ["d1", "Son zamanlarda fikrimi değiştiren bir şey", ["mind", "friend"]],
  ["d2", "Saatlerce konuşabileceğim bir konu", ["mind", "friend", "romantic"]],
  ["d3", "Çoğu insanın hafife aldığı ama bence önemli olan", ["mind"]],
  ["d4", "En son ne zaman yanıldığımı fark ettim", ["mind"]],
  ["d5", "Aklımdan çıkmayan bir kitap, film ya da fikir", ["mind", "friend"]],
  ["d6", "Şu an üzerinde çalıştığım ya da yapmak istediğim şey", ["project"]],
  ["d7", "Bir projede bana güvenebileceğin şey", ["project"]],
  ["d8", "Mükemmel bir boş gün", ["friend", "romantic"]],
  ["d9", "Beni gerçekten güldüren şey", ["friend", "romantic"]],
  [
    "d10",
    "İlk bakışta benimle ilgili anlaşılmayan şey",
    ["romantic", "friend"],
  ],
  ["d11", "Bir ilişkide benim için vazgeçilmez olan", ["romantic"]],
  [
    "d12",
    "Öğrenmek isteyip henüz başlamadığım şey",
    ["mind", "project", "friend"],
  ],
];
export const promptIds = prompts.map(([id]) => id);
export const promptText = Object.fromEntries(prompts.map(([id, t]) => [id, t]));
