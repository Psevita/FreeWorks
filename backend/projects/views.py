from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view
from rest_framework.response import Response
from .models import Client, Deliverable, Project
from .serializers import ClientCommentSerializer, ClientSerializer, DeliverableSerializer, ProjectSerializer
from .services import refresh_overdue_flags, transition_project_status

class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.all(); serializer_class = ClientSerializer

class ProjectViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectSerializer
    def get_queryset(self):
        refresh_overdue_flags()
        qs = Project.objects.select_related("client").prefetch_related("deliverables", "comments")
        p = self.request.query_params
        if p.get("client"): qs = qs.filter(client_id=p["client"])
        if p.get("status"): qs = qs.filter(status=p["status"])
        if p.get("priority"): qs = qs.filter(priority=p["priority"])
        if p.get("bucket") == "active": qs = qs.active()
        elif p.get("bucket") == "delivered": qs = qs.completed()
        elif p.get("bucket") == "pending": qs = qs.overdue()
        q = p.get("q", "").strip()
        if q:
            qs = qs.filter(Q(title__icontains=q) | Q(description__icontains=q) | Q(deliverables__title__icontains=q) | Q(deliverables__simulated_file_name__icontains=q)).distinct()
        return qs
    @action(detail=True, methods=["patch"], url_path="status")
    def set_status(self, request, pk=None):
        project = self.get_object()
        try: transition_project_status(project, request.data.get("status"))
        except ValueError as e: return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(self.get_serializer(project).data)
    @action(detail=True, methods=["post"], url_path="deliverables")
    def add_deliverable(self, request, pk=None):
        project = self.get_object()
        s = DeliverableSerializer(data=request.data); s.is_valid(raise_exception=True); s.save(project=project)
        return Response(self.get_serializer(project).data, status=status.HTTP_201_CREATED)
    @action(detail=True, methods=["patch"], url_path=r"deliverables/(?P<deliverable_id>\d+)/toggle")
    def toggle_deliverable(self, request, pk=None, deliverable_id=None):
        project = self.get_object()
        d = get_object_or_404(Deliverable, pk=deliverable_id, project=project)
        d.is_completed = not d.is_completed; d.save(update_fields=["is_completed"])
        return Response(self.get_serializer(project).data)
    @action(detail=True, methods=["post"], url_path="comments")
    def add_comment(self, request, pk=None):
        project = self.get_object()
        s = ClientCommentSerializer(data=request.data); s.is_valid(raise_exception=True); s.save(project=project)
        return Response(self.get_serializer(project).data, status=status.HTTP_201_CREATED)

@api_view(["GET"])
def dashboard_summary(request):
    refresh_overdue_flags()
    projects = list(Project.objects.prefetch_related("deliverables"))
    total = len(projects)
    in_progress = sum(1 for p in projects if p.status == Project.Status.IN_PROGRESS)
    completed = sum(1 for p in projects if p.status == Project.Status.COMPLETED)
    overdue = sum(1 for p in projects if p.status == Project.Status.OVERDUE)
    avg_progress = round(sum(p.progress_percentage for p in projects) / total) if total else 0
    alerts = [{"id": p.id, "title": p.title, "due_date": p.due_date.isoformat(), "days_late": (timezone.localdate() - p.due_date).days} for p in projects if p.is_overdue]
    return Response({"total": total, "in_progress": in_progress, "completed": completed, "overdue": overdue, "avg_progress": avg_progress, "alerts": alerts})
