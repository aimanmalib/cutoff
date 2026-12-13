// Left column: what the user declares about the plot set, and the plot file itself (pasted or uploaded, ≤ the configured
// file limit). One primary action: «Check plots».
import Button from '@atlaskit/button/new';
import { useId, useState, type ChangeEvent } from 'react';
import { COMMODITIES, EXAMPLE, FILE_MAX_BYTES, fill, type SetMeta } from './model.js';
import { formatBytes, type Strings } from './i18n.js';

interface Props {
  s: Strings;
  lang: string;
  meta: SetMeta;
  onMeta: (m: SetMeta) => void;
  text: string;
  onText: (t: string) => void;
  busy: boolean;
  onCheck: () => void;
}

export function SetForm({ s, lang, meta, onMeta, text, onText, busy, onCheck }: Props) {
  const id = useId();
  const [fileNote, setFileNote] = useState<{ text: string; error: boolean } | null>(null);
  const [empty, setEmpty] = useState(false);
  const field = (key: keyof SetMeta) => ({
    id: `${id}-${key}`,
    value: meta[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onMeta({ ...meta, [key]: e.target.value }),
  });

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const params = { name: file.name, size: formatBytes(file.size, lang), limit: formatBytes(FILE_MAX_BYTES, lang) };
    if (file.size > FILE_MAX_BYTES) {
      setFileNote({ text: fill(s.page.file.tooLarge, params), error: true });
      return;
    }
    try {
      onText(await file.text());
      setFileNote({ text: fill(s.page.file.loaded, params), error: false });
      setEmpty(false);
    } catch (err) {
      setFileNote({ text: fill(s.page.errors.read, { detail: String(err) }), error: true });
    }
  };

  const submit = () => {
    if (text.trim() === '') {
      setEmpty(true);
      return;
    }
    setEmpty(false);
    onCheck();
  };

  return (
    <form
      className="cutoff-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <fieldset>
        <legend>{s.page.set.legend}</legend>
        <label htmlFor={`${id}-supplier`}>{s.page.set.supplier}</label>
        <input type="text" autoComplete="organization" {...field('supplier')} />
        <div className="cutoff-pair">
          <div>
            <label htmlFor={`${id}-commodity`}>{s.page.set.commodity}</label>
            <select {...field('commodity')}>
              <option value="">{s.page.set.commodityNone}</option>
              {COMMODITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-country`}>{s.page.set.country}</label>
            <input
              type="text"
              inputMode="text"
              maxLength={2}
              autoCapitalize="characters"
              aria-describedby={`${id}-country-hint`}
              className="cutoff-mono"
              {...field('country')}
            />
          </div>
        </div>
        <p className="cutoff-hint" id={`${id}-country-hint`}>
          {s.page.set.countryHint}
        </p>
        <div className="cutoff-pair">
          <div>
            <label htmlFor={`${id}-periodStart`}>{s.page.set.periodStart}</label>
            <input type="date" {...field('periodStart')} />
          </div>
          <div>
            <label htmlFor={`${id}-periodEnd`}>{s.page.set.periodEnd}</label>
            <input type="date" {...field('periodEnd')} />
          </div>
        </div>
      </fieldset>
      <fieldset>
        <legend>{s.page.file.legend}</legend>
        <label htmlFor={`${id}-text`}>{s.page.file.paste}</label>
        <textarea
          id={`${id}-text`}
          className="cutoff-mono"
          rows={10}
          spellCheck={false}
          placeholder={s.page.file.pastePlaceholder}
          value={text}
          aria-invalid={empty}
          aria-describedby={empty ? `${id}-empty` : undefined}
          onChange={(e) => {
            onText(e.target.value);
            setFileNote(null);
          }}
        />
        {empty && (
          <p className="cutoff-error" id={`${id}-empty`}>
            {s.page.file.empty}
          </p>
        )}
        <div className="cutoff-file-row">
          <label className="cutoff-upload">
            <input type="file" accept=".geojson,.json,application/geo+json,application/json" onChange={(e) => void onFile(e)} />
            <span>{s.page.file.upload}</span>
          </label>
          <button
            type="button"
            className="cutoff-link"
            onClick={() => {
              onText(EXAMPLE);
              setFileNote(null);
              setEmpty(false);
            }}
          >
            {s.page.file.example}
          </button>
        </div>
        {fileNote && <p className={fileNote.error ? 'cutoff-error' : 'cutoff-hint'}>{fileNote.text}</p>}
      </fieldset>
      <Button appearance="primary" type="submit" isLoading={busy}>
        {busy ? s.page.running : s.page.run}
      </Button>
    </form>
  );
}
