export interface Submission {
  id: string;
  name: string;
  student_id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  file_type: string;
  oss_key: string;
  submitted_at: string;
  ip_address: string | null;
}

export interface Admin {
  id: string;
  username: string;
  created_at: string;
}

export interface PaginationResponse {
  items: Submission[];
  total: number;
  page: number;
  page_size: number;
}
