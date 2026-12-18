import { db, pgliteClient } from "@/db";
import { sql } from "drizzle-orm";

/**
 * ⚙️ مزامنة Schema ذاتية الشفاء — تُنفَّذ تلقائياً قبل أول قراءة للمكتبات.
 * كل التعليمات إضافية 100٪ (CREATE … IF NOT EXISTS / ADD COLUMN IF NOT EXISTS)
 * فلا تحذف أي جدول أو عمود أو سجل — ولا تتأثر بها نسخًا قديمة تحتوي أعمدة أقدم.
 * هذا يضمن أن أي نشر جديد على Vercel مع أي قاعدة Neon يمتلك كل الأعمدة فوراً.
 */

const DDL = `
-- الجداول الأساسية
CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS calculations (
  id serial PRIMARY KEY,
  name text NOT NULL,
  age integer NOT NULL,
  gender text NOT NULL,
  weight double precision NOT NULL,
  height double precision NOT NULL,
  activity_level text NOT NULL,
  goal text NOT NULL,
  is_child boolean NOT NULL DEFAULT false,
  equation text NOT NULL,
  bmr double precision NOT NULL,
  tdee double precision NOT NULL,
  bmi double precision NOT NULL,
  target_calories double precision,
  needs_specialist boolean NOT NULL DEFAULT false,
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS subscriptions (
  id serial PRIMARY KEY,
  name text NOT NULL,
  age integer NOT NULL,
  gender text NOT NULL,
  weight double precision NOT NULL,
  height double precision NOT NULL,
  phone text NOT NULL,
  goal text NOT NULL,
  package_id text NOT NULL,
  payment_method text NOT NULL,
  payment_reference text,
  inbody_file text,
  front_photo text,
  side_photo text,
  back_photo text,
  paid_amount double precision NOT NULL DEFAULT 0,
  remaining_amount double precision NOT NULL DEFAULT 0,
  remaining_due boolean NOT NULL DEFAULT false,
  payment_receipt text,
  notes text,
  status text NOT NULL DEFAULT 'pending',
  training_type text NOT NULL DEFAULT 'online',
  has_chronic_condition boolean NOT NULL DEFAULT false,
  chronic_disease text,
  diabetes_type text,
  medications text,
  diagnosis_duration text,
  doctor_phone text,
  waist_cm double precision,
  abdomen_cm double precision,
  hips_cm double precision,
  chest_cm double precision,
  arm_cm double precision,
  thigh_cm double precision,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS foods (
  id serial PRIMARY KEY,
  name text NOT NULL,
  name_en text,
  category text NOT NULL,
  kcal double precision NOT NULL,
  protein double precision NOT NULL,
  carbs double precision NOT NULL,
  fats double precision NOT NULL,
  fiber double precision NOT NULL DEFAULT 0,
  state text,
  notes text,
  is_custom boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS exercises (
  id serial PRIMARY KEY,
  name text NOT NULL,
  muscle_group text NOT NULL,
  is_custom boolean NOT NULL DEFAULT false,
  video_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS transformations (
  id serial PRIMARY KEY,
  client_name text NOT NULL,
  duration text NOT NULL,
  before_image text NOT NULL,
  after_image text NOT NULL,
  weight_before text,
  weight_after text,
  body_fat_before text,
  body_fat_after text,
  muscle_before text,
  muscle_after text,
  story text,
  story_author text,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS diet_plans (
  id serial PRIMARY KEY,
  client_name text NOT NULL,
  calculation_id integer,
  target_calories double precision NOT NULL,
  target_protein double precision NOT NULL,
  target_carbs double precision NOT NULL,
  target_fats double precision NOT NULL,
  meals jsonb NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS workout_plans (
  id serial PRIMARY KEY,
  diet_plan_id integer,
  client_name text NOT NULL,
  days jsonb NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS workout_progress (
  id serial PRIMARY KEY,
  intake_id integer NOT NULL,
  day_title text NOT NULL,
  exercise_name text NOT NULL,
  weight_kg double precision NOT NULL DEFAULT 0,
  sets integer NOT NULL,
  reps integer NOT NULL,
  rest_seconds integer NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS workout_progress_intake_exercise_created_idx
  ON workout_progress (intake_id, exercise_name, created_at DESC);
CREATE TABLE IF NOT EXISTS daily_meal_states (
  id serial PRIMARY KEY,
  intake_id integer NOT NULL,
  diet_plan_id integer NOT NULL,
  logged_date text NOT NULL,
  meal_key text NOT NULL,
  meal_name text NOT NULL,
  items jsonb NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  removed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS daily_meal_states_unique_idx
  ON daily_meal_states (intake_id, diet_plan_id, logged_date, meal_key);
CREATE TABLE IF NOT EXISTS daily_water_logs (
  id serial PRIMARY KEY,
  intake_id integer NOT NULL,
  logged_date text NOT NULL,
  cups integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS daily_water_logs_unique_idx
  ON daily_water_logs (intake_id, logged_date);
CREATE TABLE IF NOT EXISTS intakes (
  id serial PRIMARY KEY,
  name text NOT NULL,
  phone text NOT NULL,
  age integer NOT NULL,
  gender text NOT NULL,
  height double precision NOT NULL,
  weight double precision NOT NULL,
  goal text NOT NULL,
  training_days integer NOT NULL,
  activity_level text NOT NULL,
  neat integer NOT NULL DEFAULT 0,
  injuries text,
  diet_preferences text,
  bmr double precision NOT NULL,
  tdee double precision NOT NULL,
  target_calories double precision NOT NULL,
  target_protein double precision NOT NULL,
  target_carbs double precision NOT NULL,
  target_fats double precision NOT NULL,
  status text NOT NULL DEFAULT 'new',
  targets_confirmed boolean NOT NULL DEFAULT false,
  training_type text NOT NULL DEFAULT 'floor',
  floor_package_id text,
  inbody_file text,
  front_photo text,
  side_photo text,
  back_photo text,
  paid_amount double precision NOT NULL DEFAULT 0,
  remaining_amount double precision NOT NULL DEFAULT 0,
  remaining_due boolean NOT NULL DEFAULT false,
  has_chronic_condition boolean NOT NULL DEFAULT false,
  chronic_disease text,
  diabetes_type text,
  medications text,
  diagnosis_duration text,
  doctor_phone text,
  waist_cm double precision,
  abdomen_cm double precision,
  hips_cm double precision,
  chest_cm double precision,
  arm_cm double precision,
  thigh_cm double precision,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS checkins (
  id serial PRIMARY KEY,
  intake_id integer NOT NULL,
  weight double precision NOT NULL,
  compliance integer NOT NULL,
  notes text,
  questions text,
  coach_reply text,
  waist_cm double precision,
  abdomen_cm double precision,
  hips_cm double precision,
  chest_cm double precision,
  arm_cm double precision,
  thigh_cm double precision,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS meal_logs (
  id serial PRIMARY KEY,
  intake_id integer NOT NULL,
  logged_date text NOT NULL,
  kind text NOT NULL,
  meal_type text NOT NULL DEFAULT 'سناك',
  name text NOT NULL,
  grams double precision,
  calories double precision NOT NULL,
  protein double precision NOT NULL,
  carbs double precision NOT NULL,
  fats double precision NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS recipes (
  id serial PRIMARY KEY,
  name text NOT NULL,
  name_en text,
  category text NOT NULL,
  ingredients jsonb NOT NULL,
  steps text,
  calories double precision NOT NULL,
  protein double precision NOT NULL,
  carbs double precision NOT NULL,
  fats double precision NOT NULL,
  fiber double precision NOT NULL DEFAULT 0,
  image text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- أعمدة لاحقة قد تكون ناقصة في قواعد قديمة (إضافة فقط)
ALTER TABLE foods ADD COLUMN IF NOT EXISTS name_en text;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS fiber double precision NOT NULL DEFAULT 0;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS state text;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE foods ADD COLUMN IF NOT EXISTS kcal double precision;
ALTER TABLE transformations ADD COLUMN IF NOT EXISTS weight_before text;
ALTER TABLE transformations ADD COLUMN IF NOT EXISTS weight_after text;
ALTER TABLE transformations ADD COLUMN IF NOT EXISTS body_fat_before text;
ALTER TABLE transformations ADD COLUMN IF NOT EXISTS body_fat_after text;
ALTER TABLE transformations ADD COLUMN IF NOT EXISTS muscle_before text;
ALTER TABLE transformations ADD COLUMN IF NOT EXISTS muscle_after text;
ALTER TABLE transformations ADD COLUMN IF NOT EXISTS story_author text;
ALTER TABLE transformations ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE transformations ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;
ALTER TABLE diet_plans ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'draft';
ALTER TABLE diet_plans ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE diet_plans ADD COLUMN IF NOT EXISTS calculation_id integer;
ALTER TABLE workout_plans ADD COLUMN IF NOT EXISTS diet_plan_id integer;
ALTER TABLE workout_plans ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE calculations ADD COLUMN IF NOT EXISTS resolved boolean NOT NULL DEFAULT false;
ALTER TABLE diet_plans ADD COLUMN IF NOT EXISTS intake_id integer;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS targets_confirmed boolean NOT NULL DEFAULT false;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS water_goal_liters double precision NOT NULL DEFAULT 2.5;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS water_goal_set boolean NOT NULL DEFAULT false;
ALTER TABLE daily_meal_states ADD COLUMN IF NOT EXISTS removed boolean NOT NULL DEFAULT false;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS training_type text NOT NULL DEFAULT 'floor';
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS floor_package_id text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS inbody_file text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS front_photo text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS side_photo text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS back_photo text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS paid_amount double precision NOT NULL DEFAULT 0;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS remaining_amount double precision NOT NULL DEFAULT 0;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS training_type text NOT NULL DEFAULT 'online';
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS paid_amount double precision NOT NULL DEFAULT 0;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS remaining_amount double precision NOT NULL DEFAULT 0;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS payment_receipt text;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS remaining_due boolean NOT NULL DEFAULT false;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS remaining_due boolean NOT NULL DEFAULT false;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS has_chronic_condition boolean NOT NULL DEFAULT false;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS chronic_disease text;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS diabetes_type text;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS medications text;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS diagnosis_duration text;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS doctor_phone text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS has_chronic_condition boolean NOT NULL DEFAULT false;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS chronic_disease text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS diabetes_type text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS medications text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS diagnosis_duration text;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS doctor_phone text;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS waist_cm double precision;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS abdomen_cm double precision;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS hips_cm double precision;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS chest_cm double precision;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS arm_cm double precision;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS thigh_cm double precision;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS waist_cm double precision;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS abdomen_cm double precision;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS hips_cm double precision;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS chest_cm double precision;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS arm_cm double precision;
ALTER TABLE intakes ADD COLUMN IF NOT EXISTS thigh_cm double precision;
ALTER TABLE checkins ADD COLUMN IF NOT EXISTS waist_cm double precision;
ALTER TABLE checkins ADD COLUMN IF NOT EXISTS abdomen_cm double precision;
ALTER TABLE checkins ADD COLUMN IF NOT EXISTS hips_cm double precision;
ALTER TABLE checkins ADD COLUMN IF NOT EXISTS chest_cm double precision;
ALTER TABLE checkins ADD COLUMN IF NOT EXISTS arm_cm double precision;
ALTER TABLE checkins ADD COLUMN IF NOT EXISTS thigh_cm double precision;
ALTER TABLE exercises ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE workout_plans ADD COLUMN IF NOT EXISTS intake_id integer;
ALTER TABLE meal_logs ADD COLUMN IF NOT EXISTS meal_type text NOT NULL DEFAULT 'سناك';
UPDATE exercises SET name='Lunges' WHERE name='اندفاع (لانجز)';
UPDATE exercises SET name='Bulgarian Split Squat' WHERE name='اندفاع بلغاري';
UPDATE exercises SET name='Romanian Deadlift' WHERE name='ديد لفت روماني';
UPDATE exercises SET name='Seated Calf Raise' WHERE name='رفعة سمانة جالساً';
UPDATE exercises SET name='Front Squat' WHERE name='سكوات أمامي';
UPDATE exercises SET name='Barbell Squat' WHERE name='سكوات بالبار';
UPDATE exercises SET name='Leg Extension' WHERE name='ليج اكستنشن';
UPDATE exercises SET name='Seated Leg Curl' WHERE name='ليج كيرل جالس';
UPDATE exercises SET name='Hip Thrust' WHERE name='هيب ثراست';
UPDATE exercises SET name='Leg Press' WHERE name='ليغ برس';
UPDATE exercises SET muscle_group='Lower Body / Leg Warm-up'
  WHERE name='World''s Greatest Stretch' AND muscle_group='Warm-up';
`;

let promise: Promise<void> | null = null;

/** يشغّل المزامنة مرة واحدة في عمر العملية — idempotent وآمن تماماً */
export function ensureSchema(): Promise<void> {
  if (!promise) {
    promise = (pgliteClient
      ? pgliteClient.exec(DDL).then(() => undefined)
      : db.execute(sql.raw(DDL)).then(() => undefined)
    )
      .then(() => undefined)
      .catch((error) => {
        promise = null;
        throw error;
      });
  }
  return promise;
}
