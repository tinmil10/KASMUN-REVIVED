/* The application forms.
 *
 * Question sets carried over from the previous summit's build, with the
 * conference renamed. Two deliberate changes:
 *
 *  - Volunteer is the admin set with the wording moved across to volunteering,
 *    rather than a form that asks a volunteer to describe an admin's duties.
 *  - The booth form's opening blurb no longer claims to be the first free
 *    summit for delegates in KSA. That was the other conference's claim to
 *    make; it is left to the board to write its own.
 *
 * Only the booth form is bilingual (qAr / secAr / noteAr), which is where the
 * Arabic is actually needed — the applicants are local businesses.
 */

export const ROLES = ["delegate", "chair", "admin", "volunteer", "media", "booth"] as const;
export type Role = (typeof ROLES)[number];

export type QType = "text" | "textarea" | "select" | "file" | "committees";

export type Question = {
  id: string;
  q: string;
  qAr?: string;
  type: QType;
  options?: string[];
  accept?: "image" | "doc";
  hint?: string;
  req?: boolean;
};

export type Section = {
  sec: string;
  secAr?: string;
  note?: string;
  noteAr?: string;
};

export type FormItem = Section | Question;

export function isSection(i: FormItem): i is Section {
  return typeof (i as Section).sec === "string";
}

export function isQuestion(i: FormItem): i is Question {
  return typeof (i as Question).id === "string";
}

export const ROLE_INFO: Record<Role, { label: string; blurb: string; bilingual?: boolean; pays: boolean }> = {
  delegate:  { label: "Delegate",  blurb: "Represent a nation in committee.",            pays: true  },
  chair:     { label: "Chair",     blurb: "Lead a committee from the dais.",             pays: true  },
  admin:     { label: "Admin",     blurb: "Run the floor and the door.",                 pays: true  },
  volunteer: { label: "Volunteer", blurb: "Keep the summit standing, day of.",           pays: false },
  media:     { label: "Media",     blurb: "Capture the summit — photo, video, press.",   pays: true  },
  booth:     { label: "F&B Booth", blurb: "Bring your brand booth — renting is free.",   pays: false, bilingual: true },
};

/* Per-role prefix inside a reference code: KAS-DEL-7F3K2 */
export const CODE_PREFIX: Record<Role, string> = {
  delegate: "KAS-DEL",
  chair: "KAS-CHR",
  admin: "KAS-ADM",
  volunteer: "KAS-VOL",
  media: "KAS-MED",
  booth: "KAS-BTH",
};

const GENDER = ["Male", "Female", "Prefer not to say"];
const GRADE = ["7", "8", "9", "10", "11", "12", "University", "Other"];

const delegate: FormItem[] = [
  { sec: "Personal info" },
  { id: "name",   q: "Full name", type: "text", req: true },
  { id: "gender", q: "Gender", type: "select", options: GENDER, req: true },
  { id: "age",    q: "Age", type: "text", req: true },
  { id: "grade",  q: "Grade level", type: "select", options: GRADE, req: true },
  { id: "school", q: "School name", type: "text", req: true },
  { id: "email",  q: "Email", type: "text", req: true },
  { id: "phone",  q: "Phone number", type: "text", req: true },

  { sec: "Experience" },
  { id: "exp", q: "Provide all your previous summit experiences in this format — Summit Name / Committee / Award (if you received any). If you're a first timer, leave this blank.", type: "textarea" },
  { id: "expproof", q: "Proof of experience (optional for first-timers)", type: "file", accept: "doc", hint: "Certificate, award or letter — a PDF or a photo of it." },

  { sec: "Preference" },
  { id: "compref", q: "What committees would you want to be a part of?", type: "committees", req: true },
  { id: "comwhy",  q: "Why those specific committees?", type: "textarea", req: true },

  { sec: "Background" },
  { id: "motivation", q: "What motivated you to attend KASMUN REVIVED?", type: "textarea", req: true },
  { id: "skills", q: "What skills make you stand out as a delegate?", type: "textarea", req: true },
  { id: "threewords", q: "In three words, how would you describe yourself?", type: "text", req: true },
  { id: "winner", q: "How would you describe the person who wins every debate?", type: "textarea", req: true },
  { id: "bestdel", q: "What do you believe you need in order to win the Best Delegate award?", type: "textarea", req: true },
  { id: "heard", q: "How did you hear about KASMUN REVIVED?", type: "text", req: true },
  { id: "conflict", q: "If a disagreement or conflict arises with another delegate during a committee session, how would you handle it?", type: "textarea", req: true },
  { id: "unite", q: "What, in your opinion, is the number one method to unite a committee under one solution?", type: "textarea", req: true },

  { sec: "Miscellaneous" },
  { id: "access", q: "Do you have any accessibility / special needs? If so, please provide them.", type: "textarea", req: true },
  { id: "dietary", q: "Do you have any dietary restrictions or allergies? If so, please provide them.", type: "textarea", req: true },
  { id: "emerg", q: "Emergency contact name & number", type: "text", req: true },

  { sec: "Photo" },
  { id: "photo", q: "Your photo (for your badge)", type: "file", accept: "image", hint: "Clear, front-facing works best", req: true },
];

