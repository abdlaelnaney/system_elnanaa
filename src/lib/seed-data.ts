/** بيانات مكتبات الأغذية والتمارين الأولية */

/** [الاسم، التصنيف، سعرات، بروتين، كربوهيدرات، دهون] — لكل 100 جرام */
export type FoodSeed = [string, string, number, number, number, number];

export const FOOD_SEED: FoodSeed[] = [
  // ===== بروتين =====
  ["صدر دجاج مشوي", "بروتين", 165, 31, 0, 3.6],
  ["صدر دجاج مسلوق", "بروتين", 150, 30, 0, 3],
  ["دجاج مفروم", "بروتين", 172, 26, 0, 8],
  ["فخذ دجاج بالجلد", "بروتين", 209, 26, 0, 11],
  ["شيش طاووق", "بروتين", 160, 25, 1, 6],
  ["صدور رومي (تركي)", "بروتين", 135, 29, 0, 1],
  ["لحم بقري مفروم 90%", "بروتين", 176, 20, 0, 10],
  ["لحم بقري مفروم 80%", "بروتين", 254, 17, 0, 20],
  ["ستيك لحم", "بروتين", 271, 25, 0, 19],
  ["كباب لحم مشوي", "بروتين", 240, 22, 2, 16],
  ["كفتة مشوية", "بروتين", 220, 20, 3, 14],
  ["لحم غنم", "بروتين", 294, 25, 0, 21],
  ["كبدة بلدي", "بروتين", 175, 26, 5, 5],
  ["سمك بلطي مشوي", "بروتين", 128, 26, 0, 2.7],
  ["سمك سلمون", "بروتين", 208, 20, 0, 13],
  ["سمك ماكريل", "بروتين", 205, 19, 0, 14],
  ["تونة معلبة بالماء", "بروتين", 116, 26, 0, 1],
  ["تونة معلبة بالزيت", "بروتين", 198, 29, 0, 8],
  ["جمبري (روبيان)", "بروتين", 99, 24, 0.2, 0.3],
  ["بيض مسلوق", "بروتين", 155, 13, 1.1, 11],
  ["بياض بيض", "بروتين", 52, 11, 0.7, 0.2],
  ["واي بروتين (مسحوق)", "بروتين", 380, 78, 7, 5],
  ["أيزوليت بروتين", "بروتين", 370, 88, 3, 2],
  ["بروتين نباتي", "بروتين", 370, 75, 10, 5],
  ["برجر لحم", "بروتين", 250, 17, 8, 17],
  ["سوسيس (نقانق)", "بروتين", 300, 12, 2, 27],
  ["فول مدمس", "بروتين", 110, 7.6, 19, 0.5],
  ["عدس مطبوخ", "بروتين", 116, 9, 20, 0.4],
  ["حمص مطبوخ", "بروتين", 164, 8.9, 27, 2.6],
  ["توفو", "بروتين", 76, 8, 1.9, 4.8],
  ["جبنة قريش", "بروتين", 98, 11, 3.4, 4.3],

  // ===== كربوهيدرات =====
  ["أرز أبيض مطبوخ", "كربوهيدرات", 130, 2.7, 28, 0.3],
  ["أرز بسمتي مطبوخ", "كربوهيدرات", 121, 3, 25, 0.4],
  ["أرز بني مطبوخ", "كربوهيدرات", 123, 2.7, 26, 1],
  ["مكرونة مطبوخة", "كربوهيدرات", 158, 5.8, 31, 0.9],
  ["مكرونة أسمر مطبوخة", "كربوهيدرات", 124, 5, 27, 0.5],
  ["شعرية مطبوخة", "كربوهيدرات", 138, 4.5, 28, 1],
  ["عيش بلدي", "كربوهيدرات", 250, 8, 50, 1.3],
  ["عيش توست أبيض", "كربوهيدرات", 265, 9, 49, 3.2],
  ["عيش أسمر (توست)", "كربوهيدرات", 247, 13, 41, 3.4],
  ["شوفان (جاف)", "كربوهيدرات", 389, 16.9, 66, 6.9],
  ["كورن فليكس", "كربوهيدرات", 357, 7.5, 84, 0.4],
  ["بطاطس مسلوقة", "كربوهيدرات", 87, 1.9, 20, 0.1],
  ["بطاطس مشوية", "كربوهيدرات", 93, 2.5, 21, 0.1],
  ["بطاطس محمرة", "كربوهيدرات", 312, 3.4, 41, 15],
  ["بطاطا حلوة مشوية", "كربوهيدرات", 90, 2, 21, 0.2],
  ["كوسكوس مطبوخ", "كربوهيدرات", 112, 3.8, 23, 0.2],
  ["برغل مطبوخ", "كربوهيدرات", 83, 3.1, 19, 0.2],
  ["كينوا مطبوخة", "كربوهيدرات", 120, 4.4, 21, 1.9],
  ["ذرة مسلوقة", "كربوهيدرات", 96, 3.4, 21, 1.5],
  ["فريك مطبوخ", "كربوهيدرات", 110, 4, 22, 1],

  // ===== دهون ومكسرات =====
  ["زيت زيتون", "دهون ومكسرات", 884, 0, 0, 100],
  ["زيت دوار الشمس", "دهون ومكسرات", 884, 0, 0, 100],
  ["زبدة", "دهون ومكسرات", 717, 0.9, 0.1, 81],
  ["زبدة الفول السوداني", "دهون ومكسرات", 588, 25, 20, 50],
  ["فول سوداني", "دهون ومكسرات", 567, 26, 16, 49],
  ["لوز", "دهون ومكسرات", 579, 21, 22, 50],
  ["عين جمل (والج)", "دهون ومكسرات", 654, 15, 14, 65],
  ["كاجو", "دهون ومكسرات", 553, 18, 30, 44],
  ["بندق", "دهون ومكسرات", 628, 15, 17, 61],
  ["بذر عباد الشمس", "دهون ومكسرات", 584, 21, 20, 51],
  ["أفوكادو", "دهون ومكسرات", 160, 2, 9, 15],
  ["زيتون", "دهون ومكسرات", 115, 0.8, 6, 11],

  // ===== خضار =====
  ["بروكلي مطبوخ", "خضار", 35, 2.4, 7, 0.4],
  ["سبانخ مطبوخة", "خضار", 23, 2.9, 3.6, 0.4],
  ["خيار", "خضار", 15, 0.7, 3.6, 0.1],
  ["طماطم", "خضار", 18, 0.9, 3.9, 0.2],
  ["جزر", "خضار", 41, 0.9, 10, 0.2],
  ["فلفل رومي", "خضار", 31, 1, 6, 0.3],
  ["خس", "خضار", 15, 1.4, 2.9, 0.2],
  ["ملفوف (كرنب)", "خضار", 25, 1.3, 6, 0.1],
  ["كوسة", "خضار", 17, 1.2, 3.1, 0.3],
  ["باذنجان", "خضار", 25, 1, 6, 0.1],
  ["بصل", "خضار", 40, 1.1, 9.3, 0.1],
  ["مشروم (فطر)", "خضار", 22, 3.1, 3.3, 0.3],
  ["فاصوليا خضراء", "خضار", 31, 1.8, 7, 0.2],
  ["سلطة خضراء (بدون صوص)", "خضار", 20, 1, 4, 0.1],

  // ===== فواكه =====
  ["تفاح", "فواكه", 52, 0.3, 14, 0.2],
  ["موز", "فواكه", 89, 1.1, 23, 0.3],
  ["برتقال", "فواكه", 47, 0.9, 12, 0.1],
  ["تمر (بلح)", "فواكه", 282, 2.5, 75, 0.4],
  ["عنب", "فواكه", 69, 0.7, 18, 0.2],
  ["بطيخ", "فواكه", 30, 0.6, 8, 0.2],
  ["مانجو", "فواكه", 60, 0.8, 15, 0.4],
  ["فراولة", "فواكه", 32, 0.7, 7.7, 0.3],
  ["جوافة", "فواكه", 68, 2.6, 14, 1],
  ["كمثرى (بسباس)", "فواكه", 57, 0.4, 15, 0.1],
  ["أناناس", "فواكه", 50, 0.5, 13, 0.1],

  // ===== ألبان =====
  ["حليب كامل الدسم", "ألبان", 61, 3.2, 4.8, 3.3],
  ["حليب خالي الدسم", "ألبان", 34, 3.4, 5, 0.2],
  ["زبادي كامل الدسم", "ألبان", 61, 3.5, 4.7, 3.3],
  ["زبادي يوناني سادة", "ألبان", 59, 10, 3.6, 0.4],
  ["لبن رايب", "ألبان", 42, 3.4, 5, 1],
  ["جبنة بيضاء", "ألبان", 260, 14, 3, 21],
  ["جبنة رومي", "ألبان", 380, 25, 2, 30],
  ["جبنة موزاريلا", "ألبان", 280, 22, 2.2, 17],
  ["جبنة كريمي", "ألبان", 342, 6, 4, 34],
  ["جبنة حلوم", "ألبان", 330, 25, 2, 25],

  // ===== أخرى =====
  ["عسل نحل", "أخرى", 304, 0.3, 82, 0],
  ["سكر أبيض", "أخرى", 387, 0, 100, 0],
  ["شوكولاتة داكنة", "أخرى", 546, 5, 61, 31],
  ["شوكولاتة باللبن", "أخرى", 535, 7.6, 59, 30],
  ["بسكويت", "أخرى", 480, 6, 65, 22],
  ["آيس كريم", "أخرى", 207, 3.5, 24, 11],
  ["كاتشب", "أخرى", 101, 1, 25, 0.1],
  ["مايونيز", "أخرى", 680, 1, 0.6, 75],
  ["طحينة", "أخرى", 595, 17, 21, 54],
  ["حمص بالطحينة", "أخرى", 250, 8, 20, 16],
  ["شوربة عدس", "أخرى", 66, 4.5, 11, 1],
  ["عصير برتقال", "أخرى", 45, 0.7, 10, 0.2],
  ["مشروب غازي (كولا)", "أخرى", 42, 0, 10.6, 0],
  ["قهوة سادة", "أخرى", 2, 0.1, 0, 0],
  ["ماء", "أخرى", 0, 0, 0, 0],
];

