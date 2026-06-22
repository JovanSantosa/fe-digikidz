// API Type definitions matching API_CONTRACT.md

export type Gender = "L" | "P";
export type StudentStatus = "active" | "inactive";
export type FileType = "pdf" | "png" | "pptx";

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// Auth
export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// Age Groups
export interface AgeGroup {
  id: number;
  name: string;
  min_age: number | null;
  max_age: number | null;
  description: string | null;
  levels_count: number;
  students_count: number;
  created_at: string;
  updated_at: string;
}

export interface AgeGroupDetail extends Omit<AgeGroup, "levels_count"> {
  levels: LevelListItem[];
  students_count: number;
}

// Levels
export interface LevelListItem {
  id: number;
  age_group_id: number;
  name: string;
  order: number;
  description: string | null;
  total_weeks: number | null;
  start_week: number | null;
  end_week: number | null;
  students_count: number;
  materials_count: number;
  age_group?: {
    id: number;
    name: string;
  };
}

export interface StudentListItem {
  id: number;
  name: string;
  status: StudentStatus;
}

export interface LevelDetail extends LevelListItem {
  age_group: {
    id: number;
    name: string;
  };
  materials: Material[];
  students: StudentListItem[];
  students_count: number;
}

// Materials
export interface MaterialFile {
  id: number | null;
  material_id: number;
  file_type: FileType | "txt" | null;
  file_name: string | null;
  file_size: number | null;
  file_size_formatted: string;
  file_url: string | null;
  converted_pdf_url: string | null;
  sort_order: number;
  created_at?: string;
}

export interface Material {
  id: number;
  level_id: number;
  week: number;
  title: string;
  description: string | null;
  file_path?: string;
  file_type: FileType | null;
  file_name: string | null;
  file_size: number | null;
  file_size_formatted?: string;
  file_url: string | null;
  files: MaterialFile[];
  files_count: number;
  created_at: string;
  updated_at?: string;
  level?: {
    id: number;
    name: string;
    age_group_id: number;
    total_weeks: number | null;
    age_group: { id: number; name: string } | null;
  } | null;
}

export interface MaterialFilters {
  age_group_id?: number;
  level_id?: number;
  search?: string;
  per_page?: number;
  page?: number;
}

// Students
export interface Student {
  id: number;
  name: string;
  birth_date: string | null;
  gender: Gender | null;
  parent_name: string | null;
  parent_phone: string | null;
  age_group_id: number | null;
  level_id: number | null;
  status: StudentStatus;
  notes: string | null;
  age_group?: { id: number; name: string } | null;
  level?: {
    id: number;
    name: string;
    total_weeks: number | null;
    start_week: number | null;
    end_week: number | null;
  } | null;
}

export interface StudentFilters {
  age_group_id?: number;
  level_id?: number;
  status?: StudentStatus;
  search?: string;
  per_page?: number;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

// Progress
export interface ProgressHistoryItem {
  id: number;
  level_id: number;
  level_name: string | null;
  week: number;
  absolute_week: number;
  completed_at: string;
  notes: string | null;
}

export interface StudentProgress {
  student: { id: number; name: string };
  current_level: {
    id: number;
    name: string;
    total_weeks: number;
    start_week: number | null;
    end_week: number | null;
  } | null;
  completed_weeks: number[];
  current_week: number;
  progress_percentage: number;
  history: ProgressHistoryItem[];
}

// Dashboard
export interface DashboardData {
  total_age_groups: number;
  total_levels: number;
  total_students: number;
  active_students: number;
  inactive_students: number;
  students_by_age_group: {
    age_group_id: number;
    name: string;
    count: number;
  }[];
  students_by_level: {
    level_id: number;
    name: string;
    count: number;
    age_group_name: string;
  }[];
}

// Teaching Sessions (Mengajar)
export interface TeachingSessionListItem {
  id: number;
  session_date: string;
  title: string | null;
  notes: string | null;
  students_count: number;
  created_at: string;
  updated_at: string;
}

export interface StudentSessionDetail {
  id: number;
  name: string;
  status: StudentStatus;
  age_group: { id: number; name: string } | null;
  level: {
    id: number;
    name: string;
    total_weeks: number | null;
    start_week: number | null;
    end_week: number | null;
  } | null;
  progress: {
    current_week: number;
    completed_weeks: number[];
    total_weeks: number;
    percentage: number;
  } | null;
  next_week: number | null;
  next_level_id: number | null;
  session_week: number | null;
  marked_in_session: boolean;
  materials_to_prepare: {
    week: number;
    title: string;
    description: string | null;
    file_type: FileType | null;
    file_name: string | null;
    file_url: string | null;
  }[];
}

export interface TeachingSessionDetail {
  id: number;
  session_date: string;
  title: string | null;
  notes: string | null;
  students_count: number;
  students: StudentSessionDetail[];
  created_at: string;
  updated_at: string;
}
