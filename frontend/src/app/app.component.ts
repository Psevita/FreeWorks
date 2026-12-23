import { Component, OnInit, inject, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { ProjectsApiService } from "./services/projects-api.service";
import { Client, DashboardSummary, Project, ProjectStatus } from "./models/project.model";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <main class="shell">
      <header class="topbar">
        <div><h1>FreeWorks · Panel Freelancer</h1><p class="muted">MVP de proyectos y entregables</p></div>
        <button class="btn primary" (click)="showCreate.set(!showCreate())">{{ showCreate() ? "Cerrar" : "+ Nuevo proyecto" }}</button>
      </header>
      @if (summary(); as s) {
        @if (s.alerts.length > 0) {
          <section class="alert-banner"><strong>Atrasos ({{ s.alerts.length }}):</strong>@for (a of s.alerts; track a.id) {<span>{{ a.title }} ({{ a.days_late }}d)</span>}</section>
        }
        <section class="kpis">
          <article class="card"><span>Activos</span><strong>{{ s.in_progress }}</strong></article>
          <article class="card"><span>Finalizados</span><strong>{{ s.completed }}</strong></article>
          <article class="card"><span>Atrasados</span><strong>{{ s.overdue }}</strong></article>
          <article class="card"><span>Avance</span><strong>{{ s.avg_progress }}%</strong><div class="bar"><div [style.width.%]="s.avg_progress"></div></div></article>
        </section>
      }
      @if (showCreate()) {
        <form class="card form-grid" [formGroup]="projectForm" (ngSubmit)="submitProject()">
          <input placeholder="Título *" formControlName="title" />
          <select formControlName="client"><option value="">Cliente *</option>@for (c of clients(); track c.id) {<option [value]="c.id">{{ c.name }}</option>}</select>
          <select formControlName="priority"><option value="LOW">Baja</option><option value="MEDIUM">Media</option><option value="HIGH">Alta</option></select>
          <input type="date" formControlName="due_date" />
          <textarea class="full" rows="2" placeholder="Descripción *" formControlName="description"></textarea>
          <button class="btn primary full" [disabled]="projectForm.invalid">Guardar proyecto</button>
        </form>
      }
      <section class="filters card" [formGroup]="filterForm">
        <input placeholder="Buscar proyecto o entregable..." formControlName="q" />
        <select formControlName="client"><option value="">Clientes</option>@for (c of clients(); track c.id) {<option [value]="c.id">{{ c.name }}</option>}</select>
        <select formControlName="status"><option value="">Estados</option><option value="IN_PROGRESS">En progreso</option><option value="COMPLETED">Finalizado</option><option value="OVERDUE">Atrasado</option></select>
        <select formControlName="priority"><option value="">Prioridades</option><option value="HIGH">Alta</option><option value="MEDIUM">Media</option><option value="LOW">Baja</option></select>
        <button class="btn" type="button" (click)="reload()">Filtrar</button>
      </section>
      <section class="grid-main">
        <div class="list">
          @for (p of projects(); track p.id) {
            <article class="card item" [class.selected]="selected()?.id === p.id" (click)="select(p)">
              <div class="row"><h3>{{ p.title }}</h3><span class="badge">{{ statusLabel(p.status) }}</span></div>
              <p class="muted">{{ p.client_detail.name }} · Vence {{ p.due_date }} · {{ p.progress_percentage }}%</p>
            </article>
          }
        </div>
        @if (selected(); as cur) {
          <aside class="card detail">
            <h2>{{ cur.title }}</h2><p>{{ cur.description }}</p>
            <select [value]="cur.status" (change)="changeStatus(cur.id, $any($event.target).value)">
              <option value="IN_PROGRESS">En progreso</option><option value="COMPLETED">Finalizado</option><option value="OVERDUE">Atrasado</option>
            </select>
            <h3>Entregables</h3>
            @for (d of cur.deliverables; track d.id) {
              <label><input type="checkbox" [checked]="d.is_completed" (change)="toggleDeliv(cur.id, d.id)" /> {{ d.title }} ({{ d.simulated_file_name }})</label>
            }
            <form [formGroup]="deliverableForm" (ngSubmit)="submitDeliverable(cur.id)" class="stack">
              <input placeholder="Entregable *" formControlName="title" />
              <input placeholder="Archivo simulado *" formControlName="simulated_file_name" />
              <input type="date" formControlName="due_date" />
              <button class="btn" [disabled]="deliverableForm.invalid">Agregar entregable</button>
            </form>
            <h3>Comentarios</h3>
            @for (c of cur.comments; track c.id) {<div class="comment"><strong>{{ c.author_name }}</strong><p>{{ c.message }}</p></div>}
            <form [formGroup]="commentForm" (ngSubmit)="submitComment(cur.id)" class="stack">
              <input placeholder="Cliente *" formControlName="author_name" />
              <textarea rows="2" placeholder="Comentario *" formControlName="message"></textarea>
              <button class="btn" [disabled]="commentForm.invalid">Comentar</button>
            </form>
          </aside>
        }
      </section>
    </main>
  `,
  styles: [`.shell{max-width:1160px;margin:0 auto;padding:20px;font-family:system-ui;display:grid;gap:14px}.topbar,.row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px}.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.filters{display:grid;grid-template-columns:2fr repeat(3,1fr) auto;gap:8px}.form-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.full{grid-column:1/-1}.grid-main{display:grid;grid-template-columns:1.3fr 1fr;gap:14px;align-items:start}.list,.stack{display:grid;gap:8px}.item{cursor:pointer}.item.selected{border-color:#0f172a}.bar{height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-top:6px}.bar>div{height:100%;background:#2563eb}.alert-banner{background:#fef2f2;color:#991b1b;padding:10px 14px;border-radius:10px;display:flex;gap:10px;flex-wrap:wrap}.badge{padding:3px 9px;border-radius:999px;background:#e0f2fe;font-size:12px}.btn{padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer}.btn.primary{background:#0f172a;color:#fff}.muted{color:#64748b;font-size:13px}@media(max-width:860px){.filters,.grid-main,.form-grid{grid-template-columns:1fr}}`]
})
export class AppComponent implements OnInit {
  private api = inject(ProjectsApiService);
  private fb = inject(FormBuilder);
  summary = signal<DashboardSummary | null>(null);
  clients = signal<Client[]>([]);
  projects = signal<Project[]>([]);
  selected = signal<Project | null>(null);
  showCreate = signal(false);
  filterForm = this.fb.group({ q: [""], client: [""], status: [""], priority: [""] });
  projectForm = this.fb.group({ title: ["", [Validators.required, Validators.minLength(3)]], client: ["", Validators.required], priority: ["MEDIUM", Validators.required], due_date: ["", Validators.required], description: ["", [Validators.required, Validators.minLength(5)]] });
  deliverableForm = this.fb.group({ title: ["", Validators.required], description: [""], due_date: ["", Validators.required], simulated_file_name: ["", Validators.required] });
  commentForm = this.fb.group({ author_name: ["", Validators.required], message: ["", Validators.required] });
  ngOnInit() { this.api.getClients().subscribe((c) => this.clients.set(c)); this.reload(); }
  reload() {
    this.api.getSummary().subscribe((s) => this.summary.set(s));
    this.api.getProjects(this.filterForm.value).subscribe((list) => {
      this.projects.set(list);
      const cur = this.selected();
      this.selected.set(cur ? (list.find((p) => p.id === cur.id) ?? list[0] ?? null) : (list[0] ?? null));
    });
  }
  select(p: Project) { this.selected.set(p); }
  statusLabel(s: ProjectStatus) { return { IN_PROGRESS: "En progreso", COMPLETED: "Finalizado", OVERDUE: "Atrasado" }[s]; }
  submitProject() { if (this.projectForm.invalid) return; this.api.createProject(this.projectForm.value as unknown as Partial<Project>).subscribe(() => { this.projectForm.reset({ priority: "MEDIUM" }); this.showCreate.set(false); this.reload(); }); }
  changeStatus(id: number, status: ProjectStatus) { this.api.updateStatus(id, status).subscribe(() => this.reload()); }
  submitDeliverable(id: number) { if (this.deliverableForm.invalid) return; this.api.addDeliverable(id, this.deliverableForm.value as never).subscribe(() => { this.deliverableForm.reset(); this.reload(); }); }
  toggleDeliv(pid: number, did: number) { this.api.toggleDeliverable(pid, did).subscribe(() => this.reload()); }
  submitComment(id: number) { if (this.commentForm.invalid) return; this.api.addComment(id, this.commentForm.value as never).subscribe(() => { this.commentForm.reset(); this.reload(); }); }
}