const chair: FormItem[] = [
  { sec: "Personal info" },
  { id: "name",   q: "Full name", type: "text", req: true },
  { id: "gender", q: "Gender", type: "select", options: GENDER, req: true },
  { id: "age",    q: "Age", type: "text", req: true },
  { id: "grade",  q: "Grade level", type: "select", options: GRADE, req: true },
  { id: "school", q: "School name", type: "text", req: true },
  { id: "email",  q: "Email", type: "text", req: true },
  { id: "phone",  q: "Phone number", type: "text", req: true },

  { sec: "Experience" },
  { id: "why", q: "Why do you want to be a Chair?", type: "textarea", req: true },
  { id: "skills", q: "What relevant skills do you bring to the role of Chair?", type: "textarea", req: true },
  { id: "exp", q: "Provide all your previous summit experiences in this format — Summit Name / Committee / Award (if you received any)", type: "textarea", req: true },
  { id: "expproof", q: "Proof of experience", type: "file", accept: "doc", hint: "Certificate, award or letter — a PDF or a photo of it.", req: true },

  { sec: "Preference" },
  { id: "compref", q: "What committees would you want to be a part of?", type: "committees", req: true },
  { id: "comwhy",  q: "Why those specific committees?", type: "textarea", req: true },

  { sec: "Situational questions" },
  { id: "dominate", q: "A delegate dominates discussion and others can barely speak — how would you handle such a situation?", type: "textarea", req: true },
  { id: "decorum", q: "A delegate continues to break decorum after multiple warnings — what would you do next?", type: "textarea", req: true },
  { id: "stall", q: "Debate stalls in your committee — what is the next step you would take to restart it?", type: "textarea", req: true },

  { sec: "Reflection" },
  { id: "respon", q: "What is the most important responsibility for a chair?", type: "textarea", req: true },
  { id: "memorable", q: "What, in your opinion, makes a successful and memorable committee?", type: "textarea", req: true },
  { id: "unite", q: "What, in your opinion, is the number one method to unite a committee under one solution?", type: "textarea", req: true },

  { sec: "Miscellaneous" },
  { id: "access", q: "Do you have any accessibility / special needs? If so, please provide them.", type: "textarea", req: true },
  { id: "dietary", q: "Do you have any dietary restrictions or allergies? If so, please provide them.", type: "textarea", req: true },
  { id: "emerg", q: "Emergency contact name & number", type: "text", req: true },

  { sec: "Final question" },
  { id: "anything", q: "Is there anything else you would like the Executive Board to know about you?", type: "textarea", req: true },

  { sec: "Photo" },
  { id: "photo", q: "Your photo (for your badge)", type: "file", accept: "image", req: true },
];

