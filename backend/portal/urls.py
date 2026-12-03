from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register('chapters', views.ChapterViewSet, basename='chapter')
router.register('events', views.EventViewSet, basename='event')
router.register('mentorship', views.MentorshipViewSet, basename='mentorship')
router.register('donations', views.DonationViewSet, basename='donation')
router.register('departments', views.DepartmentViewSet, basename='department')

urlpatterns = [
    path('auth/csrf/', views.csrf),
    path('auth/login/', views.LoginView.as_view()),
    path('auth/register/', views.RegisterView.as_view()),
    path('auth/logout/', views.LogoutView.as_view()),
    path('auth/me/', views.MeView.as_view()),
    path('auth/export/', views.ExportDataView.as_view()),
    path('auth/erase/', views.EraseAccountView.as_view()),
    path('public/stats/', views.public_stats),
    path('dashboard/', views.DashboardView.as_view()),
    path('mentors/', views.alumni_mentors),
    path('', include(router.urls)),
]
