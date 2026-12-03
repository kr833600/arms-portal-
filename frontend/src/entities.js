import { fmtDate, fmtDateTime, fmtMoney, label } from './format.js';

// One definition per record type. The directory, form and detail pages all read from here.
export const ENTITIES = {
  mentorship: {
    key: 'mentorship', endpoint: 'mentorship', dept: 'MEN',
    plural: 'Mentorship requests', singular: 'Mentorship request', navLabel: 'Mentorship',
    memberCreate: true,
    statuses: ['PENDING', 'ACCEPTED', 'DECLINED', 'COMPLETED'],
    sorts: [['-created_at', 'Newest first'], ['created_at', 'Oldest first'], ['topic', 'Topic']],
    columns: [
      ['topic', 'Topic'],
      ['mentee_name', 'Student'],
      ['mentor_name', 'Mentor', (r) => r.mentor_name || 'Not assigned'],
      ['created_at', 'Requested', (r) => fmtDate(r.created_at)],
    ],
    fields: [
      { name: 'topic', label: 'Topic', type: 'text', required: true, help: 'For example: preparing for internships.' },
      { name: 'message', label: 'What do you need help with?', type: 'textarea', required: true,
        help: 'At least 20 characters. Mention your goals and your current semester.' },
    ],
    rows: (r) => [
      ['Topic', r.topic], ['Student', r.mentee_name], ['Mentor', r.mentor_name || 'Not assigned yet'],
      ['Requested', fmtDateTime(r.created_at)], ['Last updated', fmtDateTime(r.updated_at)],
      ['Details', r.message],
    ],
    notice: 'Your request, name and message are shared with the Student Mentorship team and the alumnus assigned to you. They are used only to arrange mentoring.',
  },
  donations: {
    key: 'donations', endpoint: 'donations', dept: 'GIV',
    plural: 'Contributions', singular: 'Contribution', navLabel: 'Giving',
    memberCreate: true,
    statuses: ['PLEDGED', 'RECEIVED', 'CANCELLED'],
    sorts: [['-created_at', 'Newest first'], ['-amount', 'Largest amount'], ['amount', 'Smallest amount']],
    columns: [
      ['reference', 'Reference'],
      ['donor_name', 'Donor'],
      ['amount', 'Amount', (r) => fmtMoney(r.amount)],
      ['purpose', 'Purpose', (r) => label(r.purpose)],
      ['created_at', 'Date', (r) => fmtDate(r.created_at)],
    ],
    fields: [
      { name: 'amount', label: 'Amount in rupees', type: 'number', required: true, help: 'Minimum 100.' },
      { name: 'purpose', label: 'Purpose', type: 'select', required: true, default: 'GENERAL',
        options: [['SCHOLARSHIP', 'Student scholarship'], ['CHAPTER_FUND', 'Chapter activities'],
                  ['CAMPUS', 'Campus facilities'], ['GENERAL', 'General fund']] },
      { name: 'is_anonymous', label: 'Hide my name from other users', type: 'checkbox' },
    ],
    rows: (r) => [
      ['Reference', r.reference], ['Donor', r.donor_name], ['Amount', fmtMoney(r.amount)],
      ['Purpose', label(r.purpose)], ['Recorded', fmtDateTime(r.created_at)],
    ],
    notice: 'This form records a pledge. The Giving Desk marks it as received once the payment reaches the university. Your name is stored with the contribution unless you choose to hide it.',
  },
  chapters: {
    key: 'chapters', endpoint: 'chapters', dept: 'ALC',
    plural: 'Alumni chapters', singular: 'Chapter', navLabel: 'Chapters',
    memberCreate: false, statuses: null,
    sorts: [['name', 'Name'], ['city', 'City'], ['-established_year', 'Newest chapter']],
    columns: [
      ['name', 'Chapter'], ['city', 'City'], ['president_name', 'President'],
      ['member_count', 'Members'], ['established_year', 'Since'],
    ],
    fields: [
      { name: 'name', label: 'Chapter name', type: 'text', required: true },
      { name: 'city', label: 'City', type: 'text', required: true },
      { name: 'country', label: 'Country', type: 'text', required: true, default: 'India' },
      { name: 'president_name', label: 'Chapter president', type: 'text', required: true },
      { name: 'established_year', label: 'Year established', type: 'number', required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
    rows: (r) => [
      ['Chapter', r.name], ['City', `${r.city}, ${r.country}`], ['President', r.president_name],
      ['Established', r.established_year], ['Members', r.member_count], ['About', r.description || 'No description added.'],
    ],
    notice: 'Chapter details are visible to every signed-in member.',
  },
  events: {
    key: 'events', endpoint: 'events', dept: 'EVT',
    plural: 'Events', singular: 'Event', navLabel: 'Events',
    memberCreate: false, statuses: ['OPEN', 'CLOSED', 'CANCELLED'],
    sorts: [['-starts_at', 'Latest first'], ['starts_at', 'Earliest first'], ['title', 'Title']],
    columns: [
      ['title', 'Event'], ['venue', 'Venue'],
      ['starts_at', 'Starts', (r) => fmtDateTime(r.starts_at)],
      ['registered_count', 'Registered', (r) => `${r.registered_count} of ${r.capacity}`],
    ],
    fields: [
      { name: 'title', label: 'Event title', type: 'text', required: true },
      { name: 'chapter', label: 'Hosting chapter', type: 'select', optionsFrom: 'chapters', allowBlank: true },
      { name: 'venue', label: 'Venue', type: 'text', required: true },
      { name: 'starts_at', label: 'Starts at', type: 'datetime-local', required: true },
      { name: 'capacity', label: 'Capacity', type: 'number', required: true, default: 100 },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
    rows: (r) => [
      ['Event', r.title], ['Hosted by', r.chapter_name || 'University-wide'], ['Venue', r.venue],
      ['Starts', fmtDateTime(r.starts_at)], ['Registered', `${r.registered_count} of ${r.capacity}`],
      ['About', r.description || 'No description added.'],
    ],
    notice: 'Registering shares your name with the event organisers for attendance only.',
  },
};

export const ENTITY_ORDER = ['mentorship', 'donations', 'chapters', 'events'];

export function canCreate(entity, user) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role === 'MANAGER') return user.department_code === entity.dept;
  return entity.memberCreate;
}

export function canManage(record, user) {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  return user.role === 'MANAGER' && user.department_code === record.department_code;
}