const admin: FormItem[] = [
  { sec: "Personal info" },
  { id: "name",   q: "Full name",   type: "text", req: true },
  { id: "gender", q: "Gender",      type: "select", options: GENDER, req: true },
  { id: "age",    q: "Age",         type: "text", req: true },
  { id: "school", q: "School name", type: "text", req: true },
  { id: "email",  q: "Email",       type: "text", req: true },
  { id: "phone",  q: "Phone number", type: "text", req: true },
  { id: "avail",  q: "Are you capable of attending the two days of the summit plus the training day?", type: "select", options: ["Yes, all three days", "Partially", "No"], req: true },

  { sec: "Experience" },
  { id: "exp",      q: "List your past conferences and proof of attendance", type: "textarea", req: true },
  { id: "expproof", q: "Proof of attendance", type: "file", accept: "doc", hint: "A PDF or a photo of it.", req: true },

  { sec: "Background" },
  { id: "reasons",  q: "What are your reasons for applying as an admin at KASMUN REVIVED?", type: "textarea", req: true },
  { id: "why",      q: "Why should we pick you over other candidates?", type: "textarea", req: true },
  { id: "duties",   q: "List the duties and responsibilities of an admin", type: "textarea", req: true },
  { id: "disturb",  q: "If a group of delegates were causing a disturbance in the hall, what would you do to handle that situation?", type: "textarea", req: true },

  { sec: "Miscellaneous" },
  { id: "access",   q: "Any accessibility / special needs?", type: "textarea", req: true },
  { id: "dietary",  q: "Any dietary restrictions or allergies?", type: "textarea", req: true },
  { id: "emerg",    q: "Emergency contact name & number", type: "text", req: true },

  { sec: "Photo" },
  { id: "photo",    q: "Your photo (for your badge)", type: "file", accept: "image", req: true },
];

/* The admin set, moved across to volunteering. */
const volunteer: FormItem[] = [
  { sec: "Personal info" },
  { id: "name",   q: "Full name",   type: "text", req: true },
  { id: "gender", q: "Gender",      type: "select", options: GENDER, req: true },
  { id: "age",    q: "Age",         type: "text", req: true },
  { id: "school", q: "School name", type: "text", req: true },
  { id: "email",  q: "Email",       type: "text", req: true },
  { id: "phone",  q: "Phone number", type: "text", req: true },
  { id: "avail",  q: "Are you capable of attending the two days of the summit plus the training day?", type: "select", options: ["Yes, all three days", "Partially", "No"], req: true },

  { sec: "Experience" },
  { id: "exp",      q: "List any past conferences, events or volunteering you have taken part in, and proof where you have it", type: "textarea", req: true },
  { id: "expproof", q: "Proof of attendance (optional if this is your first time)", type: "file", accept: "doc", hint: "A PDF or a photo of it." },

  { sec: "Background" },
  { id: "reasons",  q: "What are your reasons for applying as a volunteer at KASMUN REVIVED?", type: "textarea", req: true },
  { id: "why",      q: "Why should we pick you over other candidates?", type: "textarea", req: true },
  { id: "duties",   q: "List the duties and responsibilities of a volunteer", type: "textarea", req: true },
  { id: "disturb",  q: "If a group of delegates were causing a disturbance in the hall, what would you do to handle that situation?", type: "textarea", req: true },

  { sec: "Miscellaneous" },
  { id: "access",   q: "Any accessibility / special needs?", type: "textarea", req: true },
  { id: "dietary",  q: "Any dietary restrictions or allergies?", type: "textarea", req: true },
  { id: "emerg",    q: "Emergency contact name & number", type: "text", req: true },

  { sec: "Photo" },
  { id: "photo",    q: "Your photo (for your badge)", type: "file", accept: "image", req: true },
];

const media: FormItem[] = [
  { sec: "Personal info" },
  { id: "name",   q: "Full name",   type: "text", req: true },
  { id: "gender", q: "Gender",      type: "select", options: GENDER, req: true },
  { id: "age",    q: "Age",         type: "text", req: true },
  { id: "school", q: "School name", type: "text", req: true },
  { id: "email",  q: "Email",       type: "text", req: true },
  { id: "phone",  q: "Phone number", type: "text", req: true },
  { id: "avail",  q: "Can you attend both summit days?", type: "select", options: ["Yes", "Partially", "No"], req: true },

  { sec: "Craft" },
  { id: "focus",  q: "What's your focus?", type: "select", options: ["Photography", "Videography", "Graphic design", "Writing / press", "Mixed"], req: true },
  { id: "exp",    q: "Describe your media experience", type: "textarea", req: true },
  { id: "portfolio", q: "Portfolio link (Instagram, Behance, drive, etc.)", type: "text", req: true },
  { id: "proof",  q: "Sample of your work", type: "file", accept: "doc", hint: "A PDF, or photos of your work.", req: true },

  { sec: "Background" },
  { id: "why",    q: "Why do you want to cover KASMUN REVIVED?", type: "textarea", req: true },
  { id: "gear",   q: "What gear do you bring (camera, lenses, editing tools)?", type: "text", req: true },

  { sec: "Miscellaneous" },
  { id: "access", q: "Any accessibility / special needs?", type: "textarea", req: true },
  { id: "dietary", q: "Any dietary restrictions or allergies?", type: "textarea", req: true },
  { id: "emerg",  q: "Emergency contact name & number", type: "text", req: true },

  { sec: "Photo" },
  { id: "photo",  q: "Your photo (for your pass)", type: "file", accept: "image", req: true },
];

