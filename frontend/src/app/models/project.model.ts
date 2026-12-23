export type ProjectStatus = "IN_PROGRESS" | "COMPLETED" | "OVERDUE";
export type ProjectPriority = "LOW" | "MEDIUM" | "HIGH";
export interface Client { id: number; name: string; company: string; email: string; }
export interface Deliverable { id: number; title: string; description: string; due_date: string; simulated_file_name: string; is_completed: boolean; }
export interface ClientComment { id: number; author_name: string; message: string; created_at: string; }
export interface Project {
  id: number; title: string; description: string; client: number; client_detail: Client;
  priority: ProjectPriority; status: ProjectStatus; start_date: string; due_date: string;
  progress_percentage: number; is_overdue: boolean; deliverables: Deliverable[]; comments: ClientComment[];
}
export interface DashboardSummary {
  total: number; in_progress: number; completed: number; overdue: number; avg_progress: number;
  alerts: { id: number; title: string; due_date: string; days_late: number }[];
}
