export interface Profile {
  id: string;
  full_name: string;
  role: 'student' | 'admin';
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description: string | null;
  sort_order: number;
}

export interface Course {
  id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  specialization: string | null;
  semester: number;
  level: string | null;
  cover_image_url: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  category?: Pick<Category, 'name' | 'slug' | 'icon'> | null;
}

export interface Unit {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  sort_order: number;
  created_at: string;
}

export interface Lesson {
  id: string;
  unit_id: string;
  title: string;
  content: string | null;
  sort_order: number;
  created_at: string;
}

export interface Material {
  id: string;
  course_id: string;
  unit_id: string | null;
  title: string;
  file_path: string;
  file_size: number | null;
  created_at: string;
}

export interface Enrollment {
  id: string;
  user_id: string;
  course_id: string;
  created_at: string;
}

export interface ProgressRow {
  id: string;
  user_id: string;
  lesson_id: string;
  completed_at: string;
}

export interface QuizResult {
  id: string;
  user_id: string;
  course_id: string | null;
  title: string;
  score: number;
  total: number;
  created_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  course_id: string | null;
  title: string;
  mode: string;
  message_count: number;
  created_at: string;
}
