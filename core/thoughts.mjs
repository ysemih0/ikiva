// Düşünce kartları: kişinin kendi sesiyle kısa yanıtlar. Ölçüm değildir, hiçbir modelin girdisi değildir.
// Yalnız karşılıklı eşleşmede ve iki tarafın onayladığı karşılaştırma davetinde görünür.
// Soru kimlikleri kalıcıdır: metin değişirse kimlik değişmez, soru kaldırılırsa kimlik yeniden kullanılmaz.
import { N_ } from "./i18n/index.mjs";
export const limit = 3;
export const length = 280;
export const prompts = [
  ["d1", N_("Son zamanlarda fikrimi değiştiren bir şey"), ["mind", "friend"]],
  ["d2", N_("Saatlerce konuşabileceğim bir konu"), ["mind", "friend", "romantic"]],
  ["d3", N_("Çoğu insanın hafife aldığı ama bence önemli olan"), ["mind"]],
  ["d4", N_("En son ne zaman yanıldığımı fark ettim"), ["mind"]],
  ["d5", N_("Aklımdan çıkmayan bir kitap, film ya da fikir"), ["mind", "friend"]],
  ["d6", N_("Şu an üzerinde çalıştığım ya da yapmak istediğim şey"), ["project"]],
  ["d7", N_("Bir projede bana güvenebileceğin şey"), ["project"]],
  ["d8", N_("Mükemmel bir boş gün"), ["friend", "romantic"]],
  ["d9", N_("Beni gerçekten güldüren şey"), ["friend", "romantic"]],
  [
    "d10",
    N_("İlk bakışta benimle ilgili anlaşılmayan şey"),
    ["romantic", "friend"],
  ],
  ["d11", N_("Bir ilişkide benim için vazgeçilmez olan"), ["romantic"]],
  [
    "d12",
    N_("Öğrenmek isteyip henüz başlamadığım şey"),
    ["mind", "project", "friend"],
  ],
];
export const promptIds = prompts.map(([id]) => id);
export const promptText = Object.fromEntries(prompts.map(([id, t]) => [id, t]));
