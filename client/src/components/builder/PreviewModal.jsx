import { useEffect, useState } from 'react';
import { X, Monitor, Smartphone, Tablet } from 'lucide-react';
import { cn } from '../ui.jsx';

const DEVICES = [
  { key: 'desktop', icon: Monitor, width: '100%' },
  { key: 'tablet', icon: Tablet, width: '820px' },
  { key: 'mobile', icon: Smartphone, width: '390px' },
];

export function DeviceSwitch({ device, onChange }) {
  return (
    <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
      {DEVICES.map((d) => (
        <button
          key={d.key}
          type="button"
          onClick={() => onChange(d.key)}
          className={cn('rounded-md p-1.5', device === d.key ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800')}
          aria-label={`${d.key} preview`}
          title={`${d.key} preview`}
        >
          <d.icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  );
}

export const deviceWidth = (device) => DEVICES.find((d) => d.key === device)?.width;

// Full-screen preview of the unsaved page, with device sizes.
export default function PreviewModal({ open, onClose, children }) {
  const [device, setDevice] = useState('desktop');

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-200">
      <div className="flex items-center justify-between gap-3 border-b border-slate-300 bg-white px-4 py-2">
        <p className="text-sm font-medium text-slate-700">Preview · not saved yet</p>
        <DeviceSwitch device={device} onChange={setDevice} />
        <button onClick={onClose} className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">
          <X className="h-4 w-4" /> Close
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-0 sm:p-4">
        <div className="mx-auto min-h-full overflow-hidden bg-white shadow-xl transition-all" style={{ maxWidth: deviceWidth(device) }}>
          {children}
        </div>
      </div>
    </div>
  );
}
