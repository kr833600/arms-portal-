from django.contrib import admin

from .models import (Chapter, Department, Donation, Event, EventRegistration,
                     MentorshipRequest, Profile)

admin.site.register(Department)
admin.site.register(Profile)
admin.site.register(Chapter)
admin.site.register(Event)
admin.site.register(EventRegistration)
admin.site.register(MentorshipRequest)
admin.site.register(Donation)
