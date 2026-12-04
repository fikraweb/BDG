"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Search } from "lucide-react";

type Surah = { id: number; name: string; total_verses: number };
type Chapter = Surah & { verses: { id: number; text: string }[] };
const arabicNumber = new Intl.NumberFormat("ar-EG");

function normalizeSearch(value: string) {
  return value.normalize("NFKC").replace(/[\p{M}ـ]/gu, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي")
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) % 16)).trim();
}

export default function QuranReader() {
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [selected, setSelected] = useState(1);
  const [query, setQuery] = useState("");
  const [indexError, setIndexError] = useState(false);
  const [chapterError, setChapterError] = useState(false);
  const [indexRetry, setIndexRetry] = useState(0);
  const [chapterRetry, setChapterRetry] = useState(0);
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setIndexError(false);
    void fetch("/api/quran", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json() as Surah[];
      if (!controller.signal.aborted) setSurahs(data);
    }).catch(() => { if (!controller.signal.aborted) setIndexError(true); });
    return () => controller.abort();
  }, [indexRetry]);

  useEffect(() => {
    const controller = new AbortController();
    setChapterError(false);
    void fetch(`/api/quran?chapter=${selected}`, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json() as Chapter;
      if (!controller.signal.aborted) setChapter(data);
    }).catch(() => { if (!controller.signal.aborted) setChapterError(true); });
    return () => controller.abort();
  }, [selected, chapterRetry]);

  function openSurah(id: number) {
    setChapterError(false);
    if (id === selected && chapterError) setChapterRetry(value => value + 1);
    setSelected(id);
    page.current?.scrollIntoView({ block: "start" });
  }

  const search = normalizeSearch(query).replace(/^سورة\s+/, "");
  const matches = surahs.filter(surah => String(surah.id) === search || normalizeSearch(surah.name).includes(search));
  const current = chapter?.id === selected ? chapter : null;

  return <section className="quran-reader mushaf-reader" aria-labelledby="quran-heading">
    <h2 id="quran-heading"><BookOpen size={22} aria-hidden="true"/>القرآن الكريم</h2>
    <div className="mushaf-layout">
      <nav className="mushaf-index" aria-label="فهرس السور">
        <h3>فهرس السور</h3>
        <label className="mushaf-search">
          <Search size={17} aria-hidden="true"/>
          <span className="sr-only">ابحث باسم السورة أو رقمها</span>
          <input type="search" placeholder="ابحث باسم السورة أو رقمها" value={query} onChange={event => setQuery(event.target.value)}/>
        </label>
        {indexError ? <p role="alert">تعذّر تحميل الفهرس. <button type="button" className="secondary-button" onClick={() => setIndexRetry(value => value + 1)}>إعادة المحاولة</button></p> :
         !surahs.length ? <p role="status">جارٍ تحميل الفهرس…</p> :
         !matches.length ? <p role="status">لا توجد سور مطابقة.</p> :
         <ul className="mushaf-surah-list">{matches.map(surah => <li key={surah.id}>
           <button type="button" aria-current={selected === surah.id ? "true" : undefined} onClick={() => openSurah(surah.id)}>
             <span className="mushaf-surah-number">{arabicNumber.format(surah.id)}</span>
             <span>{surah.name}</span>
             <small>{arabicNumber.format(surah.total_verses)} آيات</small>
           </button>
         </li>)}</ul>}
      </nav>
      <article className="mushaf-page" ref={page} aria-label="نص السورة" lang="ar" dir="rtl">
        {chapterError ? <p role="alert">تعذّر تحميل السورة. <button type="button" className="secondary-button" onClick={() => setChapterRetry(value => value + 1)}>إعادة المحاولة</button></p> :
         current ? <>
           <h3 className="mushaf-surah-title">سورة {current.name}</h3>
           <p className="quran-verses">{current.verses.map(verse => <span key={verse.id}>{verse.text} <span className="quran-verse-number">﴿{arabicNumber.format(verse.id)}﴾</span>{" "}</span>)}</p>
         </> : <p role="status">جارٍ تحميل السورة…</p>}
        <div className="mushaf-page-controls">
          <button className="secondary-button" type="button" disabled={selected <= 1} onClick={() => openSurah(selected - 1)}><ChevronRight size={16} aria-hidden="true"/>السورة السابقة</button>
          <button className="secondary-button" type="button" disabled={selected >= 114} onClick={() => openSurah(selected + 1)}>السورة التالية<ChevronLeft size={16} aria-hidden="true"/></button>
        </div>
      </article>
    </div>
    <p className="quran-source">مصدر النص العثماني <a href="https://quranenc.com/ar/home" target="_blank" rel="noreferrer">موسوعة القرآن الكريم</a> · <a href="https://github.com/risan/quran-json" target="_blank" rel="noreferrer">Quran JSON</a></p>
  </section>;
}
