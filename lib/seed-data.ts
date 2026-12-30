import { hashPasswordSync } from './portal-logic';
import type {
  AssignmentRecord,
  BrandingConfig,
  CertificateSettings,
  CourseRecord,
  PortalDatabaseState,
  PublicHomepageConfig,
  SlideshowSlide,
  StudyResource,
} from './types';

export interface StoredCredentialMap {
  [uid: string]: string; // password hash only
}

export const OFFICIAL_ALNIBRAS_LOGO_URL = '/assets/aistudio/al-nibras_logo_3b0dfbfe.png';
export const OFFICIAL_TAGLINE = 'Enlightening Minds, Empowering the Future';
export const OFFICIAL_INSTITUTION = 'DHBC – 11th Batch';

const LEGACY_TAGLINES = new Set([
  'connecting students, building community, creating opportunities.',
  'connecting students, building community, creating opportunities',
]);

export function resolveOfficialTagline(value?: string | null): string {
  const clean = (value || '').trim();
  if (!clean || LEGACY_TAGLINES.has(clean.toLowerCase())) {
    return OFFICIAL_TAGLINE;
  }
  return clean;
}

/**
 * Preserves ONLY the existing SUPER ADMIN credentials after the verified database reset.
 */
export function getInitialCredentials(): StoredCredentialMap {
  return {
    admin_super: hashPasswordSync('AlNibras@2026'),
  };
}

export function getInitialSlideshow(): SlideshowSlide[] {
  const now = '2026-11-06T09:00:00.000Z';
  const slides: Array<{
    id: string;
    title: string;
    subtitle: string;
    imageUrl: string;
    ctaText: string;
    ctaHref: string;
  }> = [
    {
      id: 'slide_1',
      title: 'Welcome to Al-Nibras',
      subtitle: 'Enlightening Minds, Empowering the Future · DHBC – 11th Batch.',
      imageUrl: '/images/hero_campus_library.jpg',
      ctaText: 'Latest Notices',
      ctaHref: '#notices',
    },
    {
      id: 'slide_2',
      title: 'Academic Excellence & Leadership',
      subtitle: 'Empowering scholars of the 11th Batch of DHBC through symposia, research, and fellowship.',
      imageUrl: '/images/union_hall_symposium.jpg',
      ctaText: 'Explore Union Charter',
      ctaHref: '#about',
    },
    {
      id: 'slide_3',
      title: 'Cultural Heritage & Literary Arts',
      subtitle: 'Celebrating classical scholarship, convocation honors, and intellectual dialogue across our community.',
      imageUrl: '/images/gallery_convocation.jpg',
      ctaText: 'Photo Gallery',
      ctaHref: '#gallery',
    },
    {
      id: 'slide_4',
      title: 'Academic Seminars & Convocations',
      subtitle: 'Convening faculty mentors and union delegates in keynote lectures and leadership assemblies.',
      imageUrl: '/images/slide_auditorium_seminar.jpg',
      ctaText: 'Program Highlights',
      ctaHref: '#programs',
    },
    {
      id: 'slide_5',
      title: 'Classical Calligraphy & Arts',
      subtitle: 'Preserving artistic craft, manuscript illumination, and cultural exhibitions led by union scholars.',
      imageUrl: '/images/slide_calligraphy_heritage.jpg',
      ctaText: 'View Galleries',
      ctaHref: '#gallery',
    },
    {
      id: 'slide_6',
      title: 'Elocution & Scholarly Debate',
      subtitle: 'Sharpening critical thought, parliamentary rhetoric, and confident public speaking on campus.',
      imageUrl: '/images/slide_student_debate.jpg',
      ctaText: 'Program Highlights',
      ctaHref: '#programs',
    },
    {
      id: 'slide_7',
      title: 'Brotherhood & Campus Life',
      subtitle: 'Fostering unity, mentorship, and peer solidarity across the courtyard of the 11th Batch.',
      imageUrl: '/images/slide_campus_courtyard.jpg',
      ctaText: 'Executive Committee',
      ctaHref: '#committee',
    },
    {
      id: 'slide_8',
      title: 'Collaborative Study Circles',
      subtitle: 'Advancing peer-led research groups, exam preparation workshops, and shared academic discipline.',
      imageUrl: '/images/slide_research_study.jpg',
      ctaText: 'Announcements',
      ctaHref: '#announcements',
    },
    {
      id: 'slide_9',
      title: 'Journals & Union Publications',
      subtitle: 'Documenting student essays, research papers, and official periodicals from our editorial board.',
      imageUrl: '/images/slide_publications_desk.jpg',
      ctaText: 'Latest Notices',
      ctaHref: '#notices',
    },
    {
      id: 'slide_10',
      title: 'Architectural Heritage of Knowledge',
      subtitle: 'Inspired by timeless centres of learning that unite tradition with modern inquiry.',
      imageUrl: '/images/slide_heritage_archway.jpg',
      ctaText: 'About Al-Nibras',
      ctaHref: '#about',
    },
    {
      id: 'slide_11',
      title: 'Preserving Timeless Manuscripts',
      subtitle: 'Honoring the written word through meticulous archival care and classical studies.',
      imageUrl: '/images/slide_manuscript_scroll.jpg',
      ctaText: 'Contact Secretariat',
      ctaHref: '#contact',
    },
    {
      id: 'slide_12',
      title: 'Archive & Library Sanctuary',
      subtitle: 'Dedicated study halls and curated academic collections open to every union member.',
      imageUrl: '/images/slide_library_mezzanine.jpg',
      ctaText: 'Photo Gallery',
      ctaHref: '#gallery',
    },
  ];

  return slides.map((slide, idx) => ({
    ...slide,
    ctaLink: slide.ctaHref,
    order: idx + 1,
    visible: true,
    enabled: true,
    createdAt: now,
    updatedAt: now,
  }));
}