/** [الاسم، مجموعة العضلات] */
export type ExerciseSeed = [string, string];

/* ================== توسعة مكتبة الأطعمة (V2) ================== */
export interface FoodExtra {
  name: string;
  nameEn: string;
  category: string;
  kcal: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  state: string; // نيئ | مطبوخ | مصفّى
  notes?: string;
}

/** أصناف مصرية وعربية ورياضية إضافية — لكل 100 جم (nm = نيئ، mp = مطبوخ) */
export const FOOD_SEED_EXTRA: FoodExtra[] = [
  // لحوم ودواجن وأسماك
  { name: "صدر ديك رومي", nameEn: "Turkey Breast", category: "بروتين", kcal: 104, protein: 22, carbs: 0, fats: 1, fiber: 0, state: "مطبوخ" },
  { name: "سمك بوري مشوي", nameEn: "Sea Bass Grilled", category: "بروتين", kcal: 124, protein: 24, carbs: 0, fats: 2.6, fiber: 0, state: "مطبوخ" },
  { name: "سمك قشر بياض", nameEn: "Nile Perch", category: "بروتين", kcal: 100, protein: 22, carbs: 0, fats: 1.2, fiber: 0, state: "مطبوخ" },
  { name: "سجق بلدي", nameEn: "Egyptian Sujuk", category: "بروتين", kcal: 320, protein: 15, carbs: 1, fats: 28, fiber: 0, state: "نيئ", notes: "يُطهى بالكامل قبل الأكل" },
  // بقوليات
  { name: "فاصوليا بيضاء مطبوخة", nameEn: "White Beans", category: "بروتين", kcal: 139, protein: 9.7, carbs: 25, fats: 0.4, fiber: 6.3, state: "مطبوخ" },
  { name: "فاصوليا حمراء مطبوخة", nameEn: "Red Kidney Beans", category: "بروتين", kcal: 127, protein: 8.7, carbs: 22.8, fats: 0.5, fiber: 6.4, state: "مطبوخ" },
  { name: "لوبيا بلدي مطبوخة", nameEn: "Black-eyed Peas", category: "بروتين", kcal: 116, protein: 7.7, carbs: 21, fats: 0.5, fiber: 6, state: "مطبوخ" },
  { name: "إدامame (فول الصويا الأخضر)", nameEn: "Edamame", category: "بروتين", kcal: 122, protein: 11, carbs: 9, fats: 5, fiber: 5, state: "مطبوخ" },
  // كربوهيدرات
  { name: "أرز برياني/كابسه", nameEn: "Kabsa Rice", category: "كربوهيدرات", kcal: 165, protein: 3.5, carbs: 32, fats: 2, fiber: 0.8, state: "مطبوخ" },
  { name: "عيش فينو", nameEn: "Fino Bread", category: "كربوهيدرات", kcal: 270, protein: 8, carbs: 52, fats: 2.5, fiber: 2.5, state: "مطبوخ" },
  { name: "بقسماط", nameEn: "Rusks", category: "كربوهيدرات", kcal: 392, protein: 11, carbs: 72, fats: 6, fiber: 4, state: "نيئ" },
  { name: "رقاق مصري", nameEn: "Egyptian Raqaq", category: "كربوهيدرات", kcal: 350, protein: 9, carbs: 74, fats: 1.5, fiber: 2.5, state: "نيئ" },
  { name: "بطاطا حلوة نيئة", nameEn: "Sweet Potato Raw", category: "كربوهيدرات", kcal: 86, protein: 1.6, carbs: 20, fats: 0.1, fiber: 3, state: "نيئ" },
  // ألبان
  { name: "حليب سادة قليل الدسم", nameEn: "Low-fat Milk", category: "ألبان", kcal: 42, protein: 3.4, carbs: 5, fats: 1, fiber: 0, state: "نيئ" },
  { name: "جبنة بارميزان", nameEn: "Parmesan", category: "ألبان", kcal: 431, protein: 38, carbs: 4.1, fats: 29, fiber: 0, state: "نيئ" },
  { name: "جبنة فيتا", nameEn: "Feta Cheese", category: "ألبان", kcal: 264, protein: 14, carbs: 4.1, fats: 21, fiber: 0, state: "نيئ" },
  // فاكهة
  { name: "ماندورا (برتقال صغير)", nameEn: "Mandarin", category: "فواكه", kcal: 44, protein: 0.8, carbs: 11, fats: 0.2, fiber: 1.8, state: "نيئ" },
  { name: "تين أخضر", nameEn: "Green Figs", category: "فواكه", kcal: 74, protein: 0.8, carbs: 19, fats: 0.3, fiber: 2.9, state: "نيئ" },
  { name: "رمان", nameEn: "Pomegranate", category: "فواكه", kcal: 83, protein: 1.7, carbs: 19, fats: 1.2, fiber: 4, state: "نيئ" },
  // دهون صحية
  { name: "بذور الشيا", nameEn: "Chia Seeds", category: "دهون ومكسرات", kcal: 486, protein: 17, carbs: 42, fats: 31, fiber: 34, state: "نيئ" },
  { name: "بذور الكتان المطحونة", nameEn: "Ground Flaxseed", category: "دهون ومكسرات", kcal: 534, protein: 18, carbs: 29, fats: 42, fiber: 27, state: "نيئ" },
  { name: "زيت جوز الهند", nameEn: "Coconut Oil", category: "دهون ومكسرات", kcal: 862, protein: 0, carbs: 0, fats: 100, fiber: 0, state: "نيئ" },
  // منتجات رياضية
  { name: "كازين بروتين (كازين)", nameEn: "Casein Protein", category: "أخرى", kcal: 370, protein: 80, carbs: 6, fats: 3, fiber: 0, state: "نيئ", notes: "ليلاً قبل النوم — امتصاص بطيء" },
  { name: "مياه نبع غازية", nameEn: "Sparkling Water", category: "أخرى", kcal: 0, protein: 0, carbs: 0, fats: 0, fiber: 0, state: "نيئ" },
  { name: "قهوة أمريكانو بدون سكر", nameEn: "Americano", category: "أخرى", kcal: 2, protein: 0.1, carbs: 0.3, fats: 0, fiber: 0, state: "نيئ" },
];

