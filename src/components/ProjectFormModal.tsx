import { useEffect, useMemo, useState } from 'react';
import { X, Save, Loader2, AlertCircle, LockKeyhole, Send } from 'lucide-react';
import type { Project, ProjectFormData, ProjectStatus } from '@/types';
import { STATES, DISTRICTS, CATEGORIES, SUBCATEGORIES } from '@/lib/format';
import { DownloadButton } from '@/components/DownloadButton';

interface ProjectFormModalProps {
  project: Project | null;
  mode: 'edit' | 'create';
  onClose: () => void;
  onSave: (id: string | null, formData: ProjectFormData, status: ProjectStatus) => Promise<{ success: boolean; error?: string }>;
}

const EMPTY_FORM: ProjectFormData = {
  title: '', description: '', project_type: 'EPC', project_code: '', segment_id: '', client_name: '',
  contract_type_id: '', scheme_id: '', tender_ref_number: '', state: '', district: '', site_city: '', region_id: '',
  site_address_a: '', site_address_b: '', pin_code: '', category: '', subcategory: '', work_category_id: '',
  start_date: '', duration_days: '', project_value: '', workorder_value: '', mbook_entry: '', security_deposit: '',
  sd_bg_number: '', sd_bg_valid_from: '', sd_bg_valid_to: '', claim_period_upto: '', engineer_incharge_id: '',
  phone_number: '', email_id: '', manager: '', remarks: '', drawing_pct: '', supply_pct: '', civil_pct: '', manpower_pct: '', others_pct: '',
};

const ALLOCATION_FIELDS = ['drawing_pct', 'supply_pct', 'civil_pct', 'manpower_pct', 'others_pct'] as const;

const inputClass = 'w-full text-xs border border-slate-300 rounded px-2 py-1.5 focus:outline-none focus:ring-1 transition-colors disabled:bg-slate-100 disabled:text-slate-400';
const labelClass = 'text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1 block';
const errorTextClass = 'mt-1 text-[10px] font-medium text-red-600';

function errorInputClass(error?: string): string {
  return error
    ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
    : 'focus:border-cyan-500 focus:ring-cyan-200';
}

type FieldErrors = Partial<Record<keyof ProjectFormData, string>>;

function validateForm(form: ProjectFormData): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.title.trim()) errors.title = 'Project name is required.';
  if (!form.state) errors.state = 'State is required.';
  if (!form.district) errors.district = 'District is required.';
  if (!form.category) errors.category = 'Category is required.';
  if (!form.subcategory) errors.subcategory = 'Subcategory is required.';
  if (!form.manager.trim()) errors.manager = 'Project manager is required.';
  if (form.email_id && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email_id.trim())) {
    errors.email_id = 'Enter a valid email address.';
  }
  if (form.phone_number && !/^[0-9+\-\s()]{7,15}$/.test(form.phone_number.trim())) {
    errors.phone_number = 'Enter a valid phone number (7–15 digits).';
  }
  if (form.pin_code && !/^\d{6}$/.test(form.pin_code.trim())) {
    errors.pin_code = 'PIN code must be exactly 6 digits.';
  }
  const numericChecks: Array<[keyof ProjectFormData, string]> = [
    ['duration_days', 'Duration must be 0 or more days.'],
    ['project_value', 'Project value cannot be negative.'],
    ['workorder_value', 'Work order value cannot be negative.'],
    ['mbook_entry', 'MBook entry cannot be negative.'],
    ['security_deposit', 'Security deposit cannot be negative.'],
  ];
  for (const [field, message] of numericChecks) {
    const raw = form[field];
    if (raw !== '' && (isNaN(Number(raw)) || Number(raw) < 0)) errors[field] = message;
  }
  if (form.sd_bg_valid_from && form.sd_bg_valid_to && form.sd_bg_valid_to < form.sd_bg_valid_from) {
    errors.sd_bg_valid_to = 'Valid To must be on or after Valid From.';
  }
  for (const field of ALLOCATION_FIELDS) {
    const raw = form[field];
    if (raw !== '') {
      const n = Number(raw);
      if (isNaN(n) || n < 0 || n > 100) errors[field] = 'Must be between 0 and 100.';
    }
  }
  return errors;
}

function valueOrEmpty(value: string | number | null | undefined): string {
  return value == null ? '' : String(value);
}