export function getInitialBranding(): BrandingConfig {
  return {
    logoUrl: OFFICIAL_ALNIBRAS_LOGO_URL,
    unionTitle: 'Al-Nibras Educational Portal',
    tagline: 'Enlightening Minds, Empowering the Future',
    batchSubtitle: 'DHBC – 11th Batch',
    navbarHeightPx: 44,
    sidebarHeightPx: 40,
    certificateLogoHeightPx: 72,
    receiptLogoHeightPx: 56,
    showInNavbar: true,
    showInSidebars: true,
    showInLogin: true,
    showInCertificates: true,
    showInReceipts: true,
    showInFooter: true,
    placement: {
      navbar: true,
      sidebar: true,
      login: true,
      certificates: true,
      receipts: true,
      footer: true,
    },
    updatedBy: 'admin_super',
    updatedAt: '2026-11-06T09:00:00.000Z',
  };
}

export function getInitialHomepageConfig(): PublicHomepageConfig {
  return {
    logoUrl: OFFICIAL_ALNIBRAS_LOGO_URL,
    unionName: 'Al-Nibras Educational Portal',
    unionSubtitle: 'DHBC – 11th Batch',
    heroBadgeText: 'Official Educational Portal · DHBC – 11th Batch',
    heroHeading: 'Welcome to Al-Nibras',
    heroSubheading: 'Enlightening Minds, Empowering the Future',
    heroBannerImageUrl: '/images/hero_campus_library.jpg',
    heroBackgroundUrl: '/images/hero_campus_library.jpg',
    primaryCtaText: 'Access Student Portal',
    secondaryCtaText: 'Explore Curriculum',
    welcomeHeading: 'Welcome to Al-Nibras',
    welcomeDescription: 'Enlightening Minds, Empowering the Future — DHBC – 11th Batch.',
    aboutHeading: 'About Al-Nibras · DHBC – 11th Batch',
    aboutMission:
      'Al-Nibras Educational Portal (DHBC – 11th Batch) is dedicated to Enlightening Minds, Empowering the Future through classical Islamic scholarship, academic rigor, and community leadership.',
    aboutVision:
      'Cultivating scholars of integrity and intellectual depth across the 11th Batch of DHBC through unified courses, study materials, mentorship, and transparent governance.',
    contactHeading: 'Contact Information & Secretariat Desk',
    contactEmail: 'secretariat@alnibras-union.edu',
    contactPhone: '+91 98470 22105',
    contactAddress: 'Al-Nibras Union Secretariat, Suite 204, DHBC Campus, Kerala, India',
    officeHours: 'Monday – Saturday · 9:00 AM to 5:00 PM IST',
    socialLinks: {
      facebook: 'https://facebook.com/alnibras.union',
      instagram: 'https://instagram.com/alnibras.union',
      youtube: 'https://youtube.com/@alnibrasunion',
      whatsapp: 'https://wa.me/919847022105',
    },
    footerDescription:
      'Official Educational Web Portal for DHBC – 11th Batch. Enlightening Minds, Empowering the Future.',
    footerCopyright: '© 2026 Al-Nibras · DHBC – 11th Batch. All Rights Reserved.',
    sections: [
      { id: 'hero', label: 'Hero Slideshow Banner', visible: true, order: 1 },
      { id: 'about', label: 'About Al-Nibras', visible: true, order: 2 },
      { id: 'announcements', label: 'Notices & Announcements', visible: true, order: 3 },
      { id: 'events', label: 'Upcoming Events & Programs', visible: true, order: 4 },
      { id: 'gallery', label: 'Public Photo Gallery', visible: true, order: 5 },
      { id: 'videos', label: 'Public Video Gallery', visible: true, order: 6 },
      { id: 'contact', label: 'Contact Information', visible: true, order: 7 },
    ],
    status: 'published',
    updatedBy: 'admin_super',
    updatedAt: '2026-11-06T09:00:00.000Z',
  };
}

