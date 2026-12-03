from datetime import date

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from rest_framework import serializers

from .models import Chapter, Department, Donation, Event, MentorshipRequest, Profile
from .permissions import get_role

User = get_user_model()


def display_name(user):
    if not user:
        return None
    return user.get_full_name() or user.username


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ['id', 'code', 'name', 'head_name', 'description']


class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    department_code = serializers.SerializerMethodField()
    department_name = serializers.SerializerMethodField()
    user_type = serializers.CharField(source='profile.user_type', read_only=True)
    graduation_year = serializers.IntegerField(source='profile.graduation_year', read_only=True)
    program = serializers.CharField(source='profile.program', read_only=True)
    current_employer = serializers.CharField(source='profile.current_employer', read_only=True)
    city = serializers.CharField(source='profile.city', read_only=True)
    chapter = serializers.IntegerField(source='profile.chapter_id', read_only=True)
    chapter_name = serializers.SerializerMethodField()
    consent_at = serializers.DateTimeField(source='profile.consent_at', read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'email', 'role', 'department_code',
                  'department_name', 'user_type', 'graduation_year', 'program',
                  'current_employer', 'city', 'chapter', 'chapter_name', 'consent_at']

    def get_role(self, obj):
        return get_role(obj)

    def get_department_code(self, obj):
        d = obj.profile.department
        return d.code if d else None

    def get_department_name(self, obj):
        d = obj.profile.department
        return d.name if d else None

    def get_chapter_name(self, obj):
        c = obj.profile.chapter
        return c.name if c else None


class ProfileUpdateSerializer(serializers.Serializer):
    """Right to correction: the user may fix their own details."""
    first_name = serializers.CharField(max_length=60, required=False)
    email = serializers.EmailField(required=False)
    program = serializers.CharField(max_length=100, required=False, allow_blank=True)
    current_employer = serializers.CharField(max_length=120, required=False, allow_blank=True)
    city = serializers.CharField(max_length=80, required=False, allow_blank=True)
    graduation_year = serializers.IntegerField(required=False, allow_null=True)

    def validate_graduation_year(self, value):
        if value is not None and not (1990 <= value <= date.today().year + 6):
            raise serializers.ValidationError('Enter a realistic graduation year.')
        return value


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(min_length=4, max_length=50)
    first_name = serializers.CharField(max_length=60)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    user_type = serializers.ChoiceField(choices=['STUDENT', 'ALUMNI'])
    graduation_year = serializers.IntegerField()
    program = serializers.CharField(max_length=100, required=False, allow_blank=True)
    consent = serializers.BooleanField()

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('This username is already taken.')
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value

    def validate_graduation_year(self, value):
        if not (1990 <= value <= date.today().year + 6):
            raise serializers.ValidationError('Enter a realistic graduation year.')
        return value

    def validate_consent(self, value):
        if not value:
            raise serializers.ValidationError('You must accept the privacy notice to create an account.')
        return value

    def validate(self, data):
        probe = User(username=data['username'], email=data['email'], first_name=data['first_name'])
        validate_password(data['password'], probe)
        return data

    def create(self, data):
        user = User.objects.create_user(
            username=data['username'], email=data['email'],
            first_name=data['first_name'], password=data['password'])
        profile = user.profile
        profile.user_type = data['user_type']
        profile.graduation_year = data['graduation_year']
        profile.program = data.get('program', '')
        profile.consent_given = True
        profile.consent_at = timezone.now()
        profile.save()
        return user


class _TransitionMixin:
    """Only allows a status change that the model's TRANSITIONS table permits."""

    def validate_status(self, value):
        if self.instance is not None and value != self.instance.status:
            allowed = self.Meta.model.TRANSITIONS.get(self.instance.status, [])
            if value not in allowed:
                raise serializers.ValidationError(
                    f'Cannot change status from {self.instance.status} to {value}.')
        return value

    def get_allowed_next(self, obj):
        return self.Meta.model.TRANSITIONS.get(obj.status, [])