const booth: FormItem[] = [
  {
    sec: "Event overview & instructions",
    secAr: "نبذة عن الفعالية والتعليمات",
    note: "We invite local F&B brands, restaurants, cafés, food businesses and student-led culinary projects to bring their own booth to KASMUN REVIVED. Renting the space is FREE. Please fill out this form to apply. Submitting does not guarantee a spot until your registration is confirmed by our team.",
    noteAr: "ندعو العلامات التجارية المحلية في قطاع المطاعم والمشروبات، والمقاهي، والمشاريع الغذائية، والمشاريع التي يقودها الطلاب لإحضار كشكهم الخاص إلى KASMUN REVIVED. تأجير المساحة مجاني بالكامل. يرجى تعبئة النموذج للتقدم. لا يضمن الإرسال الحصول على مكان حتى يتم تأكيد التسجيل من قِبل فريقنا.",
  },

  { sec: "Brand / project & representative information", secAr: "معلومات العلامة التجارية / المشروع وممثلها" },
  { id: "brand", q: "Brand / business / project name", qAr: "اسم العلامة التجارية / النشاط التجاري / المشروع", type: "text", req: true },
  {
    id: "btype", q: "Business / project type", qAr: "نوع النشاط التجاري / المشروع", type: "select", req: true,
    options: [
      "Local F&B brand / restaurant / cafe — علامة تجارية محلية / مطعم / مقهى",
      "Food & beverage business — مشروع في قطاع المطاعم والمشروبات",
      "Student-led initiative / university project — مبادرة يقودها الطلاب / مشروع جامعي",
      "Home-based food business — مشروع غذائي منزلي",
      "Other — أخرى",
    ],
  },
  { id: "name",   q: "Contact person name", qAr: "اسم الشخص المسؤول للتواصل", type: "text", req: true },
  { id: "title",  q: "Official job title / role / student ID", qAr: "المسمى الوظيفي الرسمي / الدور / معلومات الرقم الجامعي", type: "text", req: true },
  { id: "email",  q: "Email address", qAr: "عنوان البريد الإلكتروني", type: "text", req: true },
  { id: "phone",  q: "Phone number", qAr: "رقم الهاتف", type: "text", req: true },
  { id: "social", q: "Social media handles / website (Instagram, website link, etc.)", qAr: "حسابات التواصل الاجتماعي الرسمية / الموقع الإلكتروني", type: "text", req: true },

  { sec: "Culinary profile & menu", secAr: "الملف الغذائي وقائمة الطعام" },
  {
    id: "concept", q: "What type of F&B concept do you offer?", qAr: "ما نوع مفهوم المطاعم والمشروبات الذي تقدمونه؟", type: "select", req: true,
    options: [
      "Specialty coffee & beverages — القهوة المختصة والمشروبات",
      "Bakery, pastries & desserts — المخبوزات والمعجنات والحلويات",
      "Healthy eating / salads & bowls — الأطعمة الصحية / السلطات والأطباق",
      "Street food / fast casual — أطعمة الشوارع / الوجبات السريعة",
      "Gourmet / artisan snacks — الوجبات الخفيفة الفاخرة / الحرفية",
      "Other (please specify below) — أخرى (يرجى التحديد أدناه)",
    ],
  },
  { id: "menu",     q: "Brief description of your menu and signature items", qAr: "وصف مختصر لقائمة الطعام والأصناف المميزة لديكم", type: "textarea", req: true },
  { id: "menulink", q: "Menu & pricing link (PDF, Google Drive or Instagram menu highlight)", qAr: "رابط قائمة الطعام والأسعار (ملف PDF أو Google Drive أو أبرز قصص إنستغرام)", type: "text", req: true },
  {
    id: "sfda", q: "Do you hold a valid SFDA or local municipality health certification?", qAr: "هل تحملون شهادة صحية سارية من الهيئة العامة للغذاء والدواء أو من البلدية المحلية؟", type: "select",
    options: [
      "Yes, fully licensed — نعم، مرخّص بالكامل",
      "Not applicable (student-led / homemade initiative) — لا ينطبق (مبادرة طلابية / مشروع منزلي)",
    ],
  },

  { sec: "Booth specifications & F&B logistics", secAr: "مواصفات الكشك والخدمات اللوجستية" },
  {
    id: "boothsize", q: "Approximate size of the booth setup you are bringing", qAr: "الحجم التقريبي لتجهيزات الكشك التي ستحضرونها", type: "select", req: true,
    options: [
      "Small — up to 2 × 2 m — صغير (حتى 2 × 2 متر)",
      "Medium — up to 3 × 3 m — متوسط (حتى 3 × 3 أمتار)",
      "Large — up to 4 × 4 m or custom — كبير (حتى 4 × 4 أمتار أو حسب الطلب)",
    ],
  },
  { id: "power", q: "Do you require electricity access for your equipment?", qAr: "هل تحتاجون إلى مصدر كهرباء لتشغيل معداتكم؟", type: "select", req: true, options: ["Yes — نعم", "No — لا"] },
  { id: "equip", q: "Electrical & equipment details — list heavy equipment (espresso machines, refrigerators, warmers, etc.) and their power requirements", qAr: "تفاصيل الكهرباء والمعدات — يرجى ذكر المعدات الثقيلة (آلات الإسبريسو، الثلاجات، أجهزة التدفئة…) ومتطلبات الطاقة الخاصة بها", type: "textarea", req: true },
  { id: "water", q: "Water supply or drainage requirements (if applicable)", qAr: "متطلبات إمدادات المياه أو تصريفها (إن وجدت)", type: "text" },
  { id: "waste", q: "Waste disposal plan — how will you handle waste and oil management during the event?", qAr: "خطة التخلص من النفايات — كيف ستتعاملون مع النفايات والزيوت خلال الفعالية؟", type: "textarea", req: true },

  {
    sec: "Terms, conditions & agreement",
    secAr: "الشروط والأحكام والموافقة",
    note: "(1) We agree to comply with all KASMUN REVIVED safety, hygiene and operational guidelines. (2) We understand that our brand / business / project is responsible for bringing and setting up our own physical booth structure and equipment. (3) We acknowledge that booth placement and final approval are subject to allocation by the Finance & Sponsorship Department of KASMUN REVIVED.",
    noteAr: "(١) نوافق على الالتزام بجميع إرشادات KASMUN REVIVED المتعلقة بالسلامة والنظافة والتشغيل. (٢) نقرّ بأن علامتنا التجارية / نشاطنا التجاري / مشروعنا مسؤول عن إحضار وتجهيز وتركيب هيكل الكشك والمعدات الخاصة به. (٣) نقرّ بأن تحديد موقع الكشك والموافقة النهائية عليه يخضعان للتخصيص والموافقة من قِبل إدارة المالية والرعاية في KASMUN REVIVED.",
  },
  { id: "agree_safety", q: "Do you agree to the safety, hygiene and operational guidelines above?", qAr: "هل توافقون على إرشادات السلامة والنظافة والتشغيل أعلاه؟", type: "select", req: true, options: ["Yes, we agree — نعم، نوافق"] },
  { id: "agree_bring",  q: "Do you confirm you will bring and set up your own booth structure and equipment?", qAr: "هل تؤكدون إحضار وتركيب هيكل الكشك والمعدات الخاصة بكم؟", type: "select", req: true, options: ["Yes, we confirm — نعم، نؤكد"] },
  { id: "agree_alloc",  q: "Do you acknowledge that booth placement and final approval are subject to the Finance & Sponsorship Department?", qAr: "هل تقرّون بأن موقع الكشك والموافقة النهائية يخضعان لإدارة المالية والرعاية؟", type: "select", req: true, options: ["Yes, we acknowledge — نعم، نقرّ"] },
  { id: "signature",    q: "Digital signature — type the full name of the person confirming above", qAr: "التوقيع الإلكتروني — اكتب الاسم الكامل للشخص المؤكد أعلاه", type: "text", req: true },
];

export const FORMS: Record<Role, FormItem[]> = { delegate, chair, admin, volunteer, media, booth };

export function questionsOf(role: Role): Question[] {
  return FORMS[role].filter(isQuestion);
}

export function questionById(role: Role, id: string): Question | undefined {
  return questionsOf(role).find((q) => q.id === id);
}

export const MAX_FILES_PER_QUESTION = 5;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

export const ACCEPT_MIME: Record<"image" | "doc", string[]> = {
  image: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
  doc: ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
};
