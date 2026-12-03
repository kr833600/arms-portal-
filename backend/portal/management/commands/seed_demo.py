from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from portal.models import (Chapter, Department, Donation, Event, EventRegistration,
                           MentorshipRequest)

User = get_user_model()

DEPARTMENTS = [
    ('ALC', 'Alumni Chapters', 'Dr. Suma Rao', 'Regional and interest-based alumni chapters.'),
    ('MEN', 'Student Mentorship', 'Prof. Deepak B', 'Matches students with alumni mentors.'),
    ('GIV', 'Giving Desk', 'Mr. Arjun Menon', 'Scholarship and campus fund contributions.'),
    ('EVT', 'Events', 'Ms. Lavanya K', 'Reunions, talks and chapter meetups.'),
]


def make_user(username, name, password, role='MEMBER', dept=None, user_type='STUDENT',
              year=None, employer='', city='', program='BCA'):
    user, created = User.objects.get_or_create(
        username=username, defaults={'first_name': name, 'email': f'{username}@example.com'})
    if created:
        user.set_password(password)
        user.save()
    p = user.profile
    p.role, p.department, p.user_type = role, dept, user_type
    p.graduation_year, p.current_employer, p.city, p.program = year, employer, city, program
    p.consent_given, p.consent_at = True, timezone.now()
    p.save()
    return user


class Command(BaseCommand):
    help = 'Creates demo departments, users and records for testing.'

    def handle(self, *args, **options):
        d = {}
        for code, name, head, desc in DEPARTMENTS:
            d[code], _ = Department.objects.get_or_create(
                code=code, defaults={'name': name, 'head_name': head, 'description': desc})

        admin = User.objects.filter(username='admin').first()
        if not admin:
            admin = User.objects.create_superuser('admin', 'admin@example.com', 'Admin@12345')
            admin.first_name = 'Portal Administrator'
            admin.save()

        for code, uname in [('ALC', 'mgr_chapters'), ('MEN', 'mgr_mentorship'),
                            ('GIV', 'mgr_giving'), ('EVT', 'mgr_events')]:
            make_user(uname, f'{d[code].name} Manager', 'Manager@12345', 'MANAGER', d[code],
                      'ALUMNI', 2018, 'Chanakya University', 'Bengaluru')

        ravi = make_user('alumni_ravi', 'Ravi Shankar', 'Member@12345', user_type='ALUMNI',
                         year=2020, employer='Infosys', city='Bengaluru')
        meera = make_user('alumni_meera', 'Meera Nair', 'Member@12345', user_type='ALUMNI',
                          year=2019, employer='Thoughtworks', city='Pune')
        ananya = make_user('student_ananya', 'Ananya Gowda', 'Member@12345', year=2027, city='Mysuru')
        karthik = make_user('student_karthik', 'Karthik Reddy', 'Member@12345', year=2027, city='Hyderabad')

        chapters = {}
        for name, city, pres, year, desc in [
            ('Bengaluru Chapter', 'Bengaluru', 'Ravi Shankar', 2016, 'Largest chapter, meets monthly.'),
            ('Pune Chapter', 'Pune', 'Meera Nair', 2019, 'Software and analytics professionals.'),
            ('Hyderabad Chapter', 'Hyderabad', 'S. Prakash', 2021, 'Early-career alumni network.'),
        ]:
            chapters[city], _ = Chapter.objects.get_or_create(
                name=name, defaults={'department': d['ALC'], 'city': city, 'president_name': pres,
                                     'established_year': year, 'description': desc})
        ravi.profile.chapter = chapters['Bengaluru']
        ravi.profile.save()

        now = timezone.now()
        if not Event.objects.exists():
            e1 = Event.objects.create(
                department=d['EVT'], chapter=chapters['Bengaluru'], title='Annual Alumni Meet 2027',
                description='A full-day reunion with batch meetups and a career panel.',
                venue='Chanakya University Auditorium', starts_at=now + timedelta(days=30),
                capacity=250, created_by=admin)
            Event.objects.create(
                department=d['EVT'], chapter=chapters['Pune'], title='Careers in Cloud: Alumni Talk',
                description='Two alumni explain how they moved into cloud roles.',
                venue='Online (link shared after registration)', starts_at=now + timedelta(days=12),
                capacity=80, created_by=admin)
            EventRegistration.objects.get_or_create(event=e1, user=ananya)

        if not MentorshipRequest.objects.exists():
            MentorshipRequest.objects.create(
                department=d['MEN'], mentee=ananya, topic='Preparing for software internships',
                message='I am in the fifth semester and need guidance on building a resume and projects.')
            MentorshipRequest.objects.create(
                department=d['MEN'], mentee=karthik, mentor=meera, topic='Choosing between data and web roles',
                message='I like both Python and React and want advice on which path to specialise in.',
                status='ACCEPTED')

        if not Donation.objects.exists():
            Donation.objects.create(department=d['GIV'], donor=ravi, amount=5000,
                                    purpose='SCHOLARSHIP', status='RECEIVED')
            Donation.objects.create(department=d['GIV'], donor=meera, amount=2500,
                                    purpose='CHAPTER_FUND', status='PLEDGED')

        self.stdout.write(self.style.SUCCESS('Demo data ready. See README_START_HERE.txt for the logins.'))
