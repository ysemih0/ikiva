// Sunucu tarafı: tüm dilleri baştan yükler. Karşılaştırma raporlarının açıklama metinleri isteğin
// `lang` alanına göre üretilir; hata metinleri istemcide çevrilir (app/api.jsx).
import {
  register,
  translator,
  normalize,
  supported,
  source,
} from "./index.mjs";
import * as en from "./en/index.mjs";

register("en", en);
export const translatorFor = (lang) =>
  translator(supported.includes(lang) ? lang : source);
export { normalize };
