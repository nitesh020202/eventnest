import { useEffect, useState } from 'react';
import { GripVertical, ChevronUp, ChevronDown, Eye, EyeOff, Trash2, Plus, Maximize2, Pencil, X } from 'lucide-react';
import { FONTS, TEMPLATES } from '@shared/page.js';
import { api } from '../../lib/api.js';
import { SECTION_META, THEME_PRESETS, newSection } from '../../lib/sections.js';
import { moveItem, useDragSort } from '../../lib/useDragSort.js';
import { useToast } from '../../components/Toast.jsx';
import { Button, Card, Field, Input, Select, cn } from '../../components/ui.jsx';
import ImageInput from '../../components/ImageInput.jsx';
import SectionEditor from '../../components/builder/SectionEditor.jsx';
import PreviewModal, { DeviceSwitch, deviceWidth } from '../../components/builder/PreviewModal.jsx';
import EventPage from '../../components/event-page/EventPage.jsx';
import RegistrationPanel from '../../components/event-page/RegistrationPanel.jsx';
import { useEvent } from './ManageEvent.jsx';

const TEMPLATE_INFO = {
  classic: { name: 'Classic', text: 'Full-width banner with centred title' },
  split: { name: 'Split', text: 'Text beside a large image' },
  minimal: { name: 'Minimal', text: 'Clean single column' },
};

function TemplateThumb({ template, color }) {
  if (template === 'classic')
    return (
      <div className="flex h-full flex-col">
        <div className="flex flex-1 flex-col items-center justify-center gap-1" style={{ background: color }}>
          <div className="h-1.5 w-12 rounded bg-white/90" />
          <div className="h-1 w-8 rounded bg-white/60" />
        </div>
        <div className="flex gap-1 p-1.5">
          <div className="h-5 flex-1 rounded bg-slate-200" />
          <div className="h-5 w-6 rounded bg-slate-300" />
        </div>
      </div>
    );
  if (template === 'split')
    return (
      <div className="flex h-full items-center gap-2 p-2">
        <div className="flex-1 space-y-1">
          <div className="h-1.5 w-full rounded bg-slate-700" />
          <div className="h-1 w-2/3 rounded bg-slate-300" />
          <div className="mt-2 h-2 w-6 rounded" style={{ background: color }} />
        </div>
        <div className="h-10 flex-1 rounded" style={{ background: color }} />
      </div>
    );
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 p-2">
      <div className="h-0.5 w-4 rounded" style={{ background: color }} />
      <div className="h-1.5 w-14 rounded bg-slate-700" />
      <div className="h-1 w-10 rounded bg-slate-300" />
      <div className="mt-1 h-4 w-16 rounded bg-slate-200" />
    </div>
  );
}

