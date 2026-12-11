import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import { SECTION_META } from '../../lib/sections.js';
import { moveItem } from '../../lib/useDragSort.js';
import { Button, Field, Input, Textarea, Toggle } from '../ui.jsx';
import ImageInput, { ImageListInput } from '../ImageInput.jsx';

// One input, chosen by the field config in lib/sections.js
function ConfigInput({ config, value, onChange }) {
  switch (config.type) {
    case 'textarea':
      return <Textarea rows={config.rows || 3} value={value ?? ''} placeholder={config.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'image':
      return <ImageInput value={value} onChange={onChange} aspect={config.aspect || 'aspect-[2/1]'} />;
    case 'images':
      return <ImageListInput value={value || []} onChange={onChange} />;
    case 'toggle':
      return <Toggle checked={value !== false} onChange={onChange} label={config.label} />;
    default:
      return <Input value={value ?? ''} placeholder={config.placeholder} onChange={(e) => onChange(e.target.value)} />;
  }
}

function ConfigFields({ fields, data, onChange }) {
  return fields.map((config) => (
    <Field key={config.key} label={config.type === 'toggle' ? null : config.label} hint={config.hint}>
      <ConfigInput config={config} value={data[config.key]} onChange={(v) => onChange({ ...data, [config.key]: v })} />
    </Field>
  ));
}

function ListEditor({ list, items, onChange }) {
  const update = (index, item) => onChange(items.map((it, i) => (i === index ? item : it)));
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">
              {list.itemLabel} {i + 1}
            </span>
            <div className="flex">
              <Button size="icon" variant="ghost" onClick={() => onChange(moveItem(items, i, i - 1))} disabled={i === 0} aria-label="Move up">
                <ChevronUp className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => onChange(moveItem(items, i, i + 1))} disabled={i === items.length - 1} aria-label="Move down">
                <ChevronDown className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove">
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          </div>
          <ConfigFields fields={list.fields} data={item} onChange={(next) => update(i, next)} />
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={() => onChange([...items, {}])}>
        <Plus className="h-4 w-4" /> Add {list.itemLabel.toLowerCase()}
      </Button>
    </div>
  );
}

// Editor for a single page section. Generic: it reads the inputs to show
// from SECTION_META instead of having one hand-written editor per type.
export default function SectionEditor({ section, onChange }) {
  const meta = SECTION_META[section.type];
  const data = section.data || {};
  const setData = (next) => onChange({ ...section, data: next });

  return (
    <div className="space-y-4">
      <Field label="Section title">
        <Input value={section.title} onChange={(e) => onChange({ ...section, title: e.target.value })} maxLength={120} />
      </Field>
      {meta.fields && <ConfigFields fields={meta.fields} data={data} onChange={setData} />}
      {meta.list && <ListEditor list={meta.list} items={data[meta.list.key] || []} onChange={(items) => setData({ ...data, [meta.list.key]: items })} />}
    </div>
  );
}
