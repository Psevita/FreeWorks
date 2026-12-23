from rest_framework import serializers
from .models import Client, ClientComment, Deliverable, Project

class ClientSerializer(serializers.ModelSerializer):
    class Meta: model = Client; fields = ["id", "name", "company", "email"]

class DeliverableSerializer(serializers.ModelSerializer):
    class Meta: model = Deliverable; fields = ["id","project","title","description","due_date","simulated_file_name","is_completed","created_at"]; read_only_fields = ["project","created_at"]

class ClientCommentSerializer(serializers.ModelSerializer):
    class Meta: model = ClientComment; fields = ["id","project","author_name","message","created_at"]; read_only_fields = ["project","created_at"]

class ProjectSerializer(serializers.ModelSerializer):
    client_detail = ClientSerializer(source="client", read_only=True)
    deliverables = DeliverableSerializer(many=True, read_only=True)
    comments = ClientCommentSerializer(many=True, read_only=True)
    progress_percentage = serializers.IntegerField(read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)
    class Meta:
        model = Project
        fields = ["id","title","description","client","client_detail","priority","status","start_date","due_date","progress_percentage","is_overdue","deliverables","comments","created_at"]
    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        due = attrs.get("due_date", getattr(self.instance, "due_date", None))
        if start and due and due < start:
            raise serializers.ValidationError({"due_date": "La fecha límite no puede ser anterior al inicio."})
        return attrs
