export type PortalLocale = 'en';

export interface PublicPortalCopy {
  utilityPortalTag: string;
  nav: {
    about: string;
    notices: string;
    announcements: string;
    gallery: string;
    committee: string;
    contact: string;
  };
  searchPlaceholder: string;
  portalLogin: string;
  memberPortalLogin: string;
  latestNoticesCta: string;
  adminPanel: string;
  studentPanel: string;
  enterDashboardPrefix: string;
  aboutBadge: string;
  aboutDefaultHeading: string;
  aboutDefaultMission: string;
  stats: {
    students: string;
    notices: string;
    announcements: string;
    programs: string;
  };
  noticesSection: {
    title: string;
    subtitle: string;
    empty: string;
  };
  announcementsSection: {
    title: string;
    subtitle: string;
    empty: string;
  };
  gallerySection: {
    badge: string;
    title: string;
    subtitle: string;
    empty: string;
    viewPhoto: string;
  };
  committeeSection: {
    title: string;
    all: string;
    core: string;
    sub: string;
    empty: string;
    coreBadge: string;
    subBadge: string;
  };
  programsSection: {
    title: string;
    empty: string;
  };
  faqSection: {
    badge: string;
    title: string;
    items: Array<{ q: string; a: string }>;
  };
  contactSection: {
    badge: string;
    defaultHeading: string;
    subtitle: string;
    officeLabel: string;
    emailLabel: string;
    phoneLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    emailInputLabel: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    sendButton: string;
    sendingButton: string;
    successMessage: string;
  };
  footer: {
    privacyPolicy: string;
    termsOfUse: string;
    accessibilityNote: string;
  };
}

export const PUBLIC_PORTAL_COPY: Record<PortalLocale, PublicPortalCopy> = {
  en: {
    utilityPortalTag: 'Official Digital Union Portal · DHBC',
    nav: {
      about: 'About',
      notices: 'Notices',
      announcements: 'Announcements',
      gallery: 'Gallery',
      committee: 'Committee',
      contact: 'Contact',
    },
    searchPlaceholder: 'Search notices...',
    portalLogin: 'Portal Login',
    memberPortalLogin: 'Member Portal Login',
    latestNoticesCta: 'Latest Notices',
    adminPanel: 'Admin Panel',
    studentPanel: 'Student Panel',
    enterDashboardPrefix: 'Enter',
    aboutBadge: 'Institutional Governance',
    aboutDefaultHeading: 'About Al-Nibras Class Union',
    aboutDefaultMission:
      'Al-Nibras serves the 11th Batch of DHBC through academic leadership, cultural programs, transparent union governance, and student welfare.',
    stats: {
      students: 'Registered Members',
      notices: 'Official Notices',
      announcements: 'Active Announcements',
      programs: 'Published Programs',
    },
    noticesSection: {
      title: 'Latest Notices',
      subtitle: 'Official circulars and union notifications',
      empty: 'No notices available at the moment.',
    },
    announcementsSection: {
      title: 'Announcements',
      subtitle: 'Updates from the Al-Nibras Executive Council',
      empty: 'No announcements available at the moment.',
    },
    gallerySection: {
      badge: 'Visual Archive',
      title: 'Public Photo Gallery',
      subtitle: 'Select any photograph to open the high-resolution viewer.',
      empty: 'No photos uploaded yet.',
      viewPhoto: 'View Photo',
    },
    committeeSection: {
      title: 'Committee Members',
      all: 'All',
      core: 'Core',
      sub: 'Sub Wing',
      empty: 'Executive committee members will be listed here.',
      coreBadge: 'Core Committee',
      subBadge: 'Sub Committee',
    },
    programsSection: {
      title: 'Program Highlights',
      empty: 'Official program results and honors will appear here once published.',
    },
    faqSection: {
      badge: 'Help & Guidance',
      title: 'Frequently Asked Questions',
      items: [
        {
          q: 'How can a student download their official program certificate?',
          a: 'Sign in with your Member Username & Password from Portal Login, open My Certificates, and click Download 300 DPI PDF for print-ready A4 landscape output.',
        },
        {
          q: 'How are union funds, contributions, and fines recorded?',
          a: 'Every contribution, monthly due, expense, and fine payment is logged transparently in the Union Treasury with timestamped audit trails and downloadable receipts.',
        },
        {
          q: 'Do portal updates require logging out and signing back in?',
          a: 'No. Real-time synchronization automatically delivers newly published notices, results, certificates, and ledger changes to active member sessions.',
        },
        {
          q: 'Who manages student accounts and committee listings?',
          a: 'All member credentials, roles, and public circulars are verified and administered by the Al-Nibras Class Union Secretariat.',
        },
      ],
    },
    contactSection: {
      badge: 'Secretariat Desk',
      defaultHeading: 'Contact Al-Nibras Office',
      subtitle:
        'Reach out to the Union Secretariat for academic inquiries, event participation, or official correspondence.',
      officeLabel: 'Office Location',
      emailLabel: 'Email Address',
      phoneLabel: 'Phone',
      nameLabel: 'Your Name *',
      namePlaceholder: 'Enter your full name',
      emailInputLabel: 'Email Address *',
      subjectLabel: 'Subject *',
      subjectPlaceholder: 'Subject of your message',
      messageLabel: 'Message *',
      messagePlaceholder: 'Write your message here...',
      sendButton: 'Send Message',
      sendingButton: 'Sending...',
      successMessage: 'Your message has been delivered to the Al-Nibras Union Office.',
    },
    footer: {
      privacyPolicy: 'Privacy Policy',
      termsOfUse: 'Terms of Portal Use',
      accessibilityNote: 'Accessible Digital Portal',
    },
  },
};
