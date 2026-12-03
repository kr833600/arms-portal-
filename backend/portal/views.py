from decimal import Decimal

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.db.models import Count, Q, Sum
from django.http import JsonResponse
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (Chapter, Department, Donation, Event, EventRegistration,
                     MentorshipRequest, Profile)
from .permissions import RBACPermission, get_department_id, get_role
from .serializers import (ChapterSerializer, DepartmentSerializer, DonationSerializer,
                          EventSerializer, LoginSerializer, MentorshipSerializer,
                          ProfileUpdateSerializer, RegisterSerializer, UserSerializer,
                          display_name)

User = get_user_model()


# ---------- scoping helpers (who may see which rows) ----------

def scope_mentorship(user):
    qs = MentorshipRequest.objects.select_related('department', 'mentee', 'mentor')
    role = get_role(user)
    if role == 'ADMIN':
        return qs
    if role == 'MANAGER':
        return qs.filter(department_id=get_department_id(user))
    return qs.filter(Q(mentee=user) | Q(mentor=user))


def scope_donations(user):
    qs = Donation.objects.select_related('department', 'donor')
    role = get_role(user)
    if role == 'ADMIN':
        return qs
    if role == 'MANAGER':
        return qs.filter(department_id=get_department_id(user))
    return qs.filter(donor=user)


# ---------- authentication ----------

@ensure_csrf_cookie
def csrf(request):
    return JsonResponse({'detail': 'CSRF cookie set.'})


@method_decorator(csrf_protect, name='dispatch')
class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        s = LoginSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = authenticate(request, username=s.validated_data['username'],
                            password=s.validated_data['password'])
        if user is None:
            return Response({'detail': 'Invalid username or password.'},
                            status=status.HTTP_401_UNAUTHORIZED)
        login(request, user)
        return Response(UserSerializer(user).data)


@method_decorator(csrf_protect, name='dispatch')
class RegisterView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        s = RegisterSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = s.save()
        login(request, user)
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LogoutView(APIView):
    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        s = ProfileUpdateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        data = s.validated_data
        user, profile = request.user, request.user.profile
        for field in ('first_name', 'email'):
            if field in data:
                setattr(user, field, data[field])
        for field in ('program', 'current_employer', 'city', 'graduation_year'):
            if field in data:
                setattr(profile, field, data[field])
        user.save()
        profile.save()
        return Response(UserSerializer(user).data)


class ExportDataView(APIView):
    """Right of access: everything stored about the signed-in user."""

    def get(self, request):
        u = request.user
        return Response({
            'account': UserSerializer(u).data,
            'mentorship_requests': list(u.mentorship_requests.values(
                'topic', 'message', 'status', 'created_at')),
            'donations': list(u.donations.values(
                'reference', 'amount', 'purpose', 'status', 'created_at')),
            'event_registrations': list(u.event_registrations.values(
                'event__title', 'registered_at')),
        })


class EraseAccountView(APIView):
    """Right to erasure. Donation rows stay for accounting, with the donor link removed."""

    def post(self, request):
        user = request.user
        if user.is_superuser:
            raise PermissionDenied('Super Admin accounts cannot be erased from the portal.')
        if not user.check_password(request.data.get('password', '')):
            raise ValidationError({'password': 'Password is incorrect.'})
        logout(request)
        user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---------- public landing page numbers (aggregates only) ----------

@api_view(['GET'])
@permission_classes([AllowAny])
def public_stats(request):
    received = Donation.objects.filter(status='RECEIVED').aggregate(t=Sum('amount'))['t'] or Decimal('0')
    return Response({
        'alumni': Profile.objects.filter(user_type='ALUMNI').count(),
        'chapters': Chapter.objects.count(),
        'upcoming_events': Event.objects.filter(status='OPEN', starts_at__gte=timezone.now()).count(),
        'mentorships_completed': MentorshipRequest.objects.filter(status='COMPLETED').count(),
        'funds_received': str(received),
    })


# ---------- dashboard ----------

class DashboardView(APIView):
    def get(self, request):
        user = request.user
        role = get_role(user)
        mentorship, donations = scope_mentorship(user), scope_donations(user)
        received = donations.filter(status='RECEIVED').aggregate(t=Sum('amount'))['t'] or Decimal('0')
        upcoming = Event.objects.filter(status='OPEN', starts_at__gte=timezone.now())

        activity = []
        for m in mentorship.order_by('-created_at')[:6]:
            activity.append({'type': 'mentorship', 'id': m.id, 'title': m.topic,
                             'status': m.status, 'when': m.created_at})
        for d in donations.order_by('-created_at')[:6]:
            activity.append({'type': 'donations', 'id': d.id, 'title': f'{d.reference} - Rs {d.amount}',
                             'status': d.status, 'when': d.created_at})
        for e in upcoming.order_by('starts_at')[:6]:
            activity.append({'type': 'events', 'id': e.id, 'title': e.title,
                             'status': e.status, 'when': e.starts_at})
        activity.sort(key=lambda a: a['when'], reverse=True)

        return Response({
            'scope': {'ADMIN': 'all departments', 'MANAGER': 'your department',
                      'MEMBER': 'your records'}[role],
            'kpis': [
                {'key': 'chapters', 'label': 'Alumni chapters', 'value': Chapter.objects.count()},
                {'key': 'events', 'label': 'Upcoming events', 'value': upcoming.count()},
                {'key': 'mentorship', 'label': 'Mentorship requests', 'value': mentorship.count()},
                {'key': 'pending', 'label': 'Awaiting a decision',
                 'value': mentorship.filter(status='PENDING').count()},
                {'key': 'pledged', 'label': 'Pledges not yet received',
                 'value': donations.filter(status='PLEDGED').count()},
                {'key': 'received', 'label': 'Contributions received (Rs)', 'value': str(received)},
            ],
            'recent': activity[:8],
        })


