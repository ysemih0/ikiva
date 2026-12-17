import { useSyncExternalStore, useRef } from "react";
import { Download, X } from "lucide-react";
import { installController, platform } from "./install.mjs";
import "./install.css";
import { t } from "./i18n";

const ctl = typeof window !== "undefined" ? installController(window) : null;
export default function InstallApp() {
  const ref = useRef(null);
  const status = useSyncExternalStore(
    ctl?.subscribe,
    ctl?.status,
    () => "manual",
  );
  if (status === "installed") return null;
  const labels = {
    install: t("İkiva’yı yükle"),
    close: t("Kapat"),
    title: t("İkiva ana ekranında"),
    note: t("Ücretsiz · İnternet bağlantısı gerekir."),
    ios: [
      t("İkiva’yı Safari’de aç ve Paylaş’a dokun."),
      t(
        "Ana Ekrana Ekle’yi seç. Varsa Web Uygulaması Olarak Aç’ı etkinleştir.",
      ),
      t("Ekle’ye dokun."),
    ],
    android: [
      t("Chrome’da sağ üstteki ⋮ menüsünü aç."),
      t("Ana ekrana ekle veya Uygulamayı yükle’yi seç."),
      t(
        "Yükle’ye ya da Ekle’ye dokun. Yalnızca kısayol seçeneği varsa site tarayıcıda açılır.",
      ),
    ],
    embedded: [
      t(
        "Uygulama içi tarayıcının menüsünden Safari’de veya Chrome’da açmayı seç.",
      ),
      t("Sayfada İkiva’yı yükle’ye tekrar dokun."),
    ],
    desktop: [
      t("Telefonunda ikiva.com.tr adresini Chrome veya Safari ile aç."),
      t("Ana sayfadaki İkiva’yı yükle’ye dokun."),
    ],
  };
  const target =
    typeof navigator === "undefined" ? "desktop" : platform(navigator);
  return (
    <div className="ik-install">
      <button
        type="button"
        disabled={status === "busy"}
        onClick={async () => {
          if ((await ctl.launch()) === "manual") ref.current?.showModal();
        }}
      >
        <Download size={18} aria-hidden="true" />
        {labels.install}
      </button>
      <dialog
        aria-labelledby="ik-install-title"
        ref={ref}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <div>
          <button
            type="button"
            aria-label={labels.close}
            onClick={() => ref.current.close()}
          >
            <X size={21} />
          </button>
          <img src="/icon-192.png" alt="" width="58" height="58" />
          <h3 id="ik-install-title">{labels.title}</h3>
          <ol>
            {labels[target].map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <small>{labels.note}</small>
        </div>
      </dialog>
    </div>
  );
}