interface TextFieldProps {
  label: string;
  value: string;
  type?: string;
  full?: boolean;
  disabled?: boolean;
  error?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function TextField({ label, value, type = 'text', full = false, disabled, error, onChange, onBlur }: TextFieldProps) {
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <label className={labelClass}>{label}</label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={`${inputClass} ${errorInputClass(error)}`}
      />
      {error && <p className={errorTextClass}>{error}</p>}
    </div>
  );
}

interface SelectFieldProps {
  label: string;
  value: string;
  options: readonly string[];
  placeholder: string;
  disabled?: boolean;
  error?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function SelectField({ label, value, options, placeholder, disabled, error, onChange, onBlur }: SelectFieldProps) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={`${inputClass} ${errorInputClass(error)}`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
      {error && <p className={errorTextClass}>{error}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-cyan-700">{title}</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function ProjectFormModal({ project, mode, onClose, onSave }: ProjectFormModalProps) {
  const [form, setForm] = useState<ProjectFormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeviation, setShowDeviation] = useState(false);
  const [deviationNote, setDeviationNote] = useState('');
  const [touched, setTouched] = useState<Partial<Record<keyof ProjectFormData, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  useEffect(() => {
    if (mode === 'edit' && project) {
      setForm({
        title: project.title, description: project.description ?? '', project_type: project.project_type ?? 'EPC',
        project_code: project.project_code ?? project.code, segment_id: project.segment_id ?? '', client_name: project.client_name ?? '',
        contract_type_id: project.contract_type_id ?? '', scheme_id: project.scheme_id ?? '', tender_ref_number: project.tender_ref_number ?? '',
        state: project.state, district: project.district, site_city: project.site_city ?? '', region_id: project.region_id ?? '',
        site_address_a: project.site_address_a ?? '', site_address_b: project.site_address_b ?? '', pin_code: project.pin_code ?? '',
        category: project.category, subcategory: project.subcategory, work_category_id: project.work_category_id ?? '',
        start_date: project.start_date ?? '', duration_days: valueOrEmpty(project.duration_days), project_value: valueOrEmpty(project.project_value),
        workorder_value: valueOrEmpty(project.workorder_value), mbook_entry: valueOrEmpty(project.mbook_entry), security_deposit: valueOrEmpty(project.security_deposit),
        sd_bg_number: project.sd_bg_number ?? '', sd_bg_valid_from: project.sd_bg_valid_from ?? '', sd_bg_valid_to: project.sd_bg_valid_to ?? '',
        claim_period_upto: project.claim_period_upto ?? '', engineer_incharge_id: project.engineer_incharge_id ?? '', phone_number: project.phone_number ?? '',
        email_id: project.email_id ?? '', manager: project.manager, remarks: project.remarks ?? '',
        drawing_pct: valueOrEmpty(project.drawing_pct), supply_pct: valueOrEmpty(project.supply_pct), civil_pct: valueOrEmpty(project.civil_pct),
        manpower_pct: valueOrEmpty(project.manpower_pct), others_pct: valueOrEmpty(project.others_pct),
      });
    } else setForm(EMPTY_FORM);
    setError(null);
    setShowDeviation(false);
    setDeviationNote('');
    setTouched({});
    setSubmitAttempted(false);
  }, [mode, project]);

  const update = (field: keyof ProjectFormData, value: string) => setForm((prev) => ({ ...prev, [field]: value }));
  const markTouched = (field: keyof ProjectFormData) => setTouched((prev) => ({ ...prev, [field]: true }));

  const allErrors = useMemo(() => validateForm(form), [form]);
  const visibleError = (field: keyof ProjectFormData): string | undefined =>
    (touched[field] || submitAttempted) ? allErrors[field] : undefined;

  const fieldProps = (field: keyof ProjectFormData) => ({
    value: form[field],
    error: visibleError(field),
    disabled: isFinalized,
    onChange: (value: string) => update(field, value),
    onBlur: () => markTouched(field),
  });

  const districts = form.state ? DISTRICTS[form.state] || [] : [];
  const subcategories = form.category ? SUBCATEGORIES[form.category] || [] : [];
  const allocationTotal = useMemo(() => ALLOCATION_FIELDS.reduce((sum, key) => sum + (Number(form[key]) || 0), 0), [form]);
  const isFinalized = mode === 'edit' && project?.status === 'finalized';

  const handleSubmit = async (status: ProjectStatus) => {
    setSubmitAttempted(true);
    if (!form.title.trim()) return setError('Project name is required.');
    if (allocationTotal > 100) { setShowDeviation(true); return; }
    if (Math.abs(allocationTotal - 100) > 0.01) return setError('Scope allocation must total exactly 100%.');
    if (isFinalized) return setError('This project is finalized and locked. Submit an amendment request to change it.');
    if (status === 'finalized' && Object.keys(allErrors).length > 0) {
      return setError('Please fix the highlighted fields before finalizing.');
    }
    setSaving(true); setError(null);
    const result = await onSave(mode === 'edit' ? project?.id ?? null : null, form, status);
    setSaving(false);
    if (result.success) onClose(); else setError(result.error ?? 'Failed to save project.');
  };

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm">
    <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
      <div className="flex shrink-0 items-center justify-between bg-gradient-to-r from-slate-950 to-blue-950 px-5 py-3"><div><h2 className="text-base font-bold text-white">{mode === 'create' ? 'Create New CMS Project' : 'Edit Project Header'}</h2><p className="text-[11px] text-cyan-300">{project ? `${project.seq_no} · ${project.status === 'finalized' ? 'Finalized / Locked' : 'Draft'}` : 'Complete all required project information'}</p></div><div className="flex items-center gap-2"><DownloadButton title={mode === 'create' ? 'New Project Form' : `Edit Project ${project?.seq_no ?? ''}`} subtitle={project?.title} className="flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/20 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/20 transition-colors" /><button onClick={onClose} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button></div></div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {error && <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}
        <div className="flex items-center gap-4 rounded-lg border border-cyan-200 bg-cyan-50 p-3"><span className={labelClass}>Project Type</span>{(['EPC', 'PMC'] as const).map((type) => <label key={type} className="flex items-center gap-2 text-xs font-bold text-slate-700"><input type="radio" checked={form.project_type === type} disabled={isFinalized} onChange={() => update('project_type', type)} />{type === 'EPC' ? 'EPC — Engineering, Procurement, Construction' : 'PMC — Project Management Consultancy'}</label>)}</div>
        <Section title="Project Identity"><TextField label="Project Name" {...fieldProps('title')} /><TextField label="Project Code" {...fieldProps('project_code')} /><TextField label="Segment ID" {...fieldProps('segment_id')} /><TextField label="Tender Reference Number" {...fieldProps('tender_ref_number')} /><TextField label="Client Name" {...fieldProps('client_name')} /><TextField label="Contract Type ID" {...fieldProps('contract_type_id')} /><TextField label="Scheme ID" {...fieldProps('scheme_id')} /><TextField label="Work Category ID" {...fieldProps('work_category_id')} /><TextField label="Description" {...fieldProps('description')} full /></Section>
        <Section title="Location & Classification"><SelectField label="State" value={form.state} options={STATES} placeholder="Select state" disabled={isFinalized} error={visibleError('state')} onChange={(v) => { update('state', v); update('district', ''); }} onBlur={() => markTouched('state')} /><SelectField label="District" value={form.district} options={districts} placeholder="Select district" disabled={!form.state || isFinalized} error={visibleError('district')} onChange={(v) => update('district', v)} onBlur={() => markTouched('district')} /><TextField label="Site City" {...fieldProps('site_city')} /><TextField label="Region ID" {...fieldProps('region_id')} /><TextField label="Address Line A" {...fieldProps('site_address_a')} /><TextField label="Address Line B" {...fieldProps('site_address_b')} /><TextField label="PIN Code" {...fieldProps('pin_code')} /></Section>
        <Section title="Category & Personnel"><SelectField label="Category" value={form.category} options={CATEGORIES} placeholder="Select category" disabled={isFinalized} error={visibleError('category')} onChange={(v) => { update('category', v); update('subcategory', ''); }} onBlur={() => markTouched('category')} /><SelectField label="Subcategory" value={form.subcategory} options={subcategories} placeholder="Select subcategory" disabled={!form.category || isFinalized} error={visibleError('subcategory')} onChange={(v) => update('subcategory', v)} onBlur={() => markTouched('subcategory')} /><TextField label="Engineer In-Charge ID" {...fieldProps('engineer_incharge_id')} /><TextField label="Project Manager" {...fieldProps('manager')} /><TextField label="Phone Number" {...fieldProps('phone_number')} /><TextField label="Email ID" {...fieldProps('email_id')} type="email" /></Section>
        <Section title="Timeline & Financials"><TextField label="Start Date" {...fieldProps('start_date')} type="date" /><TextField label="Duration (days)" {...fieldProps('duration_days')} type="number" /><TextField label="Project Value (₹ Lakhs)" {...fieldProps('project_value')} type="number" /><TextField label="Work Order Value (₹ Cr)" {...fieldProps('workorder_value')} type="number" /><TextField label="MBook Entry (₹ Lakhs)" {...fieldProps('mbook_entry')} type="number" /><TextField label="Security Deposit" {...fieldProps('security_deposit')} type="number" /><TextField label="Claim Period Upto" {...fieldProps('claim_period_upto')} type="date" /></Section>
        <Section title="Security Deposit Bank Guarantee"><TextField label="SD BG Number" {...fieldProps('sd_bg_number')} /><TextField label="Valid From" {...fieldProps('sd_bg_valid_from')} type="date" /><TextField label="Valid To" {...fieldProps('sd_bg_valid_to')} type="date" /></Section>
        <section className="rounded-lg border border-slate-200 bg-white p-3"><div className="mb-2 flex items-center justify-between"><h3 className="text-[10px] font-bold uppercase tracking-wider text-cyan-700">Scope Allocation</h3><span className={`rounded-full px-2 py-1 text-xs font-bold ${Math.abs(allocationTotal - 100) < 0.01 ? 'bg-emerald-100 text-emerald-700' : allocationTotal > 100 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{allocationTotal.toFixed(1)}% / 100%</span></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{ALLOCATION_FIELDS.map((field) => <TextField key={field} label={`${field.replace('_pct', '').replace('_', ' ')} %`} type="number" {...fieldProps(field)} />)}</div></section>
        <div><label className={labelClass}>Remarks</label><textarea value={form.remarks} disabled={isFinalized} onChange={(e) => update('remarks', e.target.value)} rows={2} className={inputClass} /></div>
      </div>
      <div className="flex shrink-0 items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3"><div className="text-[11px] text-slate-500">{isFinalized ? 'Finalized projects require an amendment request.' : 'Save as draft or finish to lock the project header.'}</div><div className="flex gap-2"><button onClick={onClose} className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">Cancel</button>{!isFinalized && <><button onClick={() => handleSubmit('draft')} disabled={saving} className="flex items-center gap-1.5 rounded border border-cyan-300 bg-white px-3 py-1.5 text-xs font-bold text-cyan-700"><Save className="h-3.5 w-3.5" />Save Draft</button><button onClick={() => handleSubmit('finalized')} disabled={saving} className="flex items-center gap-1.5 rounded bg-cyan-700 px-3 py-1.5 text-xs font-bold text-white"><LockKeyhole className="h-3.5 w-3.5" />Finish &amp; Finalize</button></>}{isFinalized && <button disabled className="flex items-center gap-1.5 rounded bg-slate-300 px-3 py-1.5 text-xs font-bold text-slate-600"><Send className="h-3.5 w-3.5" />Locked</button>}</div></div>
      {showDeviation && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4"><div className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl"><h3 className="text-base font-bold text-slate-900">Deviation Request &amp; Hierarchy Approval</h3><p className="mt-1 text-xs text-slate-500">The scope allocation is above 100%. Record a noting before requesting approval.</p><textarea value={deviationNote} onChange={(e) => setDeviationNote(e.target.value)} placeholder="Enter noting / justification" rows={4} className="mt-3 w-full rounded-lg border border-slate-300 p-2 text-xs" /><div className="mt-4 flex justify-end gap-2"><button onClick={() => setShowDeviation(false)} className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold">Cancel</button><button onClick={() => { setShowDeviation(false); setError('Approval request noted. Allocation must be approved before saving.'); }} className="rounded bg-cyan-700 px-3 py-1.5 text-xs font-bold text-white">Submit for Approval</button></div></div></div>}
    </div>
  </div>;
}