function DesignPanel({ page, update }) {
  const theme = page.theme;
  const setTheme = (patch) => update({ ...page, theme: { ...theme, ...patch } });

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Template</p>
        <div className="grid grid-cols-3 gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => update({ ...page, template: t })}
              className={cn(
                'overflow-hidden rounded-lg border-2 text-left',
                page.template === t ? 'border-indigo-600' : 'border-slate-200 hover:border-slate-300',
              )}
            >
              <div className="h-16 bg-white">
                <TemplateThumb template={t} color={theme.primary} />
              </div>
              <div className="border-t border-slate-100 px-2 py-1.5">
                <p className="text-xs font-semibold text-slate-800">{TEMPLATE_INFO[t].name}</p>
              </div>
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-slate-500">{TEMPLATE_INFO[page.template].text}</p>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-slate-700">Colour presets</p>
        <div className="flex flex-wrap gap-2">
          {THEME_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              title={p.name}
              onClick={() => setTheme({ primary: p.primary, background: p.background, text: p.text })}
              className="flex h-8 w-8 items-center justify-center rounded-full ring-1 ring-slate-200 hover:scale-110"
              style={{ background: p.background }}
            >
              <span className="h-5 w-5 rounded-full" style={{ background: p.primary }} />
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          ['primary', 'Brand'],
          ['background', 'Background'],
          ['text', 'Text'],
        ].map(([key, label]) => (
          <label key={key} className="text-xs font-medium text-slate-600">
            {label}
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-300 p-1">
              <input type="color" value={theme[key]} onChange={(e) => setTheme({ [key]: e.target.value })} className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0" />
              <span className="font-mono text-[11px] text-slate-500 uppercase">{theme[key]}</span>
            </div>
          </label>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Font">
          <Select value={theme.font} onChange={(e) => setTheme({ font: e.target.value })}>
            {FONTS.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </Select>
        </Field>
        <Field label="Corners">
          <Select value={theme.radius} onChange={(e) => setTheme({ radius: e.target.value })}>
            <option value="none">Square</option>
            <option value="md">Rounded</option>
            <option value="lg">Extra round</option>
          </Select>
        </Field>
      </div>
    </div>
  );
}

function HeroPanel({ page, update }) {
  const hero = page.hero;
  const setHero = (patch) => update({ ...page, hero: { ...hero, ...patch } });
  const highlights = page.highlights || [];
  const setHighlights = (list) => update({ ...page, highlights: list });

  return (
    <div className="space-y-4">
      <Field label="Page heading" required error={!hero.heading.trim() ? 'Heading is required' : null}>
        <Input value={hero.heading} maxLength={150} onChange={(e) => setHero({ heading: e.target.value })} />
      </Field>
      <Field label="Subheading">
        <Input value={hero.subheading} maxLength={300} onChange={(e) => setHero({ subheading: e.target.value })} />
      </Field>
      <Field label="Button text">
        <Input value={hero.ctaText} maxLength={40} onChange={(e) => setHero({ ctaText: e.target.value })} />
      </Field>
      <Field label="Banner image" hint="Overrides the banner from event details">
        <ImageInput value={hero.bannerUrl} onChange={(url) => setHero({ bannerUrl: url })} label="Upload banner" />
      </Field>

      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Highlights</p>
        <p className="mb-2 text-xs text-slate-500">Short points shown under the header, e.g. "Free lunch"</p>
        <div className="space-y-2">
          {highlights.map((h, i) => (
            <div key={i} className="flex gap-2">
              <Input value={h} maxLength={120} onChange={(e) => setHighlights(highlights.map((x, j) => (j === i ? e.target.value : x)))} />
              <Button size="icon" variant="ghost" className="h-10 w-10" onClick={() => setHighlights(highlights.filter((_, j) => j !== i))} aria-label="Remove highlight">
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          {highlights.length < 8 && (
            <Button size="sm" variant="secondary" onClick={() => setHighlights([...highlights, ''])}>
              <Plus className="h-4 w-4" /> Add highlight
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionsPanel({ page, update }) {
  const [editingId, setEditingId] = useState(null);
  const [adding, setAdding] = useState(false);
  const sections = page.sections;
  const setSections = (list) => update({ ...page, sections: list });
  const { dragProps, dragIndex, overIndex } = useDragSort(sections, setSections);

  const editing = sections.find((s) => s.id === editingId);
  if (editing) {
    return (
      <div>
        <button onClick={() => setEditingId(null)} className="mb-4 text-sm font-medium text-indigo-600 hover:text-indigo-700">
          ← All sections
        </button>
        <SectionEditor section={editing} onChange={(next) => setSections(sections.map((s) => (s.id === next.id ? next : s)))} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">Drag to reorder, or use the arrows. Click a section to edit its content.</p>
      <ul className="space-y-2">
        {sections.map((s, i) => {
          const meta = SECTION_META[s.type];
          return (
            <li
              key={s.id}
              {...dragProps(i)}
              className={cn(
                'flex items-center gap-2 rounded-lg border bg-white p-2 transition-colors',
                dragIndex === i && 'opacity-40',
                overIndex === i && dragIndex !== i ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200',
              )}
            >
              <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-400" />
              <meta.icon className="h-4 w-4 shrink-0 text-slate-500" />
              <button className="min-w-0 flex-1 text-left" onClick={() => setEditingId(s.id)}>
                <p className={cn('truncate text-sm font-medium', s.visible ? 'text-slate-800' : 'text-slate-400 line-through')}>{s.title || meta.label}</p>
                <p className="truncate text-xs text-slate-400">{meta.label}</p>
              </button>
              <div className="flex shrink-0">
                <Button size="icon" variant="ghost" onClick={() => setEditingId(s.id)} aria-label="Edit">
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => setSections(moveItem(sections, i, i - 1))} disabled={i === 0} aria-label="Move up">
                  <ChevronUp className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => setSections(moveItem(sections, i, i + 1))} disabled={i === sections.length - 1} aria-label="Move down">
                  <ChevronDown className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setSections(sections.map((x) => (x.id === s.id ? { ...x, visible: !x.visible } : x)))}
                  aria-label={s.visible ? 'Hide' : 'Show'}
                  title={s.visible ? 'Hide section' : 'Show section'}
                >
                  {s.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </Button>
                <Button size="icon" variant="ghost" onClick={() => setSections(sections.filter((x) => x.id !== s.id))} aria-label="Delete">
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      {adding ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
          <div className="grid grid-cols-2 gap-1">
            {Object.entries(SECTION_META).map(([type, meta]) => (
              <button
                key={type}
                onClick={() => {
                  const section = newSection(type);
                  setSections([...sections, section]);
                  setAdding(false);
                  setEditingId(section.id);
                }}
                className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-slate-700 hover:bg-white"
              >
                <meta.icon className="h-4 w-4 text-slate-500" /> {meta.label}
              </button>
            ))}
          </div>
          <button onClick={() => setAdding(false)} className="mt-1 w-full py-1 text-xs text-slate-500 hover:text-slate-700">
            Cancel
          </button>
        </div>
      ) : (
        sections.length < 25 && (
          <Button variant="secondary" className="w-full" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" /> Add section
          </Button>
        )
      )}
    </div>
  );
}

const PANELS = [
  { key: 'design', label: 'Design', Component: DesignPanel },
  { key: 'hero', label: 'Header', Component: HeroPanel },
  { key: 'sections', label: 'Sections', Component: SectionsPanel },
];

export default function PageBuilder() {
  const { event, setEvent } = useEvent();
  const toast = useToast();
  const [page, setPage] = useState(event.page);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [panel, setPanel] = useState('design');
  const [device, setDevice] = useState('desktop');
  const [previewOpen, setPreviewOpen] = useState(false);

  const update = (next) => {
    setPage(next);
    setDirty(true);
  };

  // Ask the browser to warn before closing or reloading with unsaved changes
  useEffect(() => {
    const onUnload = (e) => dirty && e.preventDefault();
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  const save = async () => {
    if (!page.hero.heading.trim()) {
      setPanel('hero');
      return toast.error('The page heading is required');
    }
    setSaving(true);
    try {
      const cleaned = { ...page, highlights: (page.highlights || []).map((h) => h.trim()).filter(Boolean) };
      const res = await api.put(`/events/${event.id}/page`, cleaned);
      setEvent(res.event);
      setPage(res.event.page);
      setDirty(false);
      toast.success('Landing page saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const renderPage = () => (
    <EventPage
      event={event}
      page={page}
      preview
      registration={
        <RegistrationPanel event={event} fields={event.formFields} tickets={event.ticketCategories} theme={page.theme} preview />
      }
    />
  );

  const Panel = PANELS.find((p) => p.key === panel).Component;

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className="space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
        <Card>
          <div className="flex border-b border-slate-100 p-1">
            {PANELS.map((p) => (
              <button
                key={p.key}
                onClick={() => setPanel(p.key)}
                className={cn('flex-1 rounded-md py-2 text-sm font-medium', panel === p.key ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:text-slate-700')}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="p-4">
            <Panel page={page} update={update} />
          </div>
        </Card>
        <div className="sticky bottom-0 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <span className={cn('flex-1 text-sm', dirty ? 'text-amber-600' : 'text-slate-400')}>{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
          <Button variant="secondary" onClick={() => setPreviewOpen(true)}>
            <Maximize2 className="h-4 w-4" /> Preview
          </Button>
          <Button onClick={save} loading={saving} disabled={!dirty}>
            Save
          </Button>
        </div>
      </div>

      <div className="min-w-0">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-600">Live preview</p>
          <DeviceSwitch device={device} onChange={setDevice} />
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-2 sm:p-4">
          <div className="mx-auto max-h-[75vh] overflow-y-auto rounded-lg bg-white shadow transition-all" style={{ maxWidth: deviceWidth(device) }}>
            {renderPage()}
          </div>
        </div>
      </div>

      <PreviewModal open={previewOpen} onClose={() => setPreviewOpen(false)}>
        {renderPage()}
      </PreviewModal>
    </div>
  );
}