# ---------- core resources ----------

class BaseViewSet(viewsets.ModelViewSet):
    permission_classes = [RBACPermission]
    dept_code = None
    member_can_create = False

    def get_queryset(self):
        qs = self.scope()
        status_value = self.request.query_params.get('status')
        if status_value and 'status' in [f.name for f in qs.model._meta.fields]:
            qs = qs.filter(status=status_value)
        return qs

    def get_serializer_context(self):
        return {**super().get_serializer_context(), 'request': self.request}

    def _department(self):
        return Department.objects.get(code=self.dept_code)

    def _check_create_scope(self):
        user = self.request.user
        if get_role(user) == 'MANAGER' and get_department_id(user) != self._department().id:
            raise PermissionDenied('Managers can only create records in their own department.')


class ChapterViewSet(BaseViewSet):
    serializer_class = ChapterSerializer
    dept_code = 'ALC'
    search_fields = ['name', 'city', 'president_name']
    ordering_fields = ['name', 'city', 'established_year']

    def scope(self):
        return Chapter.objects.select_related('department').annotate(member_total=Count('members'))

    def perform_create(self, serializer):
        self._check_create_scope()
        serializer.save(department=self._department())

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def join(self, request, pk=None):
        chapter = self.get_object()
        request.user.profile.chapter = chapter
        request.user.profile.save()
        return Response(self.get_serializer(self.scope().get(pk=chapter.pk)).data)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def leave(self, request, pk=None):
        chapter = self.get_object()
        if request.user.profile.chapter_id == chapter.id:
            request.user.profile.chapter = None
            request.user.profile.save()
        return Response(self.get_serializer(self.scope().get(pk=chapter.pk)).data)


class EventViewSet(BaseViewSet):
    serializer_class = EventSerializer
    dept_code = 'EVT'
    search_fields = ['title', 'venue', 'description']
    ordering_fields = ['starts_at', 'title', 'capacity']

    def scope(self):
        return Event.objects.select_related('department', 'chapter')

    def perform_create(self, serializer):
        self._check_create_scope()
        serializer.save(department=self._department(), created_by=self.request.user)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def register(self, request, pk=None):
        event = self.get_object()
        if event.status != 'OPEN':
            raise ValidationError({'detail': 'Registration is not open for this event.'})
        if event.starts_at <= timezone.now():
            raise ValidationError({'detail': 'This event has already started.'})
        if event.registrations.count() >= event.capacity:
            raise ValidationError({'detail': 'This event is full.'})
        EventRegistration.objects.get_or_create(event=event, user=request.user)
        return Response(self.get_serializer(event).data)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def unregister(self, request, pk=None):
        event = self.get_object()
        EventRegistration.objects.filter(event=event, user=request.user).delete()
        return Response(self.get_serializer(event).data)


class MentorshipViewSet(BaseViewSet):
    serializer_class = MentorshipSerializer
    dept_code = 'MEN'
    member_can_create = True
    search_fields = ['topic', 'message', 'mentee__username', 'mentee__first_name']
    ordering_fields = ['created_at', 'status', 'topic']

    def scope(self):
        return scope_mentorship(self.request.user)

    def perform_create(self, serializer):
        self._check_create_scope()
        serializer.save(department=self._department(), mentee=self.request.user)


class DonationViewSet(BaseViewSet):
    serializer_class = DonationSerializer
    dept_code = 'GIV'
    member_can_create = True
    search_fields = ['reference', 'donor__username', 'donor__first_name']
    ordering_fields = ['created_at', 'amount', 'status']

    def scope(self):
        return scope_donations(self.request.user)

    def perform_create(self, serializer):
        self._check_create_scope()
        serializer.save(department=self._department(), donor=self.request.user)


class DepartmentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    pagination_class = None

    @action(detail=True, methods=['get'])
    def records(self, request, pk=None):
        """Nested sub-resource: /api/departments/{id}/records/ (managers and admins only)."""
        role = get_role(request.user)
        dept = self.get_object()
        if role == 'MEMBER' or (role == 'MANAGER' and get_department_id(request.user) != dept.id):
            raise PermissionDenied('You cannot view this department.')
        return Response({
            'department': dept.code,
            'chapters': dept.chapters.count(),
            'events': dept.events.count(),
            'mentorship_requests': dept.mentorship_requests.count(),
            'donations': dept.donations.count(),
        })


@api_view(['GET'])
def alumni_mentors(request):
    """Alumni who can be assigned as mentors (managers and admins only)."""
    if get_role(request.user) == 'MEMBER':
        raise PermissionDenied('Only managers can assign mentors.')
    users = User.objects.filter(profile__user_type='ALUMNI', is_active=True).select_related('profile')
    return Response([{'id': u.id, 'name': display_name(u),
                      'detail': u.profile.current_employer} for u in users])
