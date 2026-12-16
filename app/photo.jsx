import { useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { api } from "./api";
import { t, N_ } from "./i18n";

// Re-encoding through a canvas keeps the upload small and drops EXIF data such as GPS location.
export async function shrink(file) {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  for (const q of [0.82, 0.7, 0.58, 0.45]) {
    const url = canvas.toDataURL("image/jpeg", q);
    if (url.length < 380000) return url;
  }
  throw Error(t("Fotoğraf çok büyük. Başka bir fotoğraf dene."));
}

export function PhotoPicker({ photo, setPhoto, tell }) {
  const input = useRef();
  const [busy, setBusy] = useState(false);
  async function pick(file) {
    if (!file) return;
    setBusy(true);
    try {
      const data = await shrink(file);
      await api("photo", { data });
      setPhoto(data);
      tell(t("Reveal fotoğrafın kaydedildi."));
    } catch (e) {
      tell(e.message || t("Fotoğraf okunamadı."));
    } finally {
      setBusy(false);
      input.current.value = "";
    }
  }
  return (
    <div className="picker">
      <button
        type="button"
        className={"frame" + (photo ? " filled" : "")}
        onClick={() => input.current.click()}
        disabled={busy}
        aria-label={t("Fotoğraf seç")}
      >
        {photo ? (
          <img src={photo} alt={t("Reveal fotoğrafın")} />
        ) : (
          <Camera size={34} />
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => pick(e.target.files[0])}
      />
      <div className="stack">
        <button
          type="button"
          className={photo ? "outline" : "primary"}
          disabled={busy}
          onClick={() => input.current.click()}
        >
          {busy ? t("Yükleniyor…") : photo ? t("Değiştir") : t("Fotoğraf seç")}
        </button>
        {photo && (
          <button
            type="button"
            className="quiet danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api("photo", { data: null });
                setPhoto(null);
              } catch (e) {
                tell(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Trash2 size={16} /> {t("Kaldır")}
          </button>
        )}
      </div>
    </div>
  );
}

const reasons = [
  N_("Yapay zekâ ile üretilmiş gibi"),
  N_("Başkasına ait / internetten alınmış"),
  N_("Uygunsuz içerik"),
];

export function PhotoSheet({ chat, photo, close, tell }) {
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState(reasons[0]);
  const [busy, setBusy] = useState(false);
  return (
    <div className="sheet" onClick={close}>
      <div className="sheetbody stack" onClick={(e) => e.stopPropagation()}>
        <img className="revealed" src={photo} alt={chat.name} />
        <strong>{chat.name}</strong>
        {!report ? (
          <button className="outline" onClick={() => setReport(true)}>
            {t("Sahte mi duruyor? Şikâyet et")}
          </button>
        ) : (
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const note = e.target.note.value.trim();
              try {
                await api("report", {
                  id: chat.id,
                  kind: "photo",
                  reason: "Fotoğraf: " + reason + (note ? " · " + note : ""),
                });
                tell(t("Şikâyetin alındı. Fotoğrafı inceleyeceğiz."));
                close();
              } catch (x) {
                tell(x.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="chips wide">
              {reasons.map((r) => (
                <button
                  type="button"
                  key={r}
                  className={"chip" + (reason === r ? " on" : "")}
                  onClick={() => setReason(r)}
                >
                  {t(r)}
                </button>
              ))}
            </div>
            <textarea
              name="note"
              rows={2}
              maxLength={200}
              placeholder={t("İstersen kısa bir not ekle")}
            />
            <button className="primary" disabled={busy}>
              {t("Şikâyeti gönder")}
            </button>
          </form>
        )}
        <button className="quiet" onClick={close}>
          {t("Kapat")}
        </button>
      </div>
    </div>
  );
}
