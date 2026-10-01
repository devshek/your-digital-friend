import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type {
  Bill,
  BillItem,
  CaseHistory,
  ClinicSettings,
  FollowUp,
  FollowUpStatus,
  Medicine,
  Patient,
  Prescription,
  PrescriptionItem,
  Role,
  Template,
  Visit,
} from "@/data/types";
import { todayISO } from "@/lib/format";

const uid = () => crypto.randomUUID();

/* ---------- row mappers (database snake_case <-> app camelCase) ---------- */
/* eslint-disable @typescript-eslint/no-explicit-any */
const toPatient = (r: any): Patient => ({
  id: r.id,
  regNo: r.reg_no,
  name: r.name,
  age: r.age,
  gender: r.gender,
  phone: r.phone,
  email: r.email,
  address: r.address,
  bloodGroup: r.blood_group,
  allergies: r.allergies ?? [],
  occupation: r.occupation,
  active: r.active,
  registeredOn: r.registered_on,
});
const fromPatient = (p: Partial<Patient>) => {
  const m: Record<string, unknown> = {};
  const map: Record<string, string> = {
    id: "id", regNo: "reg_no", name: "name", age: "age", gender: "gender", phone: "phone", email: "email",
    address: "address", bloodGroup: "blood_group", allergies: "allergies", occupation: "occupation",
    active: "active", registeredOn: "registered_on",
  };
  for (const [k, v] of Object.entries(p)) if (map[k]) m[map[k]!] = v;
  return m;
};
const toVisit = (r: any): Visit => ({
  id: r.id, patientId: r.patient_id, date: r.date, type: r.type, complaint: r.complaint, notes: r.notes,
});
const toMedicine = (r: any): Medicine => ({
  id: r.id, name: r.name, potencies: r.potencies ?? [], stock: r.stock, price: Number(r.price),
});
const toPrescription = (r: any): Prescription => ({
  id: r.id, patientId: r.patient_id, visitId: r.visit_id ?? "", date: r.date, items: r.items ?? [],
  followUpDate: r.follow_up_date, isRefill: r.is_refill, notes: r.notes,
});
const toBill = (r: any): Bill => ({
  id: r.id, invoiceNo: r.invoice_no, patientId: r.patient_id, prescriptionId: r.prescription_id, date: r.date,
  items: r.items ?? [], status: r.status, paymentMode: r.payment_mode, amountReceived: Number(r.amount_received),
  readyForPayment: r.ready_for_payment,
});
const fromBill = (b: Partial<Bill>) => {
  const m: Record<string, unknown> = {};
  const map: Record<string, string> = {
    id: "id", invoiceNo: "invoice_no", patientId: "patient_id", prescriptionId: "prescription_id", date: "date",
    items: "items", status: "status", paymentMode: "payment_mode", amountReceived: "amount_received",
    readyForPayment: "ready_for_payment",
  };
  for (const [k, v] of Object.entries(b)) if (map[k]) m[map[k]!] = v;
  return m;
};
const toFollowUp = (r: any): FollowUp => ({
  id: r.id, patientId: r.patient_id, dueDate: r.due_date, reason: r.reason, status: r.status,
});
const toSettings = (r: any): ClinicSettings => ({
  consultationFee: Number(r.consultation_fee),
  followUpFee: Number(r.follow_up_fee),
  registrationFee: Number(r.registration_fee),
  lowStockThreshold: r.low_stock_threshold,
  clinicName: r.clinic_name,
  address: r.address,
  phone: r.phone,
  doctorName: r.doctor_name,
  logoDataUrl: r.logo_data_url,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

const DEFAULT_SETTINGS: ClinicSettings = {
  consultationFee: 400,
  followUpFee: 250,
  registrationFee: 100,
  lowStockThreshold: 10,
  clinicName: "HomeoCare Clinic",
  address: "",
  phone: "",
  doctorName: "",
  logoDataUrl: null,
};

/** Runs a database write; on failure shows an error and reloads the true data. */
function save(p: PromiseLike<{ error: { message: string } | null }>) {
  Promise.resolve(p).then(({ error }) => {
    if (error) {
      toast.error("Could not save: " + error.message);
      void useClinic.getState().loadAll();
    }
  });
}

interface ClinicState {
  role: Role | null;
  loggedIn: boolean;
  loaded: boolean;
  userId: string | null;
  userName: string;
  dark: boolean;

  patients: Patient[];
  caseHistories: Record<string, CaseHistory>;
  visits: Visit[];
  medicines: Medicine[];
  prescriptions: Prescription[];
  bills: Bill[];
  followUps: FollowUp[];
  settings: ClinicSettings;
  templates: Template[];

  loadAll: () => Promise<void>;
  clear: () => void;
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
}

export const billTotal = (b: Bill) => b.items.reduce((s, i) => s + i.qty * i.rate, 0);

const empty = {
  role: null,
  loggedIn: false,
  loaded: false,
  userId: null,
  userName: "",
  patients: [],
  caseHistories: {},
  visits: [],
  medicines: [],
  prescriptions: [],
  bills: [],
  followUps: [],
  settings: DEFAULT_SETTINGS,
  templates: [],
};

const nextInvoice = (bills: Bill[]) => {
  const year = new Date().getFullYear();
  const nums = bills.map((b) => parseInt(b.invoiceNo.split("-")[2] ?? "0", 10)).filter((n) => !isNaN(n));
  return `INV-${year}-${String(Math.max(0, ...nums) + 1).padStart(4, "0")}`;
};

export const useClinic = create<ClinicState>()(
  persist(
    (set, get) => ({
      ...empty,
      dark: false,

      loadAll: async () => {
        const { data: userData } = await supabase.auth.getUser();
        const user = userData.user;
        if (!user) {
          set({ ...empty, loaded: true });
          return;
        }
        const [roles, profile, pats, chs, vis, meds, pres, bills, fus, tpls, settings] = await Promise.all([
          supabase.from("user_roles").select("role").eq("user_id", user.id),
          supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
          supabase.from("patients").select("*").order("created_at", { ascending: false }),
          supabase.from("case_histories").select("*"),
          supabase.from("visits").select("*").order("date", { ascending: false }),
          supabase.from("medicines").select("*").order("name"),
          supabase.from("prescriptions").select("*").order("created_at", { ascending: false }),
          supabase.from("bills").select("*").order("created_at", { ascending: false }),
          supabase.from("follow_ups").select("*").order("due_date"),
          supabase.from("templates").select("*").order("name"),
          supabase.from("clinic_settings").select("*").eq("id", 1).maybeSingle(),
        ]);
        const roleList = (roles.data ?? []).map((r) => r.role as Role);
        const role: Role | null = roleList.includes("doctor") ? "doctor" : roleList[0] ?? null;
        set({
          loggedIn: !!role,
          loaded: true,
          role,
          userId: user.id,
          userName: profile.data?.full_name || user.email || "",
          patients: (pats.data ?? []).map(toPatient),
          caseHistories: Object.fromEntries(
            (chs.data ?? []).map((c) => [c.patient_id, c.data as unknown as CaseHistory]),
          ),
          visits: (vis.data ?? []).map(toVisit),
          medicines: (meds.data ?? []).map(toMedicine),
          prescriptions: (pres.data ?? []).map(toPrescription),
          bills: (bills.data ?? []).map(toBill),
          followUps: (fus.data ?? []).map(toFollowUp),
          templates: (tpls.data ?? []).map((t) => ({
            id: t.id,
            name: t.name,
            items: t.items as unknown as Template["items"],
          })),
          settings: settings.data ? toSettings(settings.data) : DEFAULT_SETTINGS,
        });
      },

      clear: () => set({ ...empty, loaded: true }),
      toggleDark: () => set((s) => ({ dark: !s.dark })),

      nextRegNo: () => {
        const nums = get().patients.map((p) => parseInt(p.regNo.split("-")[1] ?? "0", 10));
        return `HH-${String(Math.max(0, ...nums) + 1).padStart(4, "0")}`;
      },

      addPatient: (p) => {
        const patient: Patient = { ...p, id: uid(), regNo: get().nextRegNo(), registeredOn: todayISO(), active: true };
        set((s) => ({ patients: [patient, ...s.patients] }));
        save(supabase.from("patients").insert(fromPatient(patient) as never));
        return patient;
      },

      updatePatient: (id, patch) => {
        set((s) => ({ patients: s.patients.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
        save(supabase.from("patients").update(fromPatient(patch) as never).eq("id", id));
      },

      saveCaseHistory: (patientId, ch) => {
        set((s) => ({ caseHistories: { ...s.caseHistories, [patientId]: ch } }));
        save(
          supabase
            .from("case_histories")
            .upsert({ patient_id: patientId, data: ch as never, updated_at: new Date().toISOString() }),
        );
      },

      addVisit: (v) => {
        const visit: Visit = { ...v, id: uid() };
        set((s) => ({ visits: [visit, ...s.visits] }));
        save(
          supabase.from("visits").insert({
            id: visit.id, patient_id: v.patientId, date: v.date, type: v.type, complaint: v.complaint, notes: v.notes,
          }),
        );
        return visit;
      },

      addMedicine: (m) => {
        const med = { ...m, id: uid() };
        set((s) => ({ medicines: [med, ...s.medicines] }));
        save(supabase.from("medicines").insert(med));
      },
      updateMedicine: (id, patch) => {
        set((s) => ({ medicines: s.medicines.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
        const { id: _i, ...rest } = patch;
        save(supabase.from("medicines").update(rest).eq("id", id));
      },
      deleteMedicine: (id) => {
        set((s) => ({ medicines: s.medicines.filter((m) => m.id !== id) }));
        save(supabase.from("medicines").delete().eq("id", id));
      },

      savePrescription: ({ patientId, visitId, items, followUpDate, notes, isRefill }) => {
        const state = get();
        const patient = state.patients.find((p) => p.id === patientId)!;
        const date = todayISO();

        let vid = visitId;
        if (!vid) {
          const isFirst = !state.visits.some((v) => v.patientId === patientId);
          vid = uid();
          const visit: Visit = {
            id: vid,
            patientId,
            date,
            type: isFirst ? "New" : "Follow-up",
            complaint: state.caseHistories[patientId]?.chiefComplaint ?? "Consultation",
            notes: isRefill ? "Refill of previous prescription" : "Prescription issued",
          };
          set((s) => ({ visits: [visit, ...s.visits] }));
        }
        const newVisit = !visitId ? get().visits.find((v) => v.id === vid)! : null;

        const prescription: Prescription = {
          id: uid(), patientId, visitId: vid, date, items, followUpDate, isRefill: !!isRefill, notes,
        };

        const changedMeds: Medicine[] = [];
        const medicines = get().medicines.map((m) => {
          const used = items.filter((i) => i.medicineId === m.id).reduce((s, i) => s + i.quantity, 0);
          if (!used) return m;
          const next = { ...m, stock: Math.max(0, m.stock - used) };
          changedMeds.push(next);
          return next;
        });

        const s = get().settings;
        const priorVisits = get().visits.filter((v) => v.patientId === patientId).length;
        const isNewPatient = priorVisits <= 1;
        const billItems: BillItem[] = [
          isNewPatient
            ? { label: "Consultation Fee", qty: 1, rate: s.consultationFee }
            : { label: "Follow-up Fee", qty: 1, rate: s.followUpFee },
          ...(isNewPatient ? [{ label: "New Registration Fee", qty: 1, rate: s.registrationFee }] : []),
          ...items.map((it) => ({
            label: `${it.medicineName} ${it.potency}`,
            qty: it.quantity,
            rate: get().medicines.find((m) => m.id === it.medicineId)?.price ?? 0,
          })),
        ];
        const bill: Bill = {
          id: uid(),
          invoiceNo: nextInvoice(get().bills),
          patientId,
          prescriptionId: prescription.id,
          date,
          items: billItems,
          status: "Pending",
          paymentMode: null,
          amountReceived: 0,
          readyForPayment: true,
        };

        const followUp: FollowUp | null = followUpDate
          ? {
              id: uid(),
              patientId,
              dueDate: followUpDate,
              reason: state.caseHistories[patientId]?.chiefComplaint ?? `Review for ${patient.name}`,
              status: "Pending",
            }
          : null;

        set({
          prescriptions: [prescription, ...get().prescriptions],
          medicines,
          bills: [bill, ...get().bills],
          followUps: followUp ? [followUp, ...get().followUps] : get().followUps,
        });

        void (async () => {
          const steps: PromiseLike<{ error: { message: string } | null }>[] = [];
          if (newVisit) {
            const r = await supabase.from("visits").insert({
              id: newVisit.id, patient_id: patientId, date, type: newVisit.type,
              complaint: newVisit.complaint, notes: newVisit.notes,
            });
            if (r.error) return save(Promise.resolve(r));
          }
          const pr = await supabase.from("prescriptions").insert({
            id: prescription.id, patient_id: patientId, visit_id: vid, date, items: items as never,
            follow_up_date: followUpDate, is_refill: !!isRefill, notes,
          });
          if (pr.error) return save(Promise.resolve(pr));
          steps.push(supabase.from("bills").insert(fromBill(bill) as never));
          for (const m of changedMeds) steps.push(supabase.from("medicines").update({ stock: m.stock }).eq("id", m.id));
          if (followUp)
            steps.push(
              supabase.from("follow_ups").insert({
                id: followUp.id, patient_id: patientId, due_date: followUp.dueDate,
                reason: followUp.reason, status: followUp.status,
              }),
            );
          steps.forEach(save);
        })();

        return { prescription, bill };
      },

      saveTemplate: (name, items) => {
        const tpl: Template = { id: uid(), name, items: items.map(({ id: _id, ...rest }) => rest) };
        set((s) => ({ templates: [...s.templates, tpl] }));
        save(supabase.from("templates").insert({ id: tpl.id, name, items: tpl.items as never }));
      },

      updateBill: (id, patch) => {
        set((s) => ({ bills: s.bills.map((b) => (b.id === id ? { ...b, ...patch } : b)) }));
        save(supabase.from("bills").update(fromBill(patch) as never).eq("id", id));
      },

      addBillItem: (id, label, qty, rate) => {
        const bill = get().bills.find((b) => b.id === id);
        if (!bill) return;
        const items = [...bill.items, { label, qty, rate }];
        get().updateBill(id, { items });
      },

      createManualBill: (patientId) => {
        const s = get().settings;
        const bill: Bill = {
          id: uid(),
          invoiceNo: nextInvoice(get().bills),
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
        save(supabase.from("bills").insert(fromBill(bill) as never));
        return bill;
      },

      setFollowUpStatus: (id, status) => {
        set((s) => ({ followUps: s.followUps.map((f) => (f.id === id ? { ...f, status } : f)) }));
        save(supabase.from("follow_ups").update({ status }).eq("id", id));
      },

      updateSettings: (patch) => {
        set((s) => ({ settings: { ...s.settings, ...patch } }));
        const map: Record<string, string> = {
          consultationFee: "consultation_fee", followUpFee: "follow_up_fee", registrationFee: "registration_fee",
          lowStockThreshold: "low_stock_threshold", clinicName: "clinic_name", address: "address", phone: "phone",
          doctorName: "doctor_name", logoDataUrl: "logo_data_url",
        };
        const row: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(patch)) if (map[k]) row[map[k]!] = v;
        save(supabase.from("clinic_settings").update(row as never).eq("id", 1));
      },
    }),
    { name: "homeocare-prefs", partialize: (s) => ({ dark: s.dark }) },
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
