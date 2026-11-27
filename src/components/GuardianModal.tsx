import { useState, type FormEvent } from 'react';
import { Shield, X } from 'lucide-react';
import type { GuardianContact } from '../types/satark';

interface GuardianModalProps {
  guardian: GuardianContact;
  onSave: (updated: GuardianContact) => void;
  onClose: () => void;
}

const RELATIONS = ['Son', 'Daughter', 'Spouse', 'Brother', 'Sister', 'Family Member'];

export function GuardianModal({ guardian, onSave, onClose }: GuardianModalProps) {
  const [name, setName] = useState(guardian.name);
  const [relation, setRelation] = useState(guardian.relation);
  const [phone, setPhone] = useState(guardian.phone);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim() || 'Rohan',
      relation: relation.trim() || 'Son',
      phone: phone.trim() || '+91 98250-41892',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guardian-modal-title"
    >
      <div className="satark-fade-up w-full max-w-lg rounded-3xl border-2 border-slate-300 bg-[#FAF9F6] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-700 text-white">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h2
                id="guardian-modal-title"
                className="text-2xl font-extrabold text-[#0F172A]"
              >
                Trusted Family Guardian
              </h2>
              <p className="text-base text-slate-600">
                Alert ek hi shabd (&ldquo;Haan&rdquo;) bolne par inhein jayega.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-slate-300 bg-white text-[#0F172A] hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="guardian-name"
              className="mb-1.5 block text-lg font-bold text-[#0F172A]"
            >
              Guardian Name (Naam)
            </label>
            <input
              id="guardian-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-[56px] w-full rounded-2xl border-2 border-slate-300 bg-white px-4 text-lg font-semibold text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
              placeholder="e.g. Rohan"
            />
          </div>

          <div>
            <label
              htmlFor="guardian-relation"
              className="mb-1.5 block text-lg font-bold text-[#0F172A]"
            >
              Relation (Rishta)
            </label>
            <select
              id="guardian-relation"
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              className="min-h-[56px] w-full rounded-2xl border-2 border-slate-300 bg-white px-4 text-lg font-semibold text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
            >
              {RELATIONS.map((rel) => (
                <option key={rel} value={rel}>
                  {rel}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="guardian-phone"
              className="mb-1.5 block text-lg font-bold text-[#0F172A]"
            >
              WhatsApp / Mobile Number
            </label>
            <input
              id="guardian-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-[56px] w-full rounded-2xl border-2 border-slate-300 bg-white px-4 text-lg font-semibold text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
              placeholder="+91 98250-41892"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              className="min-h-[56px] flex-1 rounded-2xl bg-emerald-700 px-6 text-lg font-extrabold text-white shadow-md hover:bg-emerald-800"
            >
              Save Guardian
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[56px] rounded-2xl border-2 border-slate-300 bg-white px-6 text-lg font-bold text-[#0F172A] hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
