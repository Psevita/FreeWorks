from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

class Client(models.Model):
    name = models.CharField(max_length=120)
    company = models.CharField(max_length=120, blank=True)
    email = models.EmailField(blank=True)
    class Meta: ordering = ["name"]
    def __str__(self): return f"{self.name} ({self.company})" if self.company else self.name

class ProjectQuerySet(models.QuerySet):
    def active(self): return self.filter(status=Project.Status.IN_PROGRESS)
    def completed(self): return self.filter(status=Project.Status.COMPLETED)
    def overdue(self):
        today = timezone.localdate()
        return self.filter(models.Q(status=Project.Status.OVERDUE) | (models.Q(due_date__lt=today) & ~models.Q(status=Project.Status.COMPLETED)))

class Project(models.Model):
    class Priority(models.TextChoices):
        LOW = "LOW", "Baja"; MEDIUM = "MEDIUM", "Media"; HIGH = "HIGH", "Alta"
    class Status(models.TextChoices):
        IN_PROGRESS = "IN_PROGRESS", "En progreso"; COMPLETED = "COMPLETED", "Finalizado"; OVERDUE = "OVERDUE", "Atrasado"
    title = models.CharField(max_length=160)
    description = models.TextField()
    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name="projects")
    freelancers = models.ManyToManyField(settings.AUTH_USER_MODEL, blank=True, related_name="assigned_projects")
    priority = models.CharField(max_length=10, choices=Priority.choices, default=Priority.MEDIUM)
    status = models.CharField(max_length=15, choices=Status.choices, default=Status.IN_PROGRESS)
    start_date = models.DateField(default=timezone.localdate)
    due_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    objects = ProjectQuerySet.as_manager()
    class Meta: ordering = ["-created_at"]
    def clean(self):
        if self.due_date and self.start_date and self.due_date < self.start_date:
            raise ValidationError({"due_date": "La fecha límite no puede ser anterior al inicio."})
    @property
    def progress_percentage(self) -> int:
        total = self.deliverables.count()
        if total == 0: return 100 if self.status == self.Status.COMPLETED else 0
        return round((self.deliverables.filter(is_completed=True).count() / total) * 100)
    @property
    def is_overdue(self) -> bool:
        if self.status == self.Status.COMPLETED: return False
        return self.status == self.Status.OVERDUE or self.due_date < timezone.localdate()
    def __str__(self): return self.title

class Deliverable(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="deliverables")
    title = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    due_date = models.DateField()
    simulated_file_name = models.CharField(max_length=200)
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta: ordering = ["due_date", "id"]

class ClientComment(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="comments")
    author_name = models.CharField(max_length=120)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta: ordering = ["-created_at"]
