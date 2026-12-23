import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpParams } from "@angular/common/http";
import { Client, DashboardSummary, Project, ProjectStatus } from "../models/project.model";

@Injectable({ providedIn: "root" })
export class ProjectsApiService {
  private http = inject(HttpClient);
  private baseUrl = "/api";
  getSummary() { return this.http.get<DashboardSummary>(`${this.baseUrl}/dashboard/summary/`); }
  getClients() { return this.http.get<Client[]>(`${this.baseUrl}/clients/`); }
  getProjects(filters: Record<string, string | undefined>) {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => { if (v) params = params.set(k, v); });
    return this.http.get<Project[]>(`${this.baseUrl}/projects/`, { params });
  }
  createProject(payload: Partial<Project>) { return this.http.post<Project>(`${this.baseUrl}/projects/`, payload); }
  updateStatus(id: number, status: ProjectStatus) { return this.http.patch<Project>(`${this.baseUrl}/projects/${id}/status/`, { status }); }
  addDeliverable(id: number, payload: { title: string; description: string; due_date: string; simulated_file_name: string }) {
    return this.http.post<Project>(`${this.baseUrl}/projects/${id}/deliverables/`, payload);
  }
  toggleDeliverable(projectId: number, deliverableId: number) {
    return this.http.patch<Project>(`${this.baseUrl}/projects/${projectId}/deliverables/${deliverableId}/toggle/`, {});
  }
  addComment(id: number, payload: { author_name: string; message: string }) {
    return this.http.post<Project>(`${this.baseUrl}/projects/${id}/comments/`, payload);
  }
}
