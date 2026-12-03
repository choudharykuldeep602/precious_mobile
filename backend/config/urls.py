from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from django.views.static import serve

FRONTEND = settings.FRONTEND_DIR

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("shop.urls")),
    # The frontend folder is served by Django, so one command runs everything.
    path("", serve, {"path": "index.html", "document_root": FRONTEND}),
    path("login.html", serve, {"path": "login.html", "document_root": FRONTEND}),
    path("css/<path:path>", serve, {"document_root": FRONTEND / "css"}),
    path("js/<path:path>", serve, {"document_root": FRONTEND / "js"}),
    path("images/<path:path>", serve, {"document_root": FRONTEND / "images"}),
]