/* ================== كتاب الوصفات الدايت (الأولية) ================== */
export interface RecipeSeed {
  name: string;
  nameEn?: string;
  category: string;
  ingredients: Array<{ name: string; grams: number }>;
  steps: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber?: number;
  image?: string | null;
}

export const RECIPE_SEED: RecipeSeed[] = [
  {
    name: "شوفان بروتين الفطور",
    nameEn: "Protein Oatmeal",
    category: "إفطار",
    ingredients: [{ name: "شوفان (جاف)", grams: 60 }, { name: "حليب خالي الدسم", grams: 250 }, { name: "موز", grams: 100 }, { name: "واي بروتين (مسحوق)", grams: 30 }],
    steps: "سخّن الحليب على نار هادئة، أضف الشوفان وقلّب 3 دقائق حتى يتكاثف.\nانقله إلى طبق عميق، أضف الزبادي أو سكوب البروتين وقلّب جيداً.\nزيّن بشرائح الموز ورشة قرفة اختيارية.",
    calories: 430, protein: 40, carbs: 65, fats: 9, fiber: 8,
  },
  {
    name: "دجاج مشوي بالأرز البني",
    nameEn: "Grilled Chicken rice bowl",
    category: "غداء",
    ingredients: [{ name: "صدر دجاج مشوي", grams: 200 }, { name: "أرز بني مطبوخ", grams: 250 }, { name: "بروكلي مطبوخ", grams: 150 }],
    steps: "تبّل صدر الدجاج بالملح والفلفل الأسود والثوم والليمون لمدة 30 دقيقة.\nاشوِ الدجاج 6-7 دقائق على كل وجه حتى ينضج تماماً.\nقدّمه مع الأرز البني والبروكلي المطهو على البخار.",
    calories: 520, protein: 48, carbs: 58, fats: 9, fiber: 7,
  },
  {
    name: "زبادي يوناني بالتوت والشيا",
    nameEn: "Greek Yogurt Bowl",
    category: "سناك",
    ingredients: [{ name: "زبادي يوناني سادة", grams: 200 }, { name: "فراولة", grams: 100 }, { name: "بذور الشيا", grams: 10 }],
    steps: "اخلط الزبادي اليوناني مع بذور الشيا واتركه 10 دقائق.\nأضف قطع الفراولة الطازجة قبل التقديم.",
    calories: 220, protein: 20, carbs: 22, fats: 7, fiber: 6,
  },
  {
    name: "سلطة تونه دايت",
    nameEn: "Diet Tuna Salad",
    category: "غداء",
    ingredients: [{ name: "تونة معلبة بالماء", grams: 150 }, { name: "خس", grams: 100 }, { name: "خيار", grams: 100 }, { name: "طماطم", grams: 100 }, { name: "زيت زيتون", grams: 10 }],
    steps: "صفّ التونة من مائها جيداً.\nقطّع الخضروات واخلطها مع التونة.\nأضف زيت الزيتون وعصير الليمون والملح.",
    calories: 285, protein: 36, carbs: 9, fats: 11, fiber: 4,
  },
  {
    name: "عجة بياض البيض بالخضروات",
    nameEn: "Egg White Omelette",
    category: "إفطار",
    ingredients: [{ name: "بياض بيض", grams: 250 }, { name: "سبانخ مطبوخة", grams: 80 }, { name: "مشروم (فطر)", grams: 80 }, { name: "طماطم", grams: 60 }],
    steps: "اخفق بياض البيض بالملح والفلفل.\nشوّح الخضروات بملعقة زيت صغيرة.\nأضف البياض واطهِ على نار هادئة حتى يتماسك.",
    calories: 185, protein: 28, carbs: 8, fats: 4, fiber: 3,
  },
  {
    name: "بان كيك الشوفان دايت",
    nameEn: "Diet Oat Pancakes",
    category: "حلويات دايت",
    ingredients: [{ name: "شوفان (جاف)", grams: 80 }, { name: "موز", grams: 100 }, { name: "بيض مسلوق", grams: 100 }],
    steps: "اخلط الشوفان والموز والبيض في الخلاط حتى عجينة ناعمة.\nاسكب دوائر صغيرة على مقلاة غير لاصقة 2 دقيقة لكل وجه.",
    calories: 380, protein: 16, carbs: 60, fats: 9, fiber: 7,
  },
  {
    name: "سمك سلمون بالبطاطا الحلوة",
    nameEn: "Salmon & Sweet Potato",
    category: "عشاء",
    ingredients: [{ name: "سمك سلمون", grams: 180 }, { name: "بطاطا حلوة مشوية", grams: 250 }, { name: "خس", grams: 100 }],
    steps: "اصطاد القطع على الشواية 4-5 دقائق لكل وجه بملح وليمون فقط.\nقدّمها مع البطاطا الحلوة المشوية وسلطة خضراء.",
    calories: 480, protein: 38, carbs: 45, fats: 18, fiber: 7,
  },
];

