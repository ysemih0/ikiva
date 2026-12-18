// Uygulama arayüzü metinleri, ekran gruplarına bölünmüş. Yeni dil aynı dosya düzenini izler.
import home from "./app/home.mjs";
import site from "./app/site.mjs";
import atlas from "./app/atlas.mjs";
import social from "./app/social.mjs";
import email from "./app/email.mjs";
import comparison from "./app/comparison.mjs";
export default {
  ...comparison,
  ...home,
  ...site,
  ...atlas,
  ...social,
  ...email,
};
