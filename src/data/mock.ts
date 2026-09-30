import { addDays, format, subDays } from "date-fns";
import type {
  Bill,
  CaseHistory,
  ClinicSettings,
  FollowUp,
  Medicine,
  Patient,
  Prescription,
  Staff,
  Template,
  Visit,
} from "./types";

const d = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd");
const back = (offset: number) => format(subDays(new Date(), offset), "yyyy-MM-dd");

/* deterministic pseudo-random */
let seed = 42;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = <T>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)]!;
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));

const NAMES: [string, "Male" | "Female"][] = [
  ["Arun Kumar", "Male"],
  ["Lakshmi Narayanan", "Female"],
  ["Priya Ramesh", "Female"],
  ["Karthik Subramanian", "Male"],
  ["Meenakshi Sundaram", "Female"],
  ["Vignesh Raja", "Male"],
  ["Divya Balaji", "Female"],
  ["Suresh Anand", "Male"],
  ["Anitha Krishnan", "Female"],
  ["Rajesh Venkat", "Male"],
  ["Kavitha Murugan", "Female"],
  ["Hari Prasad", "Male"],
  ["Sangeetha Iyer", "Female"],
  ["Mohan Raj", "Male"],
  ["Deepa Shankar", "Female"],
  ["Ganesh Kumaran", "Male"],
  ["Revathi Selvam", "Female"],
  ["Prakash Nadar", "Male"],
  ["Nithya Sridhar", "Female"],
  ["Balaji Chandran", "Male"],
  ["Swetha Manikandan", "Female"],
  ["Santhosh Pillai", "Male"],
  ["Uma Maheswari", "Female"],
  ["Dinesh Gopal", "Male"],
  ["Janani Ravichandran", "Female"],
];

const AREAS = [
  "T. Nagar, Chennai",
  "Adyar, Chennai",
  "Velachery, Chennai",
  "Anna Nagar, Chennai",
  "Mylapore, Chennai",
  "Tambaram, Chennai",
  "Porur, Chennai",
  "Besant Nagar, Chennai",
  "Guindy, Chennai",
  "Perambur, Chennai",
];
const BLOOD = ["A+", "B+", "O+", "AB+", "A-", "O-", "B-"];
const ALLERGIES = ["Penicillin", "Dust", "Pollen", "Lactose", "Sulpha drugs", "Peanuts"];
const OCCUPATIONS = ["Teacher", "Software Engineer", "Homemaker", "Shop Owner", "Accountant", "Student", "Retired", "Driver"];
const COMPLAINTS = [
  "Recurrent migraine",
  "Chronic acidity",
  "Allergic rhinitis",
  "Eczema on forearms",
  "Joint pain in knees",
  "Persistent dry cough",
  "Insomnia and anxiety",
  "Irregular menstrual cycle",
  "Low back pain",
  "Frequent common cold",
];

export const MEDICINES: Medicine[] = [
  ["Arnica Montana", 120, 9], ["Belladonna", 86, 8], ["Nux Vomica", 64, 9],
  ["Pulsatilla", 42, 10], ["Sulphur", 95, 8], ["Calcarea Carbonica", 7, 12],
  ["Lycopodium Clavatum", 55, 11], ["Rhus Toxicodendron", 38, 9],
  ["Bryonia Alba", 6, 9], ["Arsenicum Album", 74, 10], ["Natrum Muriaticum", 61, 8],
  ["Phosphorus", 48, 11], ["Apis Mellifica", 33, 9], ["Chamomilla", 29, 8],
  ["Gelsemium", 41, 10], ["Ignatia Amara", 24, 11], ["Hepar Sulphuris", 4, 12],
  ["Mercurius Solubilis", 52, 10], ["Silicea", 36, 11], ["Thuja Occidentalis", 27, 13],
  ["Sepia Officinalis", 45, 12], ["Carbo Vegetabilis", 31, 9], ["China Officinalis", 22, 10],
  ["Kali Bichromicum", 9, 11], ["Antimonium Crudum", 18, 9], ["Cantharis", 26, 10],
  ["Colocynthis", 34, 9], ["Dulcamara", 21, 9], ["Euphrasia", 8, 8], ["Staphysagria", 30, 12],
].map(([name, stock, price], i) => ({
  id: `med-${i + 1}`,
  name: name as string,
  potencies: ["6C", "30C", "200C", "1M", "Q"].slice(0, 3 + (i % 3)),
  stock: stock as number,
  price: price as number,
}));

