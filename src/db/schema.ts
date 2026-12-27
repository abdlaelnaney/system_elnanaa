import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { DietItem, Meal, WorkoutDay } from "@/lib/plans";

/** إعدادات عامة (مثل كلمة سر لوحة المدرب) — قابلة للتغيير من اللوحة */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** طلبات حساب السعرات — تُسجّل من حاسبة المدرب */
export const calculations = pgTable("calculations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  weight: real("weight").notNull(),
  height: real("height").notNull(),
  activityLevel: text("activity_level").notNull(),
  goal: text("goal").notNull(),
  isChild: boolean("is_child").notNull().default(false),
  equation: text("equation").notNull(),
  bmr: real("bmr").notNull(),
  tdee: real("tdee").notNull(),
  bmi: real("bmi").notNull(),
  targetCalories: real("target_calories"),
  needsSpecialist: boolean("needs_specialist").notNull().default(false),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** طلبات الاشتراك + الملفات المرفوعة */
export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  weight: real("weight").notNull(),
  height: real("height").notNull(),
  phone: text("phone").notNull(),
  goal: text("goal").notNull(),
  packageId: text("package_id").notNull(),
  paymentMethod: text("payment_method").notNull(),
  paymentReference: text("payment_reference"),
  inbodyFile: text("inbody_file"),
  frontPhoto: text("front_photo"),
  sidePhoto: text("side_photo"),
  backPhoto: text("back_photo"),
  paidAmount: real("paid_amount").notNull().default(0),
  remainingAmount: real("remaining_amount").notNull().default(0),
  remainingDue: boolean("remaining_due").notNull().default(false),
  paymentReceipt: text("payment_receipt"),
  hasChronicCondition: boolean("has_chronic_condition").notNull().default(false),
  chronicDisease: text("chronic_disease"),
  diabetesType: text("diabetes_type"),
  medications: text("medications"),
  diagnosisDuration: text("diagnosis_duration"),
  doctorPhone: text("doctor_phone"),
  email: text("email"),
  waterReminderInterval: integer("water_reminder_interval").notNull().default(0),
  lastWaterReminderAt: timestamp("last_water_reminder_at", { withTimezone: true }),
  waistCm: real("waist_cm"),
  abdomenCm: real("abdomen_cm"),
  hipsCm: real("hips_cm"),
  chestCm: real("chest_cm"),
  armCm: real("arm_cm"),
  thighCm: real("thigh_cm"),
  notes: text("notes"),
  status: text("status").notNull().default("pending"),
  trainingType: text("training_type").notNull().default("online"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** مكتبة الأغذية — سعرات وماكروز لكل 100 جرام */
export const foods = pgTable("foods", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nameEn: text("name_en"),
  category: text("category").notNull(),
  kcal: real("kcal").notNull(),
  protein: real("protein").notNull(),
  carbs: real("carbs").notNull(),
  fats: real("fats").notNull(),
  fiber: real("fiber").notNull().default(0),
  state: text("state"), // raw | cooked | drained |
  notes: text("notes"),
  isCustom: boolean("is_custom").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** بيانات تسجيل العميل الشاملة وحساب الاحتياج */
export const intakes = pgTable("intakes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(), // male | female
  height: real("height").notNull(), // cm
  weight: real("weight").notNull(), // kg
  goal: text("goal").notNull(), // cut | bulk | performance
  trainingDays: integer("training_days").notNull(), // أيام التمرين المتاحة أسبوعياً
  activityLevel: text("activity_level").notNull(),
  neat: integer("neat").notNull().default(0), // نشاط يومي غير رياضي (دقائق/يوم)
  injuries: text("injuries"),
  dietPreferences: text("diet_preferences"),
  // الحسابات التلقائية
  bmr: real("bmr").notNull(),
  tdee: real("tdee").notNull(),
  targetCalories: real("target_calories").notNull(),
  targetProtein: real("target_protein").notNull(),
  targetCarbs: real("target_carbs").notNull(),
  targetFats: real("target_fats").notNull(),
  status: text("status").notNull().default("new"), // new | reviewing | active | paused
  /** هل حدّد المدرب الأهداف (سعرات + ماكروز) فعلاً؟ شرط فتح المكتبات للعميل */
  targetsConfirmed: boolean("targets_confirmed").notNull().default(false),
  waterGoalLiters: real("water_goal_liters").notNull().default(2.5),
  waterGoalSet: boolean("water_goal_set").notNull().default(false),
  trainingType: text("training_type").notNull().default("floor"),
  floorPackageId: text("floor_package_id"),
  inbodyFile: text("inbody_file"),
  frontPhoto: text("front_photo"),
  sidePhoto: text("side_photo"),
  backPhoto: text("back_photo"),
  paidAmount: real("paid_amount").notNull().default(0),
  remainingAmount: real("remaining_amount").notNull().default(0),
  remainingDue: boolean("remaining_due").notNull().default(false),
  hasChronicCondition: boolean("has_chronic_condition").notNull().default(false),
  chronicDisease: text("chronic_disease"),
  diabetesType: text("diabetes_type"),
  medications: text("medications"),
  diagnosisDuration: text("diagnosis_duration"),
  doctorPhone: text("doctor_phone"),
  waistCm: real("waist_cm"),
  abdomenCm: real("abdomen_cm"),
  hipsCm: real("hips_cm"),
  chestCm: real("chest_cm"),
  armCm: real("arm_cm"),
  thighCm: real("thigh_cm"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** متابعة العميل اليومية/الأسبوعية (وزن + التزام + أسئلة للكابتن) */
export const checkins = pgTable("checkins", {
  id: serial("id").primaryKey(),
  intakeId: integer("intake_id").notNull(),
  weight: real("weight").notNull(),
  compliance: integer("compliance").notNull(), // 0-100%
  notes: text("notes"),
  questions: text("questions"),
  coachReply: text("coach_reply"),
  waistCm: real("waist_cm"),
  abdomenCm: real("abdomen_cm"),
  hipsCm: real("hips_cm"),
  chestCm: real("chest_cm"),
  armCm: real("arm_cm"),
  thighCm: real("thigh_cm"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** سجل وجبات العميل اليومي — يُخصم ويُضاف من رصيده اليومي */
export const mealLogs = pgTable("meal_logs", {
  id: serial("id").primaryKey(),
  intakeId: integer("intake_id").notNull(),
  loggedDate: text("logged_date").notNull(), // YYYY-MM-DD
  kind: text("kind").notNull(), // food | recipe
  mealType: text("meal_type").notNull().default("سناك"), // food | recipe
  name: text("name").notNull(),
  grams: real("grams"),
  calories: real("calories").notNull(),
  protein: real("protein").notNull(),
  carbs: real("carbs").notNull(),
  fats: real("fats").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** كتاب الوصفات الدايت — وجبات كاملة بمكوناتها وقيمها الغذائية */
export const recipes = pgTable("recipes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nameEn: text("name_en"),
  category: text("category").notNull(), // إفطار | غداء | عشاء | سناك | حلويات دايت
  ingredients: jsonb("ingredients")
    .$type<Array<{ name: string; grams: number; note?: string }>>()
    .notNull(),
  steps: text("steps"),
  calories: real("calories").notNull(),
  protein: real("protein").notNull(),
  carbs: real("carbs").notNull(),
  fats: real("fats").notNull(),
  fiber: real("fiber").notNull().default(0),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** مكتبة التمارين — مصنّفة حسب مجموعات العضلات */
export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  muscleGroup: text("muscle_group").notNull(),
  isCustom: boolean("is_custom").notNull().default(false),
  videoUrl: text("video_url"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** تحوّلات العملاء (قبل/بعد) — تُعرض في الصفحة الرئيسية */
export const transformations = pgTable("transformations", {
  id: serial("id").primaryKey(),
  clientName: text("client_name").notNull(),
  duration: text("duration").notNull(),
  beforeImage: text("before_image").notNull(),
  afterImage: text("after_image").notNull(),
  weightBefore: text("weight_before"),
  weightAfter: text("weight_after"),
  bodyFatBefore: text("body_fat_before"),
  bodyFatAfter: text("body_fat_after"),
  muscleBefore: text("muscle_before"),
  muscleAfter: text("muscle_after"),
  story: text("story"),
  storyAuthor: text("story_author"),
  sortOrder: integer("sort_order").notNull().default(0),
  isPublished: boolean("is_published").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** أنظمة غذائية مبنية من مكتبة الأغذية */
export const dietPlans = pgTable("diet_plans", {
  id: serial("id").primaryKey(),
  clientName: text("client_name").notNull(),
  calculationId: integer("calculation_id"),
  intakeId: integer("intake_id"),
  targetCalories: real("target_calories").notNull(),
  targetProtein: real("target_protein").notNull(),
  targetCarbs: real("target_carbs").notNull(),
  targetFats: real("target_fats").notNull(),
  meals: jsonb("meals").$type<Meal[]>().notNull(),
  status: text("status").notNull().default("draft"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** برامج تدريبية مبنية من مكتبة التمارين */
export const workoutPlans = pgTable("workout_plans", {
  id: serial("id").primaryKey(),
  dietPlanId: integer("diet_plan_id"),
  intakeId: integer("intake_id"),
  clientName: text("client_name").notNull(),
  days: jsonb("days").$type<WorkoutDay[]>().notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** سجل جلسات التمرين لدعم متابعة الحمل التدريجي */
export const workoutProgress = pgTable("workout_progress", {
  id: serial("id").primaryKey(),
  intakeId: integer("intake_id").notNull(),
  dayTitle: text("day_title").notNull(),
  exerciseName: text("exercise_name").notNull(),
  weightKg: real("weight_kg").notNull().default(0),
  sets: integer("sets").notNull(),
  reps: integer("reps").notNull(),
  restSeconds: integer("rest_seconds").notNull().default(0),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** بدائل الوجبات وحالة الإنجاز الخاصة بالمتدرب لهذا اليوم */
export const dailyMealStates = pgTable(
  "daily_meal_states",
  {
    id: serial("id").primaryKey(),
    intakeId: integer("intake_id").notNull(),
    dietPlanId: integer("diet_plan_id").notNull(),
    loggedDate: text("logged_date").notNull(),
    mealKey: text("meal_key").notNull(),
    mealName: text("meal_name").notNull(),
    items: jsonb("items").$type<DietItem[]>().notNull(),
    completed: boolean("completed").notNull().default(false),
    removed: boolean("removed").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueDailyMeal: uniqueIndex("daily_meal_states_unique_idx").on(
      table.intakeId,
      table.dietPlanId,
      table.loggedDate,
      table.mealKey,
    ),
  }),
);

/** استهلاك المياه اليومي بوحدة أكواب 250 مل */
export const dailyWaterLogs = pgTable(
  "daily_water_logs",
  {
    id: serial("id").primaryKey(),
    intakeId: integer("intake_id").notNull(),
    loggedDate: text("logged_date").notNull(),
    cups: integer("cups").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueDailyWater: uniqueIndex("daily_water_logs_unique_idx").on(
      table.intakeId,
      table.loggedDate,
    ),
  }),
);

export type SettingRow = typeof settings.$inferSelect;
export type RecipeRow = typeof recipes.$inferSelect;
export type IntakeRow = typeof intakes.$inferSelect;
export type CheckinRow = typeof checkins.$inferSelect;
export type MealLogRow = typeof mealLogs.$inferSelect;
export type CalculationRow = typeof calculations.$inferSelect;
export type SubscriptionRow = typeof subscriptions.$inferSelect;
export type FoodRow = typeof foods.$inferSelect;
export type ExerciseRow = typeof exercises.$inferSelect;
export type TransformationRow = typeof transformations.$inferSelect;
export type DietPlanRow = typeof dietPlans.$inferSelect;
export type WorkoutPlanRow = typeof workoutPlans.$inferSelect;
export type WorkoutProgressRow = typeof workoutProgress.$inferSelect;
export type DailyMealStateRow = typeof dailyMealStates.$inferSelect;
export type DailyWaterLogRow = typeof dailyWaterLogs.$inferSelect;