export function getInitialCertificateSettings(): CertificateSettings {
  return {
    title: 'CERTIFICATE OF ACHIEVEMENT',
    subtitle: 'Proudly presented by the Al-Nibras Class Union Directorate',
    authorizedByName: 'SUPER ADMIN',
    authorizedByDesignation: 'Union Directorate & Chief Coordinator',
    logoUrl: OFFICIAL_ALNIBRAS_LOGO_URL,
    unionName: 'Al-Nibras Class Union',
    footerNote: 'Official Academic & Cultural Distinction Record · 11th Batch of DHBC',
    showQrCode: false,
    updatedAt: '2026-11-06T09:00:00.000Z',
  };
}

/**
 * Clean post-reset portal state preserving ONLY the SUPER ADMIN account,
 * core schema configurations, and initial public slideshow images.
 */
export function getInitialPortalState(): PortalDatabaseState {
  const now = '2026-11-06T09:00:00.000Z';
  return {
    users: [
      {
        uid: 'admin_super',
        fullName: 'SUPER ADMIN',
        username: 'alnibras@admin',
        studentId: 'ADM-0001',
        rollNumber: 'EXEC-01',
        role: 'admin',
        status: 'active',
        contactEmail: 'masudalam220105@gmail.com',
        contactPhone: '+91-98450-11000',
        avatarUrl: '/images/avatar_admin_portrait.jpg',
        department: 'Central Union Directorate',
        classInfo: '11th Batch of DHBC',
        createdAt: '2026-08-01T08:00:00.000Z',
        updatedAt: now,
      },
    ],
    announcements: [],
    notices: [],
    events: [],
    gallery: [],
    videos: [],
    resources: [],
    courses: [],
    assignments: [],
    assignmentSubmissions: [],
    messages: [],
    notifications: [],
    activityLogs: [
      {
        id: 'log_reset_init',
        actorId: 'admin_super',
        actorName: 'SUPER ADMIN',
        actionType: 'CONTENT_DELETION',
        details:
          'Completed full database backup and verified application data reset. Preserved SUPER ADMIN account and core infrastructure.',
        targetId: 'admin_super',
        createdAt: now,
      },
    ],
    settings: {
      unionName: 'Al-Nibras Educational Portal',
      academicSession: '2026–2027 Academic Session',
      motto: 'Enlightening Minds, Empowering the Future',
      missionStatement:
        'Al-Nibras (DHBC – 11th Batch) unites Islamic scholarship, academic courses, study materials, and transparent student governance under one portal.',
      facultyAdvisor: 'Prof. Dr. Tariq Al-Hashimi',
      unionPresident: 'Union Executive Council',
      generalSecretary: 'Union Secretariat',
      officeLocation: 'Al-Nibras Union Secretariat, Suite 204, DHBC Campus',
      officeEmail: 'secretariat@alnibras-union.edu',
      enableStudentFinancialStatement: true,
      updatedBy: 'admin_super',
      updatedAt: now,
    },
    branding: getInitialBranding(),
    homepageConfig: getInitialHomepageConfig(),
    fines: [],
    chatMessages: [],
    programResults: [],
    studentResults: [],
    studentPoints: [],
    pointTransactions: [],
    certificates: [],
    certificateSettings: getInitialCertificateSettings(),
    calendarEvents: [],
    customTypes: [
      { id: 'ct_fine_1', module: 'fines', name: 'Late Attendance Fine', createdBy: 'admin_super', createdAt: now },
      { id: 'ct_fine_2', module: 'fines', name: 'Library Overdue Fine', createdBy: 'admin_super', createdAt: now },
      { id: 'ct_fine_3', module: 'fines', name: 'Union Discipline Fine', createdBy: 'admin_super', createdAt: now },
      { id: 'ct_inc_1', module: 'incomeCategory', name: 'Union Membership Fee', createdBy: 'admin_super', createdAt: now },
      { id: 'ct_inc_2', module: 'incomeCategory', name: 'Event Sponsorship', createdBy: 'admin_super', createdAt: now },
      { id: 'ct_inc_3', module: 'incomeCategory', name: 'Alumni Contribution', createdBy: 'admin_super', createdAt: now },
      { id: 'ct_exp_1', module: 'expenseCategory', name: 'Academic Program Expense', createdBy: 'admin_super', createdAt: now },
      { id: 'ct_exp_2', module: 'expenseCategory', name: 'Printing & Stationery', createdBy: 'admin_super', createdAt: now },
      { id: 'ct_exp_3', module: 'expenseCategory', name: 'Refreshments & Hospitality', createdBy: 'admin_super', createdAt: now },
    ],
    passwordResetLogs: [],
    income: [],
    expenses: [],
    studentContributions: [],
    studentDues: [],
    financialReceipts: [],
    financialAuditLogs: [],
    slideshow: getInitialSlideshow(),
    committeeMembers: [],
    feedback: [],
    appointments: [],
    backupMeta: {
      backupId: 'BKP-ALNIBRAS-PRE-RESET-2026',
      createdAt: now,
      backupFilePath: '/tmp/alnibras_portal_backup_pre_reset.json',
      verifiedRestorable: true,
      recordsBackedUp: 48,
      preservedSuperAdminUid: 'admin_super',
      resetCompletedAt: now,
    },
  };
}