export const PATIENTS: Patient[] = NAMES.map(([name, gender], i) => ({
  id: `pat-${i + 1}`,
  regNo: `HH-${String(i + 1).padStart(4, "0")}`,
  name,
  age: int(8, 72),
  gender,
  phone: `9${int(1, 9)}${int(10000000, 99999999)}`.slice(0, 10),
  email: name.toLowerCase().split(" ")[0] + "." + String(i + 1) + "@example.com",
  address: `${int(1, 90)}, ${pick(["Gandhi St", "Bharathi Rd", "Kamaraj Ave", "Lake View St", "Temple St"])}, ${pick(AREAS)}`,
  bloodGroup: pick(BLOOD),
  allergies: rnd() > 0.65 ? [pick(ALLERGIES)] : [],
  occupation: pick(OCCUPATIONS),
  active: rnd() > 0.12,
  registeredOn: back(int(1, 330)),
}));

export const CASE_HISTORIES: Record<string, CaseHistory> = Object.fromEntries(
  PATIENTS.slice(0, 14).map((p, i) => [
    p.id,
    {
      chiefComplaint: COMPLAINTS[i % COMPLAINTS.length]!,
      presentIllness: "Symptoms present for the last several months, gradually increasing in intensity.",
      pastHistory: pick(["Childhood asthma", "Typhoid at age 19", "No significant past illness", "Jaundice in 2018"]),
      familyHistory: pick(["Father — diabetes", "Mother — hypertension", "No family history of note"]),
      diet: pick(["Vegetarian", "Mixed diet", "Prefers spicy food"]),
      sleep: pick(["Disturbed, wakes at 3 AM", "Sound sleep, 7 hours", "Difficulty falling asleep"]),
      thermal: pick(["Hot patient", "Chilly patient", "Ambithermal"]),
      mentals: pick(["Anxious about health", "Irritable, weeps easily", "Reserved, dislikes consolation"]),
      physicalGenerals: "Appetite moderate, thirst for cold water, perspiration on head.",
      better: [pick(["Warm applications", "Rest", "Open air", "Pressure"])],
      worse: [pick(["Cold air", "Evening", "Motion", "After eating"])],
      updatedOn: back(int(5, 90)),
    },
  ]),
);

export const VISITS: Visit[] = [];
export const PRESCRIPTIONS: Prescription[] = [];
export const BILLS: Bill[] = [];
export const FOLLOW_UPS: FollowUp[] = [];

let visitCount = 0;
let presCount = 0;
let billCount = 0;
let fuCount = 0;

