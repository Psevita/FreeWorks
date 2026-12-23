from django.contrib import admin
from .models import Client, ClientComment, Deliverable, Project
admin.site.register([Client, Project, Deliverable, ClientComment])
