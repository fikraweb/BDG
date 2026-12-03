"use client";
import { useEffect, useState } from "react";

type Surah = { id: number; name: string; total_verses: number };
type Chapter = Surah & { verses: { id: number; text: string }[] };

export default function QuranReader() {
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [selected, setSelected] = useState(1);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/quran", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      setSurahs(await response.json() as Surah[]);
    }).catch(() => { if (!controller.signal.aborted) setError("تعذّر تحميل فهرس السور."); });
    return () => controller.abort();
  }, [retry]);
  useEffect(() => {
    const controller = new AbortController();
    setChapter(null);
    setError("");
    void fetch(`/api/quran?chapter=${selected}`, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      setChapter(await response.json() as Chapter);
    }).catch(() => { if (!controller.signal.aborted) setError("تعذّر تحميل السورة."); });
    return () => controller.abort();
  }, [selected, retry]);

  return <section className="form-section quran-reader" aria-labelledby="quran-heading">
    <h2 id="quran-heading">القرآن الكريم</h2>
    <label className="field">اختر سورة
      <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
        {surahs.length ? surahs.map(surah => <option key={surah.id} value={surah.id}>{surah.id} · {surah.name}</option>) : <option value={1}>الفاتحة</option>}
      </select>
    </label>
    {error && <p role="alert">{error} <button type="button" className="secondary-button" onClick={() => setRetry(value => value + 1)}>إعادة المحاولة</button></p>}
    {chapter ? <article aria-live="polite">
      <h3>{chapter.name}</h3>
      <p className="quran-verses">{chapter.verses.map(verse => <span key={verse.id}>{verse.text} <span className="quran-verse-number">﴿{verse.id.toLocaleString("ar-EG")}﴾</span>{" "}</span>)}</p>
    </article> : !error && <p role="status">جارٍ تحميل السورة…</p>}
    <p className="quran-source">مصدر النص العثماني <a href="https://quranenc.com/ar/home" target="_blank" rel="noreferrer">موسوعة القرآن الكريم</a> · <a href="https://github.com/risan/quran-json" target="_blank" rel="noreferrer">Quran JSON</a></p>
  </section>;
}