class ChapterSerializer(serializers.ModelSerializer):
    department_code = serializers.CharField(source='department.code', read_only=True)
    member_count = serializers.SerializerMethodField()
    is_member = serializers.SerializerMethodField()

    class Meta:
        model = Chapter
        fields = ['id', 'department_code', 'name', 'city', 'country', 'president_name',
                  'established_year', 'description', 'member_count', 'is_member', 'created_at']
        read_only_fields = ['created_at']

    def get_member_count(self, obj):
        return getattr(obj, 'member_total', None) if hasattr(obj, 'member_total') else obj.members.count()

    def get_is_member(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return request.user.profile.chapter_id == obj.id

    def validate_established_year(self, value):
        if value > date.today().year:
            raise serializers.ValidationError('Established year cannot be in the future.')
        return value


class EventSerializer(_TransitionMixin, serializers.ModelSerializer):
    department_code = serializers.CharField(source='department.code', read_only=True)
    chapter_name = serializers.SerializerMethodField()
    registered_count = serializers.SerializerMethodField()
    is_registered = serializers.SerializerMethodField()
    allowed_next = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = ['id', 'department_code', 'chapter', 'chapter_name', 'title', 'description',
                  'venue', 'starts_at', 'capacity', 'status', 'registered_count',
                  'is_registered', 'allowed_next', 'created_at']
        read_only_fields = ['created_at']

    def get_chapter_name(self, obj):
        return obj.chapter.name if obj.chapter else None

    def get_registered_count(self, obj):
        return obj.registrations.count()

    def get_is_registered(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        return obj.registrations.filter(user=request.user).exists()

    def validate_starts_at(self, value):
        if self.instance is None and value <= timezone.now():
            raise serializers.ValidationError('The event must start in the future.')
        return value

    def validate_capacity(self, value):
        if self.instance is not None and value < self.instance.registrations.count():
            raise serializers.ValidationError('Capacity cannot be lower than current registrations.')
        return value


class MentorshipSerializer(_TransitionMixin, serializers.ModelSerializer):
    department_code = serializers.CharField(source='department.code', read_only=True)
    mentee_name = serializers.SerializerMethodField()
    mentor_name = serializers.SerializerMethodField()
    allowed_next = serializers.SerializerMethodField()

    class Meta:
        model = MentorshipRequest
        fields = ['id', 'department_code', 'mentee', 'mentee_name', 'mentor', 'mentor_name',
                  'topic', 'message', 'status', 'allowed_next', 'created_at', 'updated_at']
        read_only_fields = ['mentee', 'created_at', 'updated_at']

    def get_mentee_name(self, obj):
        return display_name(obj.mentee)

    def get_mentor_name(self, obj):
        return display_name(obj.mentor)

    def validate_message(self, value):
        if len(value.strip()) < 20:
            raise serializers.ValidationError('Describe what you need help with in at least 20 characters.')
        return value

    def validate_mentor(self, value):
        if value is not None and value.profile.user_type != 'ALUMNI':
            raise serializers.ValidationError('A mentor must be an alumnus.')
        return value

    def validate(self, data):
        new_status = data.get('status')
        mentor = data.get('mentor', self.instance.mentor if self.instance else None)
        if new_status == 'ACCEPTED' and mentor is None:
            raise serializers.ValidationError({'mentor': 'Assign a mentor before accepting the request.'})
        return data


class DonationSerializer(_TransitionMixin, serializers.ModelSerializer):
    department_code = serializers.CharField(source='department.code', read_only=True)
    donor_name = serializers.SerializerMethodField()
    allowed_next = serializers.SerializerMethodField()

    class Meta:
        model = Donation
        fields = ['id', 'department_code', 'reference', 'donor', 'donor_name', 'amount',
                  'purpose', 'is_anonymous', 'status', 'allowed_next', 'created_at']
        read_only_fields = ['donor', 'reference', 'created_at']

    def get_donor_name(self, obj):
        request = self.context.get('request')
        if obj.is_anonymous and not (request and obj.donor_id == request.user.id):
            return 'Anonymous'
        return display_name(obj.donor) or 'Former member'

    def validate_amount(self, value):
        if value < 100:
            raise serializers.ValidationError('The minimum contribution is 100 rupees.')
        return value
