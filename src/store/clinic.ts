import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  BILLS,
  CASE_HISTORIES,
  FOLLOW_UPS,
  MEDICINES,
  PATIENTS,
  PRESCRIPTIONS,
  SETTINGS,
  STAFF,
  TEMPLATES,
  VISITS,
} from "@/data/mock";
import type {
  Bill,
  CaseHistory,
  ClinicSettings,
  FollowUp,
  FollowUpStatus,
  Medicine,
  Patient,
  Prescription,
  PrescriptionItem,
  Role,
  Staff,
  Template,
  Visit,
} from "@/data/types";
import { todayISO } from "@/lib/format";

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`;

interface ClinicState {
  role: Role | null;
  loggedIn: boolean;
  demoBannerDismissed: boolean;
  dark: boolean;

  patients: Patient[];
  caseHistories: Record<string, CaseHistory>;
  visits: Visit[];
  medicines: Medicine[];
  prescriptions: Prescription[];
  bills: Bill[];
  followUps: FollowUp[];
  staff: Staff[];
  settings: ClinicSettings;
  templates: Template[];

  login: (role: Role) => void;
  logout: () => void;
  setRole: (role: Role) => void;
  dismissBanner: () => void;
  toggleDark: () => void;

  nextRegNo: () => string;
  addPatient: (p: Omit<Patient, "id" | "regNo" | "registeredOn" | "active">) => Patient;
  updatePatient: (id: string, patch: Partial<Patient>) => void;
  saveCaseHistory: (patientId: string, ch: CaseHistory) => void;
  addVisit: (v: Omit<Visit, "id">) => Visit;

  addMedicine: (m: Omit<Medicine, "id">) => void;
  updateMedicine: (id: string, patch: Partial<Medicine>) => void;
  deleteMedicine: (id: string) => void;

  savePrescription: (input: {
    patientId: string;
    visitId?: string;
    items: PrescriptionItem[];
    followUpDate: string | null;
    notes: string;
    isRefill?: boolean;
  }) => { prescription: Prescription; bill: Bill };

  saveTemplate: (name: string, items: PrescriptionItem[]) => void;

  updateBill: (id: string, patch: Partial<Bill>) => void;
  addBillItem: (id: string, label: string, qty: number, rate: number) => void;
  createManualBill: (patientId: string) => Bill;

  setFollowUpStatus: (id: string, status: FollowUpStatus) => void;

  updateSettings: (patch: Partial<ClinicSettings>) => void;
  addStaff: (name: string, email: string) => void;
  removeStaff: (id: string) => void;

  resetDemo: () => void;
}

const seedData = () => ({
  patients: PATIENTS,
  caseHistories: CASE_HISTORIES,
  visits: VISITS,
  medicines: MEDICINES,
  prescriptions: PRESCRIPTIONS,
  bills: BILLS,
  followUps: FOLLOW_UPS,
  staff: STAFF,
  settings: SETTINGS,
  templates: TEMPLATES,
});

export const billTotal = (b: Bill) => b.items.reduce((s, i) => s + i.qty * i.rate, 0);

export const useClinic = create<ClinicState>()(
  persist(
    (set, get) => ({
      role: null,
      loggedIn: false,
      demoBannerDismissed: false,
      dark: false,
      ...seedData(),

      login: (role) => set({ role, loggedIn: true }),
      logout: () => set({ loggedIn: false, role: null }),
      setRole: (role) => set({ role }),
      dismissBanner: () => set({ demoBannerDismissed: true }),
      toggleDark: () => set((s) => ({ dark: !s.dark })),

      nextRegNo: () => {
        const nums = get().patients.map((p) => parseInt(p.regNo.split("-")[1] ?? "0", 10));
        return `HH-${String(Math.max(0, ...nums) + 1).padStart(4, "0")}`;
      },

      addPatient: (p) => {
        const patient: Patient = {
          ...p,
          id: uid("pat"),
          regNo: get().nextRegNo(),
          registeredOn: todayISO(),
          active: true,
        };
        set((s) => ({ patients: [patient, ...s.patients] }));
        return patient;
      },

      updatePatient: (id, patch) =>
        set((s) => ({ patients: s.patients.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),

      saveCaseHistory: (patientId, ch) =>
        set((s) => ({ caseHistories: { ...s.caseHistories, [patientId]: ch } })),

      addVisit: (v) => {
        const visit: Visit = { ...v, id: uid("vis") };
        set((s) => ({ visits: [visit, ...s.visits] }));
        return visit;
      },

      addMedicine: (m) => set((s) => ({ medicines: [{ ...m, id: uid("med") }, ...s.medicines] })),
      updateMedicine: (id, patch) =>
        set((s) => ({ medicines: s.medicines.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
      deleteMedicine: (id) => set((s) => ({ medicines: s.medicines.filter((m) => m.id !== id) })),

      savePrescription: ({ patientId, visitId, items, followUpDate, notes, isRefill }) => {
        const state = get();
        const patient = state.patients.find((p) => p.id === patientId)!;
        const date = todayISO();

        let vid = visitId;
        if (!vid) {
          const isFirst = !state.visits.some((v) => v.patientId === patientId);
          const visit = get().addVisit({
            patientId,
            date,
            type: isFirst ? "New" : "Follow-up",
            complaint: state.caseHistories[patientId]?.chiefComplaint ?? "Consultation",
            notes: isRefill ? "Refill of previous prescription" : "Prescription issued",
          });
          vid = visit.id;
        }

        const prescription: Prescription = {
          id: uid("pre"),
          patientId,
          visitId: vid,
          date,
          items,
          followUpDate,
          isRefill: !!isRefill,
          notes,
        };

        // deduct stock
        const medicines = get().medicines.map((m) => {
          const used = items.filter((i) => i.medicineId === m.id).reduce((s, i) => s + i.quantity, 0);
          return used ? { ...m, stock: Math.max(0, m.stock - used) } : m;
        });

        const s = get().settings;
        const priorVisits = get().visits.filter((v) => v.patientId === patientId).length;
        const isNewPatient = priorVisits <= 1;
        const billItems = [
          isNewPatient
            ? { label: "Consultation Fee", qty: 1, rate: s.consultationFee }
            : { label: "Follow-up Fee", qty: 1, rate: s.followUpFee },
          ...(isNewPatient ? [{ label: "New Registration Fee", qty: 1, rate: s.registrationFee }] : []),
          ...items.map((it) => ({
            label: `${it.medicineName} ${it.potency}`,
            qty: it.quantity,
            rate: get().medicines.find((m) => m.id === it.medicineId)?.price ?? 10,
          })),
        ];
        const seq = get().bills.length + 1;
        const bill: Bill = {
          id: uid("bill"),
          invoiceNo: `INV-2026-${String(seq).padStart(4, "0")}`,
          patientId,
          prescriptionId: prescription.id,
          date,
          items: billItems,
          status: "Pending",
          paymentMode: null,
          amountReceived: 0,
          readyForPayment: true,
        };

        const followUps = followUpDate
          ? [
              {
                id: uid("fu"),
                patientId,
                dueDate: followUpDate,
                reason: state.caseHistories[patientId]?.chiefComplaint ?? `Review for ${patient.name}`,
                status: "Pending" as FollowUpStatus,
              },
              ...get().followUps,
            ]
          : get().followUps;

        set({
          prescriptions: [prescription, ...get().prescriptions],
          medicines,
          bills: [bill, ...get().bills],
          followUps,
        });

        return { prescription, bill };
      },

      saveTemplate: (name, items) =>
        set((s) => ({
          templates: [
            ...s.templates,
            { id: uid("tpl"), name, items: items.map(({ id: _id, ...rest }) => rest) },
          ],
        })),

      updateBill: (id, patch) => set((s) => ({ bills: s.bills.map((b) => (b.id === id ? { ...b, ...patch } : b)) })),

      addBillItem: (id, label, qty, rate) =>
        set((s) => ({
          bills: s.bills.map((b) => (b.id === id ? { ...b, items: [...b.items, { label, qty, rate }] } : b)),
        })),

      createManualBill: (patientId) => {
        const s = get().settings;
        const seq = get().bills.length + 1;
        const bill: Bill = {
          id: uid("bill"),
          invoiceNo: `INV-2026-${String(seq).padStart(4, "0")}`,
          patientId,
          prescriptionId: null,
          date: todayISO(),
          items: [{ label: "Consultation Fee", qty: 1, rate: s.consultationFee }],
          status: "Pending",
          paymentMode: null,
          amountReceived: 0,
          readyForPayment: true,
        };
        set((st) => ({ bills: [bill, ...st.bills] }));
        return bill;
      },

      setFollowUpStatus: (id, status) =>
        set((s) => ({ followUps: s.followUps.map((f) => (f.id === id ? { ...f, status } : f)) })),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      addStaff: (name, email) =>
        set((s) => ({
          staff: [...s.staff, { id: uid("stf"), name, email, role: "receptionist", active: true }],
        })),

      removeStaff: (id) => set((s) => ({ staff: s.staff.filter((x) => x.id !== id) })),

      resetDemo: () => set({ ...seedData() }),
    }),
    {
      name: "homeocare-demo",
      partialize: (s) => ({
        role: s.role,
        loggedIn: s.loggedIn,
        dark: s.dark,
        demoBannerDismissed: s.demoBannerDismissed,
        patients: s.patients,
        caseHistories: s.caseHistories,
        visits: s.visits,
        medicines: s.medicines,
        prescriptions: s.prescriptions,
        bills: s.bills,
        followUps: s.followUps,
        staff: s.staff,
        settings: s.settings,
        templates: s.templates,
      }),
    },
  ),
);

export const can = (role: Role | null, feature: string): "full" | "view" | "hidden" => {
  const table: Record<string, Record<Role, "full" | "view" | "hidden">> = {
    registration: { doctor: "full", receptionist: "full" },
    patients: { doctor: "full", receptionist: "view" },
    caseHistory: { doctor: "full", receptionist: "hidden" },
    prescription: { doctor: "full", receptionist: "hidden" },
    refill: { doctor: "full", receptionist: "hidden" },
    billing: { doctor: "full", receptionist: "full" },
    inventory: { doctor: "full", receptionist: "view" },
    followUp: { doctor: "full", receptionist: "view" },
    dashboard: { doctor: "full", receptionist: "view" },
    settings: { doctor: "full", receptionist: "hidden" },
  };
  if (!role) return "hidden";
  return table[feature]?.[role] ?? "hidden";
};