export const EXTRA_RECIPE_SEED: RecipeSeed[] = [
  { name:"بيض بالأفوكادو",nameEn:"Egg Avocado Toast",category:"إفطار",ingredients:[{name:"بيض مسلوق",grams:100},{name:"أفوكادو",grams:70},{name:"عيش بلدي",grams:60}],steps:"اسلق البيض واقطعه شرائح.\nافرم الأفوكادو بالليمون وادهنه على الخبز.\nغطه بالبيض وقدمه.",calories:390,protein:19,carbs:38,fats:18,fiber:8 },
  { name:"عجة شوفان",nameEn:"Oat Omelette",category:"إفطار",ingredients:[{name:"بياض بيض",grams:200},{name:"شوفان (جاف)",grams:40},{name:"طماطم",grams:80}],steps:"اخلط البياض والشوفان والطماطم.\nاطبخ في مقلاة غير لاصقة حتى ينضج.",calories:270,protein:25,carbs:30,fats:5,fiber:4 },
  { name:"توست بالجبنة والحمص",nameEn:"Cottage Cheese Toast",category:"إفطار",ingredients:[{name:"جبنة قريش",grams:150},{name:"عيش توست أسمر",grams:80},{name:"طماطم",grams:100}],steps:"حمص التوست.\nوزع الجبنة والطماطم وقدمه.",calories:320,protein:24,carbs:42,fats:7,fiber:5 },
  { name:"فول بالطحينة",nameEn:"Ful with Tahini",category:"إفطار",ingredients:[{name:"فول مدمس",grams:180},{name:"طحينة",grams:15},{name:"طماطم",grams:80}],steps:"سخن الفول.\nأضف الطحينة والطماطم والليمون.",calories:360,protein:18,carbs:48,fats:12,fiber:10 },
  { name:"كريب الحليب والشوفان",nameEn:"Oat Milk Crepes",category:"إفطار",ingredients:[{name:"شوفان (جاف)",grams:60},{name:"حليب خالي الدسم",grams:200},{name:"بيض مسلوق",grams:50}],steps:"اخلط الشوفان والحليب والبيض.\nاطبخ كريب رقيق من الجانبين.",calories:330,protein:23,carbs:43,fats:7,fiber:5 },
  { name:"زبادي بالفواكه والشوفان",nameEn:"Fruit Yogurt Bowl",category:"إفطار",ingredients:[{name:"زبادي يوناني سادة",grams:200},{name:"شوفان (جاف)",grams:35},{name:"موز",grams:80},{name:"فراولة",grams:80}],steps:"ضع الزبادي في وعاء.\nأضف الشوفان والفواكه والتوت.",calories:360,protein:22,carbs:55,fats:6,fiber:8 },
  { name:"بيض مسلوق بالأرز",nameEn:"Egg Rice Plate",category:"إفطار",ingredients:[{name:"بيض مسلوق",grams:150},{name:"أرز أبيض مطبوخ",grams:180},{name:"خيار",grams:100}],steps:"سخن الأرز وقدمه مع البيض والخيار.",calories:390,protein:21,carbs:55,fats:10,fiber:3 },
  { name:"سمك بوري بالأرز",nameEn:"Sea Bass Rice",category:"غداء",ingredients:[{name:"سمك بوري مشوي",grams:200},{name:"أرز أبيض مطبوخ",grams:220},{name:"سلطة خضراء (بدون صوص)",grams:150}],steps:"اتبل السمك واشوه.\nقدمه مع الأرز والسلطة.",calories:520,protein:46,carbs:68,fats:7,fiber:4 },
  { name:"كفتة لحم بالبرغل",nameEn:"Beef Kofta with Bulgur",category:"غداء",ingredients:[{name:"كفتة مشوية",grams:180},{name:"برغل مطبوخ",grams:200},{name:"طماطم",grams:100}],steps:"شكل الكفتة واشوها حتى تنضج.\nقدمها مع البرغل والطماطم.",calories:560,protein:42,carbs:48,fats:22,fiber:7 },
  { name:"مكرونة بالدجاج والخضار",nameEn:"Chicken Pasta",category:"غداء",ingredients:[{name:"مكرونة مطبوخة",grams:250},{name:"صدر دجاج مشوي",grams:160},{name:"فلفل رومي",grams:100}],steps:"قطع الدجاج إلى شرائح.\nقلبه مع المكرونة والفلفل والبهارات.",calories:590,protein:55,carbs:75,fats:10,fiber:6 },
  { name:"كوسة محشية باللحم والأرز",nameEn:"Stuffed Zucchini",category:"غداء",ingredients:[{name:"كوسة",grams:250},{name:"لحم بقري مفروم 90%",grams:120},{name:"أرز أبيض مطبوخ",grams:150}],steps:"احفر الكوسة واملأها بالخليط.\nاطبخها في الصلصة حتى تنضج.",calories:500,protein:37,carbs:58,fats:13,fiber:6 },
  { name:"فراخ مشوية بالبطاطا",nameEn:"Chicken Potato Bowl",category:"غداء",ingredients:[{name:"صدر دجاج مشوي",grams:180},{name:"بطاطا حلوة مشوية",grams:250},{name:"فاصوليا خضراء",grams:100}],steps:"اشو الدجاج والبطاطا.\nقدمها مع الفاصوليا الخضراء.",calories:480,protein:48,carbs:55,fats:8,fiber:9 },
  { name:"حمص بصدور الدجاج",nameEn:"Chicken Hummus Bowl",category:"غداء",ingredients:[{name:"حمص مطبوخ",grams:150},{name:"صدر دجاج مشوي",grams:150},{name:"خيار",grams:100}],steps:"رتب الحمص والخيار والدجاج في وعاء.\nأضف الليمون والبهارات.",calories:490,protein:49,carbs:46,fats:12,fiber:9 },
  { name:"عدس بالأرز",nameEn:"Lentils and Rice",category:"غداء",ingredients:[{name:"عدس مطبوخ",grams:250},{name:"أرز أبيض مطبوخ",grams:180},{name:"سلطة خضراء (بدون صوص)",grams:100}],steps:"سخن العدس والأرز.\nقدمها مع السلطة والبصل.",calories:520,protein:24,carbs:92,fats:4,fiber:12 },
  { name:"شاورما دجاج دايت",nameEn:"Diet Chicken Shawarma",category:"غداء",ingredients:[{name:"شيش طاووق",grams:200},{name:"عيش بلدي",grams:70},{name:"خس",grams:100},{name:"زبادي يوناني سادة",grams:50}],steps:"اطبخ الدجاج بالبهارات.\nلفه في العيش مع الخس والزبادي.",calories:480,protein:48,carbs:42,fats:14,fiber:5 },
  { name:"سمك مشوي بالكينوا",nameEn:"Fish Quinoa Bowl",category:"غداء",ingredients:[{name:"سمك بلطي مشوي",grams:200},{name:"كينوا مطبوخة",grams:180},{name:"سبانخ مطبوخة",grams:100}],steps:"اشو السمك.\nقدمها فوق الكينوا والسبانخ.",calories:470,protein:48,carbs:50,fats:9,fiber:8 },
  { name:"لحم مفروم بالأرز والسلطة",nameEn:"Lean Beef Rice Bowl",category:"غداء",ingredients:[{name:"لحم بقري مفروم 90%",grams:150},{name:"أرز بني مطبوخ",grams:220},{name:"طماطم",grams:120}],steps:"اطبخ اللحم بدون دهون كثيرة.\nقدمه مع الأرز والطماطم.",calories:540,protein:43,carbs:66,fats:13,fiber:6 },
  { name:"صدور دجاج بالفريك",nameEn:"Chicken Freekeh",category:"غداء",ingredients:[{name:"صدر دجاج مشوي",grams:180},{name:"فريك مطبوخ",grams:220},{name:"بروكلي مطبوخ",grams:120}],steps:"اطبخ الفريك.\nاشو الدجاج وقدمه مع البروكلي.",calories:530,protein:55,carbs:58,fats:8,fiber:9 },
  { name:"دجاج بالكوسة والأرز",nameEn:"Chicken Zucchini Rice",category:"عشاء",ingredients:[{name:"صدر دجاج مشوي",grams:170},{name:"كوسة",grams:200},{name:"أرز بسمتي مطبوخ",grams:180}],steps:"قلّب الكوسة والدجاج.\nقدمها مع الأرز.",calories:470,protein:46,carbs:56,fats:7,fiber:5 },
  { name:"تونة بالأرز والبيض",nameEn:"Tuna Rice Egg",category:"عشاء",ingredients:[{name:"تونة معلبة بالماء",grams:150},{name:"أرز أبيض مطبوخ",grams:180},{name:"بيض مسلوق",grams:100}],steps:"اعجن التونة بالليمون.\nقدمها مع الأرز والبيض.",calories:500,protein:44,carbs:54,fats:12,fiber:2 },
  { name:"بيض بالخضار والبطاطا",nameEn:"Vegetable Potato Eggs",category:"عشاء",ingredients:[{name:"بيض مسلوق",grams:150},{name:"بطاطس مشوية",grams:220},{name:"سبانخ مطبوخة",grams:100}],steps:"اشو البطاطا.\nقدمها مع البيض والسبانخ.",calories:420,protein:26,carbs:48,fats:14,fiber:7 },
  { name:"سلمون بالسلطة",nameEn:"Salmon Salad",category:"عشاء",ingredients:[{name:"سمك سلمون",grams:170},{name:"خس",grams:100},{name:"خيار",grams:100},{name:"زيت زيتون",grams:10}],steps:"اشو السلمون.\nقدمه فوق الخضار وزيت الزيتون.",calories:470,protein:37,carbs:12,fats:28,fiber:4 },
  { name:"جبنة قريش بالخيار والخبز",nameEn:"Cottage Cheese Plate",category:"عشاء",ingredients:[{name:"جبنة قريش",grams:200},{name:"خيار",grams:150},{name:"عيش توست أسمر",grams:60}],steps:"رتب المكونات في طبق.\nأضف أعشاباً وليموناً.",calories:330,protein:27,carbs:38,fats:8,fiber:5 },
  { name:"شوربة عدس بعيش أسمر",nameEn:"Lentil Soup Bread",category:"عشاء",ingredients:[{name:"شوربة عدس",grams:350},{name:"عيش أسمر (توست)",grams:70}],steps:"سخن الشوربة.\nقدمها مع خبز أسمر.",calories:320,protein:20,carbs:56,fats:5,fiber:8 },
  { name:"جمبري بالأرز والسبانخ",nameEn:"Shrimp Rice Spinach",category:"عشاء",ingredients:[{name:"جمبري (روبيان)",grams:180},{name:"أرز بني مطبوخ",grams:180},{name:"سبانخ مطبوخة",grams:120}],steps:"اطبخ الجمبري بالثوم.\nقدمه مع الأرز والسبانخ.",calories:430,protein:42,carbs:52,fats:6,fiber:7 },
  { name:"دجاج مشوي بسلطة الخضار",nameEn:"Chicken Green Salad",category:"عشاء",ingredients:[{name:"صدر دجاج مشوي",grams:170},{name:"سلطة خضراء (بدون صوص)",grams:250},{name:"زيت زيتون",grams:10}],steps:"قطع الدجاج فوق السلطة.\nأضف الليمون والزيت.",calories:390,protein:48,carbs:14,fats:16,fiber:5 },
  { name:"توفر مكرونة بالريكوتا",nameEn:"Ricotta Pasta",category:"عشاء",ingredients:[{name:"مكرونة مطبوخة",grams:220},{name:"جبنة قريش",grams:150},{name:"سبانخ مطبوخة",grams:100}],steps:"اغلي المكرونة وقلّبها بالجبنة والسبانخ.",calories:460,protein:32,carbs:65,fats:8,fiber:7 },
  { name:"تفاح بالزبدة الفول السوداني",nameEn:"Apple Peanut Butter",category:"سناك",ingredients:[{name:"تفاح",grams:180},{name:"زبدة الفول السوداني",grams:25}],steps:"قطع التفاح.\nقدمه مع الزبدة.",calories:240,protein:7,carbs:31,fats:13,fiber:5 },
  { name:"موز ولبن رايب",nameEn:"Banana Yogurt",category:"سناك",ingredients:[{name:"موز",grams:120},{name:"لبن رايب",grams:200}],steps:"قطع الموز وقدمه مع اللبن.",calories:190,protein:9,carbs:32,fats:3,fiber:3 },
  { name:"زبادي بالمكسرات",nameEn:"Yogurt Nuts",category:"سناك",ingredients:[{name:"زبادي يوناني سادة",grams:180},{name:"لوز",grams:20},{name:"تمر (بلح)",grams:30}],steps:"اخلط الزبادي بالمكسرات والتمر.",calories:280,protein:18,carbs:27,fats:11,fiber:5 },
  { name:"بيض مسلوق وبرتقال",nameEn:"Egg Orange Snack",category:"سناك",ingredients:[{name:"بيض مسلوق",grams:100},{name:"برتقال",grams:180}],steps:"اسلق البيض وقدمه مع البرتقال.",calories:240,protein:14,carbs:19,fats:11,fiber:3 },
  { name:"جبنة قريش بالتوت",nameEn:"Cottage Berry Snack",category:"سناك",ingredients:[{name:"جبنة قريش",grams:150},{name:"فراولة",grams:150}],steps:"ضع الجبنة في وعاء وأضف الفراولة.",calories:180,protein:18,carbs:20,fats:6,fiber:4 },
  { name:"شوفان بالزبادي والموز",nameEn:"Oat Yogurt Banana",category:"سناك",ingredients:[{name:"شوفان (جاف)",grams:30},{name:"زبادي يوناني سادة",grams:150},{name:"موز",grams:70}],steps:"اخلط المكونات واتركها 5 دقائق.",calories:260,protein:16,carbs:38,fats:5,fiber:5 },
  { name:"كرواسون دايت بالفول السوداني",nameEn:"Wholegrain Peanut Bite",category:"سناك",ingredients:[{name:"بسكويت",grams:40},{name:"زبدة الفول السوداني",grams:20},{name:"موز",grams:50}],steps:"وزع الزبدة على البسكويت وأضف الموز.",calories:300,protein:8,carbs:38,fats:14,fiber:4 },
  { name:"جرانولا منزلي دايت",nameEn:"Homemade Granola",category:"سناك",ingredients:[{name:"شوفان (جاف)",grams:50},{name:"لوز",grams:15},{name:"عسل نحل",grams:10}],steps:"اخلط المكونات واخبزها في فرن هادئ 10 دقائق.",calories:300,protein:9,carbs:42,fats:12,fiber:6 },
  { name:"موس زبادي بالشوكولاتة",nameEn:"Chocolate Yogurt Mousse",category:"حلويات دايت",ingredients:[{name:"زبادي يوناني سادة",grams:200},{name:"كاكاو خام",grams:10},{name:"عسل نحل",grams:10}],steps:"اخفق الزبادي مع الكاكاو والعسل.\nبرد قبل التقديم.",calories:180,protein:17,carbs:18,fats:5,fiber:3 },
  { name:"براونيز الشوفان",nameEn:"Oat Brownies",category:"حلويات دايت",ingredients:[{name:"شوفان (جاف)",grams:60},{name:"موز",grams:100},{name:"كاكاو خام",grams:15}],steps:"اخلط المكونات وافرغها في قالب.\nاخبزها 15 دقيقة بدرجة متوسطة.",calories:300,protein:10,carbs:52,fats:6,fiber:8 },
  { name:"كعكة الموز الصحية",nameEn:"Healthy Banana Cake",category:"حلويات دايت",ingredients:[{name:"موز",grams:180},{name:"شوفان (جاف)",grams:70},{name:"بيض مسلوق",grams:100}],steps:"اخلط المكونات وصبها في قالب صغير.\nاخبزها حتى تنضج.",calories:380,protein:18,carbs:58,fats:9,fiber:8 },
  { name:"آيس كريم الموز بالفول السوداني",nameEn:"Banana Peanut Ice Cream",category:"حلويات دايت",ingredients:[{name:"موز",grams:180},{name:"زبدة الفول السوداني",grams:20}],steps:"جمّد الموز واخلطه مع الزبدة حتى يصبح كريمي.",calories:250,protein:7,carbs:36,fats:11,fiber:5 },
  { name:"بقلاوة شوفان دايت",nameEn:"Oat Baklava Cups",category:"حلويات دايت",ingredients:[{name:"شوفان (جاف)",grams:50},{name:"لوز",grams:20},{name:"عسل نحل",grams:15}],steps:"اخلط الشوفان واللوز والعسل.\nاضغطها في أكواب واخبزها قليلاً.",calories:320,protein:9,carbs:45,fats:14,fiber:7 },
  { name:"بودنج الشيا بالفراولة",nameEn:"Strawberry Chia Pudding",category:"حلويات دايت",ingredients:[{name:"بذور الشيا",grams:25},{name:"حليب خالي الدسم",grams:200},{name:"فراولة",grams:100}],steps:"اخلط الشيا والحليب واتركه بالثلاجة.\nأضف الفراولة عند التقديم.",calories:260,protein:13,carbs:29,fats:12,fiber:12 },
  { name:"كرات بروتين بالشوفان",nameEn:"Protein Energy Balls",category:"حلويات دايت",ingredients:[{name:"شوفان (جاف)",grams:50},{name:"زبدة الفول السوداني",grams:30},{name:"تمر (بلح)",grams:30}],steps:"اخلط التمر والشوفان والزبدة.\nكوّر واتركها بالثلاجة.",calories:330,protein:12,carbs:42,fats:15,fiber:7 },
  { name:"زبادي مجمد بالفواكه",nameEn:"Frozen Yogurt Bites",category:"حلويات دايت",ingredients:[{name:"زبادي يوناني سادة",grams:180},{name:"فراولة",grams:100},{name:"عسل نحل",grams:10}],steps:"اخلط الزبادي والفراولة والعسل.\nاصنع قوالب صغيرة وجمدها.",calories:200,protein:16,carbs:27,fats:4,fiber:3 }
];

