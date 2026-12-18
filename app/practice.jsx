import { useLayoutEffect, useRef, useState } from "react";
import { t } from "./i18n";
import { modes } from "../core/modes.mjs";
import { situations } from "./situations";

export function Practice({ mode }) {
  const [active, setActive] = useState(null);
  const [step, setStep] = useState(0);
  const [entries, setEntries] = useState({});
  const heading = useRef(null);
  const items = situations[active];
  const current = items?.[step];
  const answers = entries[active] || {};
  const choice = answers[step]?.choice;
  const option = current?.choices[choice];
  const complete = items?.every((_, i) => answers[i] != null);
  useLayoutEffect(() => {
    if (!active) return;
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: "nearest" });
  }, [active, step]);
  function update(entry) {
    setEntries({ ...entries, [active]: { ...answers, [step]: entry } });
  }
  function open(id) {
    const seen = Object.keys(entries[id] || {}).length;
    setActive(id);
    setStep(seen);
  }
  return (
    <section className="stack practice">
      <h3>{t("Sen olsan ne yapardın?")}</h3>
      <p className="small muted">
        {t(
          "Üç durum, seçimlerine göre değişen sorular ve kendi notların. Puan verilmez. Seçim ve notların bu ekranda kalır, kaydedilmez veya paylaşılmaz.",
        )}
      </p>
      {!active ? (
        mode ? (
          <button className="outline" onClick={() => open(mode)}>
            {t("Senaryoları aç")}
          </button>
        ) : (
          <div className="modepick">
            {Object.keys(situations).map((id) => (
              <button key={id} className="outline" onClick={() => open(id)}>
                {t(modes[id].label)} · {Object.keys(entries[id] || {}).length}/
                {situations[id].length}
              </button>
            ))}
          </div>
        )
      ) : (
        <>
          <div className="between">
            <span className="kicker">{t(modes[active].label)}</span>
            {current && (
              <span>
                {step + 1}/{items.length}
              </span>
            )}
          </div>
          <strong ref={heading} tabIndex={-1}>
            {current ? t(current.question) : t("Seçimlerim ve notlarım")}
          </strong>
          {current ? (
            <>
              <div className="stack tight">
                {current.choices.map(([answer], j) => (
                  <button
                    key={answer}
                    className="outline choice"
                    aria-pressed={choice === j}
                    onClick={() => update({ ...answers[step], choice: j })}
                  >
                    {t(answer)}
                  </button>
                ))}
              </div>
              {option && (
                <div className="stack tight" aria-live="polite">
                  <label className="stack tight">
                    {t(option[1])}
                    <span className="small muted">
                      {t("Notum · isteğe bağlı")}
                    </span>
                    <textarea
                      autoComplete="off"
                      spellCheck={false}
                      maxLength={500}
                      rows={3}
                      value={answers[step].notes?.[choice] || ""}
                      onChange={(e) =>
                        update({
                          choice,
                          notes: {
                            ...answers[step].notes,
                            [choice]: e.target.value,
                          },
                        })
                      }
                    />
                  </label>
                </div>
              )}
              <button
                className="primary"
                disabled={!option}
                onClick={() => setStep(complete ? items.length : step + 1)}
              >
                {complete ? t("Özetimi gör") : t("Sonraki durum")}
              </button>
              {step > 0 && (
                <button className="outline" onClick={() => setStep(step - 1)}>
                  {t("Önceki soru")}
                </button>
              )}
            </>
          ) : (
            items.map(({ question, choices }, i) => {
              const { choice, notes } = answers[i];
              const note = notes?.[choice];
              return (
                <div className="stack tight" key={question}>
                  <p className="muted small">{t(question)}</p>
                  <strong>{t(choices[choice][0])}</strong>
                  <p>{t(choices[choice][1])}</p>
                  {note && <p className="note">{note}</p>}
                  <button className="outline" onClick={() => setStep(i)}>
                    {t("Yanıtı değiştir")}
                  </button>
                </div>
              );
            })
          )}
          {!mode && (
            <button className="quiet" onClick={() => setActive(null)}>
              {t("Diğer konular")}
            </button>
          )}
          <button
            className="quiet"
            onClick={() => {
              if (
                Object.keys(answers).length &&
                !confirm(t("Seçimler ve notlar silinsin mi?"))
              )
                return;
              setEntries({ ...entries, [active]: {} });
              setActive(null);
              setStep(0);
            }}
          >
            {t("Notları ve seçimleri temizle")}
          </button>
        </>
      )}
    </section>
  );
}
