import uuid

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

User = settings.AUTH_USER_MODEL


class Department(models.Model):
    code = models.CharField(max_length=10, unique=True)
    name = models.CharField(max_length=100)
    head_name = models.CharField(max_length=100)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ['code']

    def __str__(self):
        return f'{self.code} - {self.name}'


class Chapter(models.Model):
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='chapters')
    name = models.CharField(max_length=120, unique=True, db_index=True)
    city = models.CharField(max_length=80, db_index=True)
    country = models.CharField(max_length=80, default='India')
    president_name = models.CharField(max_length=100)
    established_year = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1990), MaxValueValidator(2100)])
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class Profile(models.Model):
    ROLE_CHOICES = [
        ('ADMIN', 'Super Admin'),
        ('MANAGER', 'Department Manager'),
        ('MEMBER', 'Student or Alumnus'),
    ]
    TYPE_CHOICES = [('STUDENT', 'Student'), ('ALUMNI', 'Alumnus')]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='MEMBER')
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True,
                                   related_name='managers')
    user_type = models.CharField(max_length=10, choices=TYPE_CHOICES, default='STUDENT')
    graduation_year = models.PositiveSmallIntegerField(null=True, blank=True)
    program = models.CharField(max_length=100, blank=True)
    current_employer = models.CharField(max_length=120, blank=True)
    city = models.CharField(max_length=80, blank=True)
    chapter = models.ForeignKey(Chapter, on_delete=models.SET_NULL, null=True, blank=True,
                                related_name='members')
    consent_given = models.BooleanField(default=False)
    consent_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f'{self.user} ({self.role})'


class Event(models.Model):
    STATUS_CHOICES = [('OPEN', 'Open'), ('CLOSED', 'Closed'), ('CANCELLED', 'Cancelled')]
    TRANSITIONS = {'OPEN': ['CLOSED', 'CANCELLED'], 'CLOSED': ['OPEN', 'CANCELLED'], 'CANCELLED': []}

    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='events')
    chapter = models.ForeignKey(Chapter, on_delete=models.SET_NULL, null=True, blank=True,
                                related_name='events')
    title = models.CharField(max_length=150, db_index=True)
    description = models.TextField(blank=True)
    venue = models.CharField(max_length=150)
    starts_at = models.DateTimeField(db_index=True)
    capacity = models.PositiveIntegerField(default=100, validators=[MinValueValidator(1)])
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default='OPEN', db_index=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                                   related_name='events_created')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-starts_at']

    def __str__(self):
        return self.title


class EventRegistration(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='registrations')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='event_registrations')
    registered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['event', 'user'], name='one_registration_per_user')]


class MentorshipRequest(models.Model):
    STATUS_CHOICES = [('PENDING', 'Pending'), ('ACCEPTED', 'Accepted'),
                      ('DECLINED', 'Declined'), ('COMPLETED', 'Completed')]
    TRANSITIONS = {'PENDING': ['ACCEPTED', 'DECLINED'], 'ACCEPTED': ['COMPLETED'],
                   'DECLINED': [], 'COMPLETED': []}

    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='mentorship_requests')
    mentee = models.ForeignKey(User, on_delete=models.CASCADE, related_name='mentorship_requests')
    mentor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                               related_name='mentoring')
    topic = models.CharField(max_length=150, db_index=True)
    message = models.TextField()
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default='PENDING', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.topic


def _donation_reference():
    return 'DON-' + uuid.uuid4().hex[:8].upper()


class Donation(models.Model):
    PURPOSE_CHOICES = [
        ('SCHOLARSHIP', 'Student scholarship'),
        ('CHAPTER_FUND', 'Chapter activities'),
        ('CAMPUS', 'Campus facilities'),
        ('GENERAL', 'General fund'),
    ]
    STATUS_CHOICES = [('PLEDGED', 'Pledged'), ('RECEIVED', 'Received'), ('CANCELLED', 'Cancelled')]
    TRANSITIONS = {'PLEDGED': ['RECEIVED', 'CANCELLED'], 'RECEIVED': [], 'CANCELLED': []}

    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='donations')
    # SET_NULL keeps the financial record when a donor erases their account.
    donor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True,
                              related_name='donations')
    amount = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(1)])
    purpose = models.CharField(max_length=20, choices=PURPOSE_CHOICES, default='GENERAL')
    is_anonymous = models.BooleanField(default=False)
    reference = models.CharField(max_length=20, unique=True, default=_donation_reference, editable=False)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default='PLEDGED', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.reference