export const EXERCISE_SEED: ExerciseSeed[] = [
  ["Barbell Bench Press","صدر"],["Incline Barbell Bench Press","صدر"],["Dumbbell Bench Press","صدر"],["Incline Dumbbell Press","صدر"],["Flat Dumbbell Fly","صدر"],["Incline Dumbbell Fly","صدر"],["Cable Fly","صدر"],["Pec Deck","صدر"],["Cable Crossover","صدر"],["Push-up","صدر"],["Chest Dip","صدر"],
  ["Pull-up","ظهر"],["Wide-grip Lat Pulldown","ظهر"],["Close-grip Lat Pulldown","ظهر"],["Barbell Row","ظهر"],["Single-arm Dumbbell Row","ظهر"],["Seated Cable Row","ظهر"],["Face Pull","ظهر"],["Deadlift","ظهر"],["Hyperextension","ظهر"],["Dumbbell Shrug","ظهر"],
  ["Barbell Squat","أرجل"],["Dumbbell Squat","أرجل"],["Front Squat","أرجل"],["Leg Press","أرجل"],["Walking Lunge","أرجل"],["Bulgarian Split Squat","Home Workouts"],["Romanian Deadlift","أرجل"],["Leg Extension","أرجل"],["Lying Leg Curl","أرجل"],["Seated Leg Curl","أرجل"],["Standing Calf Raise","أرجل"],["Seated Calf Raise","أرجل"],["Hip Thrust","أرجل"],["Glute Bridge","Home Workouts"],
  ["Barbell Shoulder Press","كتف"],["Seated Dumbbell Shoulder Press","كتف"],["Arnold Press","كتف"],["Lateral Raise","كتف"],["Front Raise","كتف"],["Rear Delt Fly","كتف"],["Cable Lateral Raise","كتف"],["Wide-grip Upright Row","كتف"],["Dumbbell Upright Row","كتف"],
  ["Barbell Curl","باي"],["EZ Bar Curl","باي"],["Dumbbell Curl","باي"],["Hammer Curl","باي"],["Concentration Curl","باي"],["Cable Curl","باي"],["Incline Dumbbell Curl","باي"],["21s Biceps Curl","باي"],
  ["Cable Pushdown","تراي"],["Rope Pushdown","تراي"],["Overhead Dumbbell Extension","تراي"],["Overhead Cable Extension","تراي"],["Kickback","تراي"],["Bench Dip","تراي"],["Close-grip Bench Press","تراي"],["Skull Crusher","تراي"],
  ["Crunch","بطن"],["Sit-up","بطن"],["Hanging Leg Raise","بطن"],["Floor Leg Raise","بطن"],["Cable Crunch","بطن"],["Bicycle Crunch","بطن"],["Plank","بطن"],["Side Plank","بطن"],["Ab Wheel Rollout","بطن"],["Knee Raise","بطن"],
  ["Treadmill Running","كارديو"],["Incline Treadmill Walk","كارديو"],["Stationary Bike","كارديو"],["Elliptical","كارديو"],["Jump Rope","كارديو"],["Burpee","كارديو"],["HIIT Sprint","كارديو"],
  ["Arm Circles","Warm-up"],["Bodyweight Squat","Warm-up"],["World's Greatest Stretch","Lower Body / Leg Warm-up"],
  ["Cat-Cow Stretch","Mobility & Flexibility"],["90/90 Hip Switch","Mobility & Flexibility"],["Thoracic Rotation","Mobility & Flexibility"],
  ["Bird Dog","Disc Injury / Back-Friendly"],["Dead Bug","Disc Injury / Back-Friendly"],["McGill Curl-Up","Disc Injury / Back-Friendly"],
  ["Push-Ups","Home Workouts"],["Bodyweight Squats","Home Workouts"],["Reverse Lunges","Home Workouts"],["Forearm Plank","Home Workouts"],["Mountain Climbers","Home Workouts"],["Inverted Rows","Home Workouts"],["Chair Dips","Home Workouts"],["Superman Hold","Home Workouts"],["Pike Push-Ups","Home Workouts"],["Wall Sit","Home Workouts"],
  ["Cable/Band External Rotation","Rotator Cuff & Shoulder Stabilizers"],["Cable/Band Internal Rotation","Rotator Cuff & Shoulder Stabilizers"],["Band Pull-Aparts","Rotator Cuff & Shoulder Stabilizers"],["Scapular Wall Slides","Rotator Cuff & Shoulder Stabilizers"],["Cuban Rotations","Rotator Cuff & Shoulder Stabilizers"],["Face Pulls (Warm-up)","Rotator Cuff & Shoulder Stabilizers"],["Prone Y-T-W Raises","Rotator Cuff & Shoulder Stabilizers"],["Shoulder Dislocations (PVC/Band)","Rotator Cuff & Shoulder Stabilizers"],
  ["90/90 Hip Mobility","Lower Body / Leg Warm-up"],["Dynamic Leg Swings (Front-to-Back & Side-to-Side)","Lower Body / Leg Warm-up"],["Walking High Knees","Lower Body / Leg Warm-up"],["Butt Kicks","Lower Body / Leg Warm-up"],["Deep Squat Hold with Pry","Lower Body / Leg Warm-up"],["Banded Lateral Monster Walks","Lower Body / Leg Warm-up"],["Glute Bridge March","Lower Body / Leg Warm-up"],["Ankle Dorsiflexion Knee-to-Wall","Lower Body / Leg Warm-up"],["Bodyweight Good Mornings","Lower Body / Leg Warm-up"],
  ["Serratus Wall Slides","Posture / Rounded Shoulders & Scapular Winging"],["Push-Up Plus (Scapular Protraction)","Posture / Rounded Shoulders & Scapular Winging"],["Scapular Retractions (Band/Cable)","Posture / Rounded Shoulders & Scapular Winging"],["Prone I-Y-T Raises","Posture / Rounded Shoulders & Scapular Winging"],["Doorway Pectoral Stretch","Posture / Rounded Shoulders & Scapular Winging"],["Thoracic Foam Roll Extension","Posture / Rounded Shoulders & Scapular Winging"],["Side-Lying External Rotation","Posture / Rounded Shoulders & Scapular Winging"],["Band-Resisted Scapular Punches","Posture / Rounded Shoulders & Scapular Winging"],["Face Pulls (External Rotation Focus)","Posture / Rounded Shoulders & Scapular Winging"],["Dead Hang (Controlled Scapular Depression)","Posture / Rounded Shoulders & Scapular Winging"],["Chest-Supported Rear Delt Fly","Posture / Rounded Shoulders & Scapular Winging"],
];

