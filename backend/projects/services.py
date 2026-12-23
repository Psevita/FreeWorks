from django.utils import timezone
from .models import Project

def transition_project_status(project: Project, new_status: str) -> Project:
    valid = {c for c, _ in Project.Status.choices}
    if new_status not in valid:
        raise ValueError("Estado de proyecto no válido.")
    if new_status == Project.Status.COMPLETED and project.deliverables.exists():
        project.deliverables.update(is_completed=True)
    project.status = new_status
    project.save(update_fields=["status"])
    return project

def refresh_overdue_flags() -> int:
    today = timezone.localdate()
    return Project.objects.exclude(status=Project.Status.COMPLETED).filter(due_date__lt=today).update(status=Project.Status.OVERDUE)
