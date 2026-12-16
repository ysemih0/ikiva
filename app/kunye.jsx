import { useEffect, useState } from "react";
// Veri sorumlusu ve tanıtıcı bilgiler sunucu ayarlarından gelir (CONTROLLER, CONTROLLER_ADDRESS, CONTACT).
export function usePolicy() {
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
  return info;
}
const missing = (x) => <em>{x} henüz girilmedi</em>;
export function Kunye({ info }) {
  return (
    <ul className="plain">
      <li>
        Veri sorumlusu ve içerik sağlayıcı:{" "}
        {info?.controller || missing("Ad soyad")}
      </li>
      <li>Adres: {info?.address || missing("Adres")}</li>
      <li>İletişim: {info?.contact || missing("İletişim adresi")}</li>
    </ul>
  );
}