export const TRANSFORMATION_SEED = [
  {
    clientName: "أحمد مصطفى",
    duration: "16 أسبوع",
    beforeImage: "/images/transform/before-1.jpg",
    afterImage: "/images/transform/after-1.jpg",
    weightBefore: "104 كجم",
    weightAfter: "82 كجم",
    bodyFatBefore: "32%",
    bodyFatAfter: "17%",
    muscleBefore: "36 كجم",
    muscleAfter: "43 كجم",
    story:
      "أحمد جاءني بعد سنين من المحاولات الفاشلة وأنظمة الحرمان القاسية. المشكلة كانت في العشوائية وليس في الإرادة. بنينا نظامه على 2,400 سعر يومياً بتقسيم ماكروز مناسب، مع برنامج تدريبي 4 أيام أسبوعياً. النتيجة: نزل 22 كجم دهون وزوّد 7 كجم عضلات في 4 شهور — من غير جوع ولا حبوب.",
    storyAuthor: "الكابتن",
    sortOrder: 2,
  },
  {
    clientName: "منة عبد الرحمن",
    duration: "12 أسبوع",
    beforeImage: "/images/transform/before-2.jpg",
    afterImage: "/images/transform/after-2.jpg",
    weightBefore: "78 كجم",
    weightAfter: "63 كجم",
    bodyFatBefore: "38%",
    bodyFatAfter: "26%",
    muscleBefore: "24 كجم",
    muscleAfter: "29 كجم",
    story:
      "منة كانت عايزة ترجع لشكلها قبل الولادة بس كانت خايفة من التمارين الثقيلة. بدأنا بتدريب تدريجي 3 أيام أسبوعياً ونظام غذائي مرن فيه أكلها المفضل بكميات محسوبة. بعد 12 أسبوع نزلت 15 كجم دهون، ونسبة الدهون نزلت من 38% لـ 26%، وعضلاتها زادت 5 كجم — ورجعت ثقتها في نفسها.",
    storyAuthor: "العميلة",
    sortOrder: 1,
  },
];