export function getDefaultCoursesCatalog(): CourseRecord[] {
  const now = '2026-11-06T09:00:00.000Z';
  return [
    {
      id: 'course_dhbc_101',
      code: 'DHBC-101',
      title: 'Usool al-Fiqh & Islamic Jurisprudence',
      department: 'Islamic Jurisprudence & Legal Theory',
      instructorName: 'Ustad Muhammad Ashfaq',
      semester: 'Semester I · 11th Batch',
      credits: 4,
      schedule: 'Mon & Wed · 09:00 AM',
      description:
        'Foundational study of legal principles, textual interpretation, and classical juristic methodology in Islamic law.',
      progressPercent: 72,
      status: 'published',
      authorId: 'admin_super',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'course_dhbc_102',
      code: 'DHBC-102',
      title: 'Arabic Balaghah & Classical Literature',
      department: 'Arabic Language & Rhetoric',
      instructorName: 'Dr. Salman Al-Qasimi',
      semester: 'Semester I · 11th Batch',
      credits: 4,
      schedule: 'Tue & Thu · 10:30 AM',
      description:
        'Mastering Al-Ma‘ani, Al-Bayan, and Al-Badi‘ alongside curated classical Arabic prose and poetry analysis.',
      progressPercent: 64,
      status: 'published',
      authorId: 'admin_super',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'course_dhbc_103',
      code: 'DHBC-103',
      title: 'Tafsir & Qur’anic Hermeneutics',
      department: 'Qur’anic Sciences',
      instructorName: 'Ustad Abdurahman Darimi',
      semester: 'Semester I · 11th Batch',
      credits: 3,
      schedule: 'Mon & Fri · 11:30 AM',
      description:
        'Analytical exegesis exploring thematic coherence, causes of revelation, and comparative commentary traditions.',
      progressPercent: 80,
      status: 'published',
      authorId: 'admin_super',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'course_dhbc_104',
      code: 'DHBC-104',
      title: 'Academic Research & Ethical Leadership',
      department: 'Modern Humanities & Leadership',
      instructorName: 'Prof. Tariq Al-Hashimi',
      semester: 'Semester I · 11th Batch',
      credits: 3,
      schedule: 'Wed & Sat · 02:00 PM',
      description:
        'Equipping 11th Batch scholars with academic writing, critical reasoning, and public service leadership skills.',
      progressPercent: 55,
      status: 'published',
      authorId: 'admin_super',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function getDefaultStudyResourcesCatalog(): StudyResource[] {
  const now = '2026-11-06T09:00:00.000Z';
  return [
    {
      id: 'res_dhbc_1',
      title: 'Usool al-Fiqh Lecture Compendium (Modules 1–4)',
      description: 'Comprehensive structured notes covering Dalalat al-Alfaz, Qiyas, and Ijtihad.',
      subject: 'Usool al-Fiqh & Islamic Jurisprudence',
      courseId: 'course_dhbc_101',
      fileUrl: '#courses-notes-dhbc101',
      fileType: 'PDF Study Guide',
      status: 'published',
      authorId: 'admin_super',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_dhbc_2',
      title: 'Balaghah Rhetoric Summary & Examples Workbook',
      description: 'Annotated examples of Tashbih, Isti‘arah, and Kinayah for DHBC 11th Batch.',
      subject: 'Arabic Balaghah & Classical Literature',
      courseId: 'course_dhbc_102',
      fileUrl: '#courses-notes-dhbc102',
      fileType: 'Workbook PDF',
      status: 'published',
      authorId: 'admin_super',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'res_dhbc_3',
      title: 'Principles of Academic Citation & Thesis Structure',
      description: 'Step-by-step formatting handbook for term papers and union seminar journals.',
      subject: 'Academic Research & Ethical Leadership',
      courseId: 'course_dhbc_104',
      fileUrl: '#courses-notes-dhbc104',
      fileType: 'Reference Manual',
      status: 'published',
      authorId: 'admin_super',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function getDefaultAssignmentsCatalog(): AssignmentRecord[] {
  const now = '2026-11-06T09:00:00.000Z';
  return [
    {
      id: 'assign_dhbc_1',
      title: 'Comparative Analysis of Qiyas in Classical Usool',
      courseId: 'course_dhbc_101',
      subject: 'Usool al-Fiqh & Islamic Jurisprudence',
      instructorName: 'Ustad Muhammad Ashfaq',
      description:
        'Submit a 1,200-word analytical paper comparing analogical reasoning conditions across classical juristic schools.',
      dueDate: '2026-12-15',
      maxMarks: 100,
      status: 'published',
      authorId: 'admin_super',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'assign_dhbc_2',
      title: 'Rhetorical Stylistics Study: Al-Bayan Exercises',
      courseId: 'course_dhbc_102',
      subject: 'Arabic Balaghah & Classical Literature',
      instructorName: 'Dr. Salman Al-Qasimi',
      description:
        'Identify and annotate ten metaphors from classical Arabic prose excerpts with structural commentary.',
      dueDate: '2026-12-22',
      maxMarks: 50,
      status: 'published',
      authorId: 'admin_super',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

