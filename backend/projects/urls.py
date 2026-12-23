from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import ClientViewSet, ProjectViewSet, dashboard_summary
router = DefaultRouter()
router.register(r"clients", ClientViewSet, basename="client")
router.register(r"projects", ProjectViewSet, basename="project")
urlpatterns = [path("", include(router.urls)), path("dashboard/summary/", dashboard_summary, name="dashboard-summary")]