PATIENTS.forEach((p, pi) => {
  const n = pi < 15 ? int(2, 3) : 1;
  for (let v = 0; v < n; v++) {
    visitCount++;
    const date = back(int(0, 120));
    const visit: Visit = {
      id: `vis-${visitCount}`,
      patientId: p.id,
      date,
      type: v === 0 ? "New" : "Follow-up",
      complaint: COMPLAINTS[(pi + v) % COMPLAINTS.length]!,
      notes: "Patient reports partial relief since last consultation.",
    };
    VISITS.push(visit);

    presCount++;
    const items = Array.from({ length: int(1, 3) }, (_, k) => {
      const m = MEDICINES[int(0, MEDICINES.length - 1)]!;
      return {
        id: `pi-${presCount}-${k}`,
        medicineId: m.id,
        medicineName: m.name,
        potency: pick(m.potencies),
        dosage: pick(["2 drops", "4 pills", "5 drops"]),
        frequency: pick(["Twice daily", "Thrice daily", "Once at bedtime"]),
        duration: pick(["7 days", "14 days", "1 month"]),
        quantity: int(1, 3),
        instructions: pick(["Before food", "After food", "Avoid coffee & mint"]),
      };
    });
    const followUpDate = rnd() > 0.35 ? d(int(-14, 21)) : null;
    PRESCRIPTIONS.push({
      id: `pre-${presCount}`,
      patientId: p.id,
      visitId: visit.id,
      date,
      items,
      followUpDate,
      isRefill: false,
      notes: "",
    });

    billCount++;
    const status = pick<Bill["status"]>(["Paid", "Paid", "Pending", "Partial"]);
    const billItems = [
      { label: v === 0 ? "Consultation Fee" : "Follow-up Fee", qty: 1, rate: v === 0 ? 400 : 250 },
      ...(v === 0 ? [{ label: "New Registration Fee", qty: 1, rate: 100 }] : []),
      ...items.map((it) => ({
        label: `${it.medicineName} ${it.potency}`,
        qty: it.quantity,
        rate: MEDICINES.find((m) => m.id === it.medicineId)!.price,
      })),
    ];
    const total = billItems.reduce((s, it) => s + it.qty * it.rate, 0);
    BILLS.push({
      id: `bill-${billCount}`,
      invoiceNo: `INV-2026-${String(billCount).padStart(4, "0")}`,
      patientId: p.id,
      prescriptionId: `pre-${presCount}`,
      date,
      items: billItems,
      status,
      paymentMode: status === "Pending" ? null : pick(["Cash", "UPI", "Card"]),
      amountReceived: status === "Paid" ? total : status === "Partial" ? Math.round(total * 0.5) : 0,
      readyForPayment: status !== "Paid",
    });

    if (followUpDate) {
      fuCount++;
      const past = followUpDate < d(0);
      FOLLOW_UPS.push({
        id: `fu-${fuCount}`,
        patientId: p.id,
        dueDate: followUpDate,
        reason: visit.complaint,
        status: past ? pick<FollowUp["status"]>(["Completed", "Missed", "Pending"]) : "Pending",
      });
    }
  }
});

export const STAFF: Staff[] = [
  { id: "stf-1", name: "Dr. Ananya Raghavan", email: "doctor@homeocare.in", role: "doctor", active: true },
  { id: "stf-2", name: "Shalini Prakash", email: "reception@homeocare.in", role: "receptionist", active: true },
  { id: "stf-3", name: "Vimala Devi", email: "vimala@homeocare.in", role: "receptionist", active: true },
];

export const SETTINGS: ClinicSettings = {
  consultationFee: 400,
  followUpFee: 250,
  registrationFee: 100,
  lowStockThreshold: 10,
  clinicName: "HomeoCare Clinic",
  address: "12, Venkatesa Agraharam St, Mylapore, Chennai 600004",
  phone: "+91 44 4567 8900",
  doctorName: "Dr. Ananya Raghavan, BHMS, MD (Hom)",
  logoDataUrl: null,
};

export const TEMPLATES: Template[] = [
  {
    id: "tpl-1",
    name: "Fever",
    items: [
      { medicineId: "med-2", medicineName: "Belladonna", potency: "30C", dosage: "4 pills", frequency: "Thrice daily", duration: "5 days", quantity: 1, instructions: "After food" },
      { medicineId: "med-15", medicineName: "Gelsemium", potency: "200C", dosage: "2 drops", frequency: "Twice daily", duration: "5 days", quantity: 1, instructions: "Before food" },
    ],
  },
  {
    id: "tpl-2",
    name: "Cold & Cough",
    items: [
      { medicineId: "med-29", medicineName: "Euphrasia", potency: "30C", dosage: "4 pills", frequency: "Thrice daily", duration: "7 days", quantity: 1, instructions: "After food" },
      { medicineId: "med-24", medicineName: "Kali Bichromicum", potency: "30C", dosage: "2 drops", frequency: "Twice daily", duration: "7 days", quantity: 1, instructions: "Avoid coffee & mint" },
    ],
  },
  {
    id: "tpl-3",
    name: "Acidity",
    items: [
      { medicineId: "med-3", medicineName: "Nux Vomica", potency: "200C", dosage: "4 pills", frequency: "Once at bedtime", duration: "14 days", quantity: 1, instructions: "Before sleep" },
      { medicineId: "med-22", medicineName: "Carbo Vegetabilis", potency: "30C", dosage: "2 drops", frequency: "Twice daily", duration: "14 days", quantity: 1, instructions: "After food" },
    ],
  },
];
