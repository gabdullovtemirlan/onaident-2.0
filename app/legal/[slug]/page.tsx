import { notFound } from 'next/navigation';
import privacy from '../documents/privacy.json';
import terms from '../documents/terms.json';
import consent from '../documents/personal-data-consent.json';

type Section = { id: string; heading: string; paragraphs?: string[]; table?: { headers: string[]; rows: string[][] } };
type DocumentText = { title: string; subtitle: string; edition: string; intro: string[]; sections: Section[] };
type Language = 'ru' | 'kk' | 'en';
const documents: Record<string, Record<Language, DocumentText>> = { privacy, terms, 'personal-data-consent': consent };
const labels = {
  ru: ['В приложение', 'Оригинал на onaident.kz', 'Язык документа'],
  kk: ['Қолданбаға оралу', 'onaident.kz сайтындағы түпнұсқа', 'Құжат тілі'],
  en: ['Back to the app', 'Original on onaident.kz', 'Document language']
};
type Props = { params: Promise<{slug: string}>, searchParams: Promise<{lang?: string}> };
async function resolveDocument({params, searchParams}:Props) {
  const {slug} = await params;
  if (!Object.hasOwn(documents, slug)) notFound();
  const requested = (await searchParams).lang;
  const lang: Language = requested === 'kk' || requested === 'en' ? requested : 'ru';
  return {slug,lang,doc:documents[slug][lang]};
}
export async function generateMetadata(props:Props) {
  const {doc} = await resolveDocument(props);
  return {title:doc.title+' · ONAIDENT'};
}
export default async function LegalPage(props:Props) {
  const {slug,lang,doc} = await resolveDocument(props);
  return <main className="legalPage" lang={lang}>
    <div className="legalTop"><a href="/" aria-label={labels[lang][0]}><img className="officialLogo" src="/brand/wordmark.png" alt="ONAIDENT"/></a><a href="/">{labels[lang][0]}</a></div>
    <article><nav aria-label={labels[lang][2]}>{(['ru','kk','en'] as const).map(l=><a lang={l} key={l} aria-current={lang===l?'page':undefined} href={'?lang='+l}>{{ru:'Русский',kk:'Қазақша',en:'English'}[l]}</a>)}</nav>
    <h1>{doc.title}</h1><p>{doc.subtitle}</p><p>{doc.edition}</p>
    {doc.intro.map((p,i)=><p key={i}>{p}</p>)}
    {doc.sections.map(s=><section key={s.id} id={s.id}><h2>{s.heading}</h2>{s.paragraphs?.map((p,i)=><p key={i}>{p}</p>)}
    {s.table&&<div className="legalTable"><table><thead><tr>{s.table.headers.map((v,i)=><th key={i} scope="col">{v}</th>)}</tr></thead><tbody>{s.table.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>}</section>)}
    <a className="sourceLink" href={'https://onaident.kz/'+slug} target="_blank" rel="noopener noreferrer">{labels[lang][1]}</a></article></main>;
}
