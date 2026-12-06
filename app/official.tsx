import {consentEdition} from './legal/edition';
const documents = [
  ['privacy', 'Политика обработки персональных данных'],
  ['terms', 'Пользовательское соглашение'],
  ['personal-data-consent', 'Согласие на обработку персональных данных']
] as const;
export function DocumentLinks() {
  return <div className="docLinks">{documents.map(([slug,label])=><a key={slug} href={'/legal/'+slug} target="_blank" rel="noopener">{label}</a>)}</div>;
}
export function PatientConsent() {
  return <div className="patientConsent"><label><input required type="checkbox" name="consent" value={consentEdition}/><span>Даю <a href="/legal/personal-data-consent" target="_blank" rel="noopener">согласие на обработку персональных данных</a>.</span></label><div><a href="/legal/privacy" target="_blank" rel="noopener">Политика обработки данных</a> · <a href="/legal/terms" target="_blank" rel="noopener">Условия использования</a></div></div>;
}
