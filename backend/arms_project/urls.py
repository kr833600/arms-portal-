from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, HttpResponse
from django.urls import include, path, re_path


def spa(request):
    """Serve the built React app for every address that is not /api, /admin or /static."""
    index = settings.FRONTEND_DIST / 'index.html'
    if not index.exists():
        return HttpResponse('The React build was not found. Run "npm run build" in the frontend folder.',
                            status=404)
    response = FileResponse(open(index, 'rb'), content_type='text/html')
    response['Cache-Control'] = 'no-cache'
    return response


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('portal.urls')),
    re_path(r'^(?!api/|admin/|static/).*$', spa),
]
