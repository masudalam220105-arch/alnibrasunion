'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  Calendar,
  MapPin,
  Mail,
  Phone,
  Send,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Bell,
  Megaphone,
  Users,
  Award,
  Image as ImageIcon,
  X,
  Menu,
  ShieldCheck,
  Search,
  Trophy,
  BookOpen,
  FileText,
  ClipboardCheck,
  LayoutDashboard,
  Clock,
  GraduationCap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ALNIBRAS_EASE,
  AccordionContent,
  AnimatedCounter,
  GradientText,
  InteractiveCard,
  MagneticAction,
  ParallaxLayer,
  RippleButton,
  ScrollProgressBar,
  SectionReveal,
  ShimmerImage,
  StaggerGrid,
  StaggerItem,
  TextReveal,
} from './MotionPrimitives';
import { LiveDateTimeClock } from './LiveDateTimeClock';
import { OfficialLogo } from './OfficialBrandingView';
import { FloatingThemeToggle } from './ThemeToggle';
import PhotoLightboxModal from './PhotoLightboxModal';
import { SafeImage } from './SafeImage';
import { buildPublicProgramHighlights, filterVisibleContent } from '@/lib/portal-logic';
import { PUBLIC_PORTAL_COPY } from '@/lib/portal-i18n';
import {
  getDefaultCoursesCatalog,
  OFFICIAL_INSTITUTION,
  OFFICIAL_TAGLINE,
  resolveOfficialTagline,
} from '@/lib/seed-data';
import {
  searchGlobalPortalContent,
  type GlobalSearchFilter,
  type GlobalSearchResultItem,
} from '@/lib/portal-search';
import type {
  Announcement,
  BrandingConfig,
  CommitteeMember,
  CourseRecord,
  ExpenseRecord,
  GalleryItem,
  IncomeRecord,
  Notice,
  ProgramResult,
  PublicHomepageConfig,
  SlideshowSlide,
  StudentResultRecord,
  UnionSettings,
  UserProfile,
} from '@/lib/types';

interface PublicHomePageProps {
  settings: UnionSettings;
  branding?: BrandingConfig;
  homepageConfig?: PublicHomepageConfig;
  slideshow?: SlideshowSlide[];
  committeeMembers?: CommitteeMember[];
  programResults?: ProgramResult[];
  studentResults?: StudentResultRecord[];
  courses?: CourseRecord[];
  income?: IncomeRecord[];
  expenses?: ExpenseRecord[];
  publicTotalIncome?: number;
  publicTotalExpenses?: number;
  announcements: Announcement[];
  notices: Notice[];
  gallery: GalleryItem[];
  totalStudentsCount: number;
  currentUser: UserProfile | null;
  onOpenLogin: () => void;
  onEnterPortal: () => void;
  onSubmitPublicContact: (payload: {
    senderName: string;
    senderEmail: string;
    subject: string;
    body: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const DEFAULT_SLIDES: SlideshowSlide[] = [
  {
    id: 'slide_default_1',
    title: 'Welcome to Al-Nibras',
    subtitle: OFFICIAL_TAGLINE,
    imageUrl: '/images/hero_campus_library.jpg',
    ctaText: 'Explore Notices',
    ctaLink: '#notices',
    order: 1,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_2',
    title: 'Academic Excellence & Leadership',
    subtitle: 'Empowering the 11th Batch of DHBC through scholarship, debate, and service.',
    imageUrl: '/images/union_hall_symposium.jpg',
    ctaText: 'Latest Announcements',
    ctaLink: '#announcements',
    order: 2,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_3',
    title: 'Cultural Heritage & Literary Arts',
    subtitle: 'Celebrating student achievements, convocation honors, and community initiatives.',
    imageUrl: '/images/gallery_convocation.jpg',
    ctaText: 'Photo Gallery',
    ctaLink: '#gallery',
    order: 3,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_4',
    title: 'Academic Seminars & Convocations',
    subtitle: 'Convening faculty mentors and union delegates in keynote lectures and assemblies.',
    imageUrl: '/images/slide_auditorium_seminar.jpg',
    ctaText: 'Program Highlights',
    ctaLink: '#programs',
    order: 4,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_5',
    title: 'Classical Calligraphy & Arts',
    subtitle: 'Preserving artistic craft, manuscript illumination, and cultural exhibitions.',
    imageUrl: '/images/slide_calligraphy_heritage.jpg',
    ctaText: 'Photo Gallery',
    ctaLink: '#gallery',
    order: 5,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_6',
    title: 'Elocution & Scholarly Debate',
    subtitle: 'Sharpening critical thought, rhetoric, and confident public speaking on campus.',
    imageUrl: '/images/slide_student_debate.jpg',
    ctaText: 'Program Highlights',
    ctaLink: '#programs',
    order: 6,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_7',
    title: 'Brotherhood & Campus Life',
    subtitle: 'Fostering unity, mentorship, and peer solidarity across the courtyard of the 11th Batch.',
    imageUrl: '/images/slide_campus_courtyard.jpg',
    ctaText: 'Executive Committee',
    ctaLink: '#committee',
    order: 7,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_8',
    title: 'Collaborative Study Circles',
    subtitle: 'Advancing peer-led research groups and shared academic discipline.',
    imageUrl: '/images/slide_research_study.jpg',
    ctaText: 'Announcements',
    ctaLink: '#announcements',
    order: 8,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_9',
    title: 'Journals & Union Publications',
    subtitle: 'Documenting student essays, research papers, and official periodicals.',
    imageUrl: '/images/slide_publications_desk.jpg',
    ctaText: 'Latest Notices',
    ctaLink: '#notices',
    order: 9,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_10',
    title: 'Architectural Heritage of Knowledge',
    subtitle: 'Inspired by timeless centres of learning uniting tradition with modern inquiry.',
    imageUrl: '/images/slide_heritage_archway.jpg',
    ctaText: 'About Al-Nibras',
    ctaLink: '#about',
    order: 10,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_11',
    title: 'Preserving Timeless Manuscripts',
    subtitle: 'Honoring the written word through meticulous archival care and classical studies.',
    imageUrl: '/images/slide_manuscript_scroll.jpg',
    ctaText: 'Contact Secretariat',
    ctaLink: '#contact',
    order: 11,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'slide_default_12',
    title: 'Archive & Library Sanctuary',
    subtitle: 'Dedicated study halls and curated academic collections open to every member.',
    imageUrl: '/images/slide_library_mezzanine.jpg',
    ctaText: 'Photo Gallery',
    ctaLink: '#gallery',
    order: 12,
    enabled: true,
    createdAt: '',
    updatedAt: '',
  },
];

export function PublicHomePage({
  settings,
  branding,
  homepageConfig,
  slideshow = [],
  committeeMembers = [],
  programResults = [],
  studentResults = [],
  courses = [],
  announcements,
  notices,
  gallery,
  totalStudentsCount,
  currentUser,
  onOpenLogin,
  onEnterPortal,
  onSubmitPublicContact,
}: PublicHomePageProps) {
  const copy = PUBLIC_PORTAL_COPY.en;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [legalDialog, setLegalDialog] = useState<'privacy' | 'terms' | null>(null);

  // Global Navigation Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<GlobalSearchFilter>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [selectedSearchItem, setSelectedSearchItem] = useState<GlobalSearchResultItem | null>(null);
  const desktopSearchContainerRef = useRef<HTMLDivElement>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setNavScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchGlobalPortalContent({
      query: searchQuery,
      filter: searchFilter,
      announcements,
      notices,
      events: [],
      limit: 12,
    });
  }, [searchQuery, searchFilter, announcements, notices]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        desktopSearchContainerRef.current &&
        !desktopSearchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    };

    const handleGlobalKeys = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (event.key === '/' && !isInputFocused) {
        event.preventDefault();
        if (window.innerWidth >= 1024) {
          desktopSearchInputRef.current?.focus();
          setSearchOpen(true);
        } else {
          setMobileSearchOpen(true);
          setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
        }
      } else if (event.key === 'Escape') {
        setSearchOpen(false);
        setSelectedSearchItem(null);
        setLegalDialog(null);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleGlobalKeys);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleGlobalKeys);
    };
  }, []);

  const publishedAnnouncements = useMemo(
    () =>
      filterVisibleContent(announcements, 'public').filter(
        (a) => a.showOnHomepage !== false
      ),
    [announcements]
  );

  const publishedNotices = useMemo(
    () =>
      filterVisibleContent(notices, 'public').filter(
        (n) => n.showOnHomepage !== false
      ),
    [notices]
  );

  const publicGallery = useMemo(
    () =>
      filterVisibleContent(gallery, 'public').filter(
        (g) => (g.destination || 'public') === 'public'
      ),
    [gallery]
  );

  const visibleCommittee = useMemo(
    () => (committeeMembers || []).filter((m) => m.showOnHomepage !== false),
    [committeeMembers]
  );
  const [committeeFilter, setCommitteeFilter] = useState<'all' | 'core' | 'sub'>('all');
  const filteredCommittee = useMemo(() => {
    if (committeeFilter === 'all') return visibleCommittee;
    return visibleCommittee.filter((m) => (m.committeeType === 'sub' ? 'sub' : 'core') === committeeFilter);
  }, [visibleCommittee, committeeFilter]);

  const publishedResults = useMemo(
    () => (programResults || []).filter((r) => r.status === 'published'),
    [programResults]
  );

  const programHighlights = useMemo(
    () => buildPublicProgramHighlights(programResults, studentResults),
    [programResults, studentResults]
  );

  const showcaseCourses = useMemo(() => {
    const published = (courses || []).filter((c) => c.status === 'published');
    return published.length > 0 ? published.slice(0, 4) : getDefaultCoursesCatalog();
  }, [courses]);

  const activeSlides = useMemo(() => {
    const enabled = (slideshow || [])
      .filter((s) => s.enabled !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    return enabled.length > 0 ? enabled : DEFAULT_SLIDES;
  }, [slideshow]);

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % activeSlides.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [activeSlides.length]);

  const safeSlideIndex = currentSlideIndex % activeSlides.length;
  const activeSlide = activeSlides[safeSlideIndex] || DEFAULT_SLIDES[0];

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactBody, setContactBody] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [submittingContact, setSubmittingContact] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setContactSuccess(false);

    if (
      contactName.trim().length < 2 ||
      !contactEmail.includes('@') ||
      contactSubject.trim().length < 3 ||
      contactBody.trim().length < 5
    ) {
      setContactError('Please enter your name, a valid email, subject, and message.');
      return;
    }

    setSubmittingContact(true);
    try {
      const res = await onSubmitPublicContact({
        senderName: contactName.trim(),
        senderEmail: contactEmail.trim(),
        subject: contactSubject.trim(),
        body: contactBody.trim(),
      });
      if (res.ok) {
        setContactSuccess(true);
        setContactName('');
        setContactEmail('');
        setContactSubject('');
        setContactBody('');
      } else {
        setContactError(res.error || 'Could not send message.');
      }
    } finally {
      setSubmittingContact(false);
    }
  };

  const renderSearchResultsPanel = () => (
    <div
      data-testid="global-search-results"
      className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl shadow-2xl overflow-hidden"
    >
      <div className="px-3 py-2 border-b border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'notice', label: 'Notices' },
              { id: 'announcement', label: 'Announcements' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchFilter(tab.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors press-scale cursor-pointer ${
                searchFilter === tab.id
                  ? 'bg-[#0A7C7E] text-white'
                  : 'text-[#64748B] dark:text-[#CBD5E1] hover:bg-[#0A2240]/5 dark:hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#CBD5E1] tabular-nums shrink-0">
          {searchResults.length} match{searchResults.length === 1 ? '' : 'es'}
        </span>
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
        {searchResults.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#64748B] dark:text-[#CBD5E1]">
            No published notices or announcements match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          searchResults.map((item) => (
            <button
              key={`${item.kind}-${item.id}`}
              type="button"
              onClick={() => {
                setSelectedSearchItem(item);
                setSearchOpen(false);
                setMobileSearchOpen(false);
              }}
              className="w-full text-left px-4 py-3 hover:bg-[#F8FAFC] dark:hover:bg-white/5 transition-colors flex items-start justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      item.kind === 'notice'
                        ? 'bg-[#0A7C7E]/10 text-[#0A7C7E] border border-[#0A7C7E]/25 dark:bg-[#061325] dark:text-[#14B8A6]'
                        : item.kind === 'announcement'
                        ? 'bg-[#F58B00]/10 text-[#C2410C] border border-[#F58B00]/25 dark:bg-[#061325] dark:text-[#F58B00]'
                        : 'bg-[#0A2240]/10 text-[#0A2240] border border-[#0A2240]/20 dark:bg-[#061325] dark:text-white'
                    }`}
                  >
                    {item.kind}
                  </span>
                  <span className="text-[11px] font-medium text-[#64748B] dark:text-[#CBD5E1] truncate">
                    {item.referenceCode || item.category}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-[#0A2240] dark:text-white truncate">
                  {item.title}
                </div>
                <p className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] line-clamp-1 mt-0.5">
                  {item.summary}
                </p>
              </div>
              <span className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] tabular-nums shrink-0">
                {item.dateLabel}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#061325] text-[#0F172A] dark:text-[#F8FAFC]">
      <ScrollProgressBar />

      {/* Top Accessibility & Utility Strip */}
      <LiveDateTimeClock
        variant="public"
        portalLabel={`${OFFICIAL_INSTITUTION} · ${OFFICIAL_TAGLINE}`}
        rightSlot={
          <div className="flex items-center gap-2">
            <FloatingThemeToggle onDarkSurface className="!py-1 !px-2.5 !rounded-md" />
          </div>
        }
      />

      {/* Crisp 3-Zone Sticky Header */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#1E3A5F] transition-all duration-300 ${
          navScrolled
            ? 'bg-white/95 dark:bg-[#0D1F38]/95 shadow-md'
            : 'bg-white/92 dark:bg-[#0D1F38]/92'
        }`}
      >
        <div
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-5 transition-all duration-300 ${
            navScrolled ? 'h-16' : 'h-[74px]'
          }`}
        >
          {/* Zone 1: Official Unaltered Emblem & Portal Name */}
          <a
            href="#top"
            className="group flex items-center gap-3 min-w-0 flex-1 lg:flex-initial shrink lg:shrink-0 transition-transform duration-200 hover:translate-x-0.5"
          >
            <OfficialLogo branding={branding} placement="navbar" size="md" showText={false} />
            <div className="min-w-0">
              <span className="block text-sm sm:text-base xl:text-lg font-extrabold tracking-tight text-[#0A2240] dark:text-white leading-none truncate whitespace-nowrap">
                {homepageConfig?.unionName || settings.unionName || 'Al-Nibras Educational Portal'}
              </span>
              <span className="block text-[11px] font-bold text-[#0A7C7E] dark:text-[#14B8A6] mt-1 truncate">
                {homepageConfig?.unionSubtitle || OFFICIAL_INSTITUTION}
              </span>
            </div>
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-[13px] font-semibold text-[#0F172A] dark:text-[#E2E8F0] whitespace-nowrap">
            {[
              { label: copy.nav.about, href: '#about' },
              { label: 'Courses', href: '#academics' },
              { label: copy.nav.notices, href: '#notices' },
              { label: copy.nav.gallery, href: '#gallery' },
              { label: copy.nav.committee, href: '#committee' },
              { label: 'Programs', href: '#programs' },
              { label: copy.nav.contact, href: '#contact' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="group relative py-1.5 hover:text-[#0A7C7E] dark:hover:text-[#14B8A6] transition-colors press-scale whitespace-nowrap"
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 w-full h-0.5 bg-[#0A7C7E] dark:bg-[#F58B00] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-200"
                />
              </a>
            ))}
          </nav>

          {/* Zone 3: Compact Search + Primary Portal CTA */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div ref={desktopSearchContainerRef} className="hidden xl:block relative w-44 shrink-0">
              <div className="relative flex items-center group">
                <Search className="w-3.5 h-3.5 text-[#64748B] group-focus-within:text-[#0A7C7E] dark:group-focus-within:text-[#14B8A6] transition-colors absolute left-3 pointer-events-none" />
                <input
                  ref={desktopSearchInputRef}
                  type="text"
                  role="searchbox"
                  inputMode="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder={copy.searchPlaceholder}
                  aria-label="Search published notices and announcements"
                  data-testid="global-nav-search-input"
                  className="w-full pl-8 pr-8 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus-glow"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchOpen(false);
                      desktopSearchInputRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                    data-testid="global-nav-search-clear"
                    className="absolute right-2 p-0.5 text-[#64748B] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <kbd className="absolute right-2 px-1.5 py-0.5 text-[10px] font-mono text-[#64748B] bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded pointer-events-none">
                    /
                  </kbd>
                )}
              </div>

              <AnimatePresence>
                {searchOpen && searchQuery.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: ALNIBRAS_EASE }}
                    className="absolute right-0 mt-2 w-96 z-50"
                  >
                    {renderSearchResultsPanel()}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                setMobileSearchOpen((prev) => !prev);
                setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
              }}
              aria-label="Toggle search bar"
              data-testid="mobile-search-toggle"
              className="xl:hidden p-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] text-[#0A2240] dark:text-white cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </motion.button>

            {currentUser ? (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={onEnterPortal}
                className="group inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-lg bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold shadow-sm transition-all whitespace-nowrap cursor-pointer"
              >
                <span>{currentUser.role === 'admin' ? copy.adminPanel : copy.studentPanel}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F58B00] group-hover:translate-x-0.5 transition-transform" />
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={onOpenLogin}
                data-testid="open-login-modal-btn"
                className="group inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-lg bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold shadow-sm transition-all whitespace-nowrap cursor-pointer"
              >
                <span>{copy.portalLogin}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F58B00] group-hover:translate-x-0.5 transition-transform" />
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle mobile navigation"
              className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] text-[#0A2240] dark:text-white cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {mobileMenuOpen ? (
                  <motion.span
                    key="menu-close"
                    initial={{ rotate: -45, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 45, opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="inline-flex"
                  >
                    <X className="w-5 h-5" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="menu-open"
                    initial={{ rotate: 45, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -45, opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="inline-flex"
                  >
                    <Menu className="w-5 h-5" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {mobileSearchOpen && (
            <motion.div
              key="mobile-search-drawer"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: ALNIBRAS_EASE }}
              className="xl:hidden border-t border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1F38] px-4 py-3 space-y-2"
            >
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 pointer-events-none" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  role="searchbox"
                  inputMode="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  aria-label="Search published notices and announcements"
                  data-testid="mobile-nav-search-input"
                  className="w-full pl-9 pr-9 py-2 text-xs bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-lg text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] focus-glow"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear mobile search query"
                    className="absolute right-2.5 p-0.5 text-[#64748B] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {searchQuery.trim().length > 0 && renderSearchResultsPanel()}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              key="mobile-nav-drawer"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: ALNIBRAS_EASE }}
              className="lg:hidden border-t border-[#E2E8F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1F38] px-4 py-4 space-y-2"
            >
              {[
                { label: copy.nav.about, href: '#about' },
                { label: 'Courses & Portal', href: '#academics' },
                { label: copy.nav.notices, href: '#notices' },
                { label: copy.nav.announcements, href: '#announcements' },
                { label: copy.nav.gallery, href: '#gallery' },
                { label: copy.nav.committee, href: '#committee' },
                { label: 'Programs', href: '#programs' },
                { label: copy.nav.contact, href: '#contact' },
              ].map((nav) => (
                <a
                  key={nav.href}
                  href={nav.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#0A2240] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-white/5 transition-colors press-scale"
                >
                  {nav.label}
                </a>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* HERO SECTION */}
      <section
        id="top"
        data-testid="homepage-hero-slideshow"
        className="relative w-full h-[470px] sm:h-[540px] lg:h-[600px] overflow-hidden bg-[#0A2240]"
      >
        {activeSlides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-700 ${
              idx === safeSlideIndex ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            <img
              src={slide.imageUrl}
              alt={slide.title}
              className={`w-full h-full object-cover object-center transition-transform duration-[4500ms] ease-out ${
                idx === safeSlideIndex ? 'scale-100' : 'scale-105'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#061325]/65 via-[#0A2240]/20 to-transparent pointer-events-none" />
          </div>
        ))}

        <div className="relative z-20 max-w-7xl mx-auto h-full px-12 sm:px-16 lg:px-20 flex flex-col justify-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: ALNIBRAS_EASE }}
              className="max-w-3xl space-y-4"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-[#061325]/70 backdrop-blur-xs border border-[#14B8A6]/45 text-white text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-[#F58B00] shrink-0" />
                <span>{homepageConfig?.heroBadgeText || `Official Educational Portal · ${OFFICIAL_INSTITUTION}`}</span>
              </div>

              <h1 className="text-[clamp(2rem,4.5vw,3.5rem)] font-extrabold text-white tracking-tight leading-[1.1] [text-shadow:0_2px_14px_rgba(6,19,37,0.75)]">
                <TextReveal variant="blur">
                  {activeSlide.title || 'Welcome to Al-Nibras'}
                </TextReveal>
              </h1>

              <p className="text-base sm:text-xl text-white leading-relaxed max-w-2xl font-medium [text-shadow:0_1px_10px_rgba(6,19,37,0.7)]">
                <TextReveal variant="slide-up" delay={0.08}>
                  {resolveOfficialTagline(activeSlide.subtitle)}
                </TextReveal>
              </p>

              <div className="pt-3 flex flex-wrap items-center gap-3">
                <MagneticAction>
                  {currentUser ? (
                    <RippleButton
                      onClick={onEnterPortal}
                      className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F58B00] hover:bg-[#EA580C] text-white text-sm font-bold shadow-lg transition-all cursor-pointer"
                    >
                      <span>
                        {copy.enterDashboardPrefix}{' '}
                        {currentUser.role === 'admin' ? copy.adminPanel : copy.studentPanel}
                      </span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </RippleButton>
                  ) : (
                    <RippleButton
                      onClick={onOpenLogin}
                      className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F58B00] hover:bg-[#EA580C] text-white text-sm font-bold shadow-lg transition-all cursor-pointer"
                    >
                      <span>{copy.memberPortalLogin}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </RippleButton>
                  )}
                </MagneticAction>

                {(() => {
                  const rawHref = activeSlide.ctaLink || activeSlide.ctaHref || '#notices';
                  const isRemovedOrLoginHref =
                    rawHref === '#login' ||
                    rawHref === '#services' ||
                    rawHref === '#events' ||
                    /login/i.test(activeSlide.ctaText || '');
                  const resolvedHref = isRemovedOrLoginHref ? '#notices' : rawHref;
                  const ctaLabel =
                    isRemovedOrLoginHref || /explore services/i.test(activeSlide.ctaText || '')
                      ? copy.latestNoticesCta
                      : activeSlide.ctaText || copy.latestNoticesCta;
                  return (
                    <a
                      href={resolvedHref}
                      className="hover-shine press-scale inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0A2240]/75 hover:bg-[#0A7C7E] backdrop-blur-xs text-white border border-white/35 text-sm font-semibold shadow-md transition-all hover:-translate-y-0.5"
                    >
                      <span>{ctaLabel}</span>
                    </a>
                  );
                })()}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {activeSlides.length > 1 && (
          <>
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() =>
                setCurrentSlideIndex(
                  (safeSlideIndex - 1 + activeSlides.length) % activeSlides.length
                )
              }
              aria-label="Previous slide"
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0A2240]/80 hover:bg-[#0A7C7E] text-white border border-white/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setCurrentSlideIndex((safeSlideIndex + 1) % activeSlides.length)}
              aria-label="Next slide"
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0A2240]/80 hover:bg-[#0A7C7E] text-white border border-white/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </motion.button>

            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center flex-wrap justify-center gap-2 max-w-[90vw]">
              {activeSlides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setCurrentSlideIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  data-testid={`hero-slide-dot-${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === safeSlideIndex
                      ? 'w-8 bg-[#F58B00]'
                      : 'w-2.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {/* 1. ABOUT & IMPACT METRICS */}
        <SectionReveal id="about" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
              {copy.aboutBadge} · {OFFICIAL_INSTITUTION}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2240] dark:text-white tracking-tight">
              <GradientText>
                {homepageConfig?.aboutHeading || copy.aboutDefaultHeading}
              </GradientText>
            </h2>
            <p className="text-sm sm:text-base text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
              {homepageConfig?.aboutMission ||
                settings.missionStatement ||
                copy.aboutDefaultMission}
            </p>
            {homepageConfig?.aboutVision && (
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                {homepageConfig.aboutVision}
              </p>
            )}
            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#0A2240] dark:text-[#E2E8F0]">
              <span className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F]">
                Motto: <span className="text-[#0A7C7E] dark:text-[#14B8A6]">{OFFICIAL_TAGLINE}</span>
              </span>
            </div>
          </div>

          <StaggerGrid className="lg:col-span-5 grid grid-cols-2 gap-4">
            <StaggerItem>
              <InteractiveCard
                spotlight
                shine
                className="group hover-glow bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E]/60 dark:hover:border-[#14B8A6]/60 rounded-xl p-5 shadow-xs transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#F0FDFA] dark:bg-[#061325] text-[#0A7C7E] dark:text-[#14B8A6] border border-[#CCFBF1] dark:border-[#1E3A5F] flex items-center justify-center mb-3">
                  <Users className="w-5 h-5 group-hover-bounce" />
                </div>
                <div className="text-2xl font-extrabold text-[#0A2240] dark:text-white">
                  <AnimatedCounter value={totalStudentsCount} />
                </div>
                <div className="text-xs font-medium text-[#64748B] dark:text-[#CBD5E1] mt-0.5">
                  {copy.stats.students}
                </div>
              </InteractiveCard>
            </StaggerItem>

            <StaggerItem>
              <InteractiveCard
                spotlight
                shine
                className="group hover-glow bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E]/60 dark:hover:border-[#14B8A6]/60 rounded-xl p-5 shadow-xs transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] dark:bg-[#061325] text-[#0A2240] dark:text-[#38BDF8] border border-[#DBEAFE] dark:border-[#1E3A5F] flex items-center justify-center mb-3">
                  <Bell className="w-5 h-5 group-hover-bounce" />
                </div>
                <div className="text-2xl font-extrabold text-[#0A2240] dark:text-white">
                  <AnimatedCounter value={publishedNotices.length} />
                </div>
                <div className="text-xs font-medium text-[#64748B] dark:text-[#CBD5E1] mt-0.5">
                  {copy.stats.notices}
                </div>
              </InteractiveCard>
            </StaggerItem>

            <StaggerItem>
              <InteractiveCard
                spotlight
                shine
                className="group hover-glow bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#F58B00]/60 dark:hover:border-[#F58B00]/60 rounded-xl p-5 shadow-xs transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#FFF7ED] dark:bg-[#061325] text-[#F58B00] border border-[#FED7AA] dark:border-[#1E3A5F] flex items-center justify-center mb-3">
                  <Megaphone className="w-5 h-5 group-hover-bounce" />
                </div>
                <div className="text-2xl font-extrabold text-[#0A2240] dark:text-white">
                  <AnimatedCounter value={publishedAnnouncements.length} />
                </div>
                <div className="text-xs font-medium text-[#64748B] dark:text-[#CBD5E1] mt-0.5">
                  {copy.stats.announcements}
                </div>
              </InteractiveCard>
            </StaggerItem>

            <StaggerItem>
              <InteractiveCard
                spotlight
                shine
                className="group hover-glow bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E]/60 dark:hover:border-[#14B8A6]/60 rounded-xl p-5 shadow-xs transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#F0FDFA] dark:bg-[#061325] text-[#0A7C7E] dark:text-[#F58B00] border border-[#CCFBF1] dark:border-[#1E3A5F] flex items-center justify-center mb-3">
                  <Award className="w-5 h-5 group-hover-bounce" />
                </div>
                <div className="text-2xl font-extrabold text-[#0A2240] dark:text-white">
                  <AnimatedCounter value={publishedResults.length} />
                </div>
                <div className="text-xs font-medium text-[#64748B] dark:text-[#CBD5E1] mt-0.5">
                  {copy.stats.programs}
                </div>
              </InteractiveCard>
            </StaggerItem>
          </StaggerGrid>
        </SectionReveal>

        {/* 1B. ACADEMIC PORTAL PILLARS & DHBC COURSES */}
        <SectionReveal id="academics" data-testid="academic-portal-showcase" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
                Academic Ecosystem · {OFFICIAL_INSTITUTION}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2240] dark:text-white mt-1 tracking-tight">
                Educational Portal &amp; Curriculum
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#CBD5E1] mt-1 max-w-2xl">
                Unified access to courses, faculty notices, study materials, assignments, and verified academic results for the 11th Batch of DHBC.
              </p>
            </div>
            <button
              type="button"
              onClick={currentUser ? onEnterPortal : onOpenLogin}
              className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A2240] hover:bg-[#0A7C7E] text-white text-xs font-bold shadow-sm transition-colors self-start md:self-auto cursor-pointer"
            >
              <GraduationCap className="w-4 h-4 text-[#F58B00]" />
              <span>{currentUser ? 'Open Student Portal' : 'Access Student Portal'}</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* 6 Core Portal Sections */}
          <StaggerGrid className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              {
                title: 'Student Dashboard',
                desc: 'Overview, attendance & personal metrics',
                icon: LayoutDashboard,
                accent: 'text-[#0A2240] dark:text-[#38BDF8] bg-[#EFF6FF] dark:bg-[#061325]',
              },
              {
                title: 'Courses',
                desc: 'Semester syllabus, instructors & credits',
                icon: BookOpen,
                accent: 'text-[#0A7C7E] dark:text-[#14B8A6] bg-[#F0FDFA] dark:bg-[#061325]',
              },
              {
                title: 'Notices',
                desc: 'Verified official academy circulars',
                icon: Bell,
                accent: 'text-[#F58B00] bg-[#FFF7ED] dark:bg-[#061325]',
              },
              {
                title: 'Study Materials',
                desc: 'PDF compendiums & lecture notes',
                icon: FileText,
                accent: 'text-[#0A7C7E] dark:text-[#14B8A6] bg-[#F0FDFA] dark:bg-[#061325]',
              },
              {
                title: 'Assignments',
                desc: 'Submission deadlines & faculty feedback',
                icon: ClipboardCheck,
                accent: 'text-[#F58B00] bg-[#FFF7ED] dark:bg-[#061325]',
              },
              {
                title: 'Results',
                desc: 'Merit rankings, grades & certificates',
                icon: Award,
                accent: 'text-[#0A2240] dark:text-[#38BDF8] bg-[#EFF6FF] dark:bg-[#061325]',
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <StaggerItem key={pillar.title}>
                  <InteractiveCard
                    spotlight
                    onClick={currentUser ? onEnterPortal : onOpenLogin}
                    className="group h-full bg-[#F8FAFC] dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E] dark:hover:border-[#14B8A6] rounded-xl p-4 cursor-pointer transition-colors"
                  >
                    <div
                      className={`w-9 h-9 rounded-lg ${pillar.accent} border border-[#E2E8F0] dark:border-[#1E3A5F] flex items-center justify-center mb-3`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#0A2240] dark:text-white group-hover:text-[#0A7C7E] dark:group-hover:text-[#14B8A6] transition-colors">
                      {pillar.title}
                    </h3>
                    <p className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] mt-1 leading-relaxed">
                      {pillar.desc}
                    </p>
                  </InteractiveCard>
                </StaggerItem>
              );
            })}
          </StaggerGrid>

          {/* Active DHBC – 11th Batch Course Catalog */}
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {showcaseCourses.map((course) => (
              <StaggerItem key={course.id}>
                <InteractiveCard
                  spotlight
                  shine
                  className="group h-full bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E] dark:hover:border-[#14B8A6] rounded-2xl p-5 shadow-xs flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
                        {course.code}
                      </span>
                      <span className="text-[11px] font-bold text-[#F58B00] tabular-nums">
                        {course.credits} Credits
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[#0A2240] dark:text-white leading-snug group-hover:text-[#0A7C7E] dark:group-hover:text-[#14B8A6] transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-2 line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] dark:border-[#1E3A5F] space-y-2 text-[11px] text-[#64748B] dark:text-[#CBD5E1]">
                    <div className="font-semibold text-[#0A2240] dark:text-[#F8FAFC] truncate">
                      {course.instructorName}
                    </div>
                    <div className="flex items-center justify-between gap-2 tabular-nums">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Clock className="w-3 h-3 text-[#0A7C7E] shrink-0" />
                        {course.schedule}
                      </span>
                      <span className="font-bold text-[#0A7C7E] dark:text-[#14B8A6] shrink-0">
                        {course.progressPercent ?? 60}%
                      </span>
                    </div>
                  </div>
                </InteractiveCard>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </SectionReveal>

        {/* 2. LATEST NOTICES & ANNOUNCEMENTS */}
        <SectionReveal className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section
            id="notices"
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#F0FDFA] dark:bg-[#061325] text-[#0A7C7E] dark:text-[#14B8A6] border border-[#CCFBF1] dark:border-[#1E3A5F] flex items-center justify-center">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0A2240] dark:text-white">
                      {copy.noticesSection.title}
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                      {copy.noticesSection.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {publishedNotices.length === 0 ? (
                <div className="py-10 text-center">
                  <Bell className="w-8 h-8 text-[#64748B] mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-[#0A2240] dark:text-white">
                    {copy.noticesSection.empty}
                  </p>
                </div>
              ) : (
                <StaggerGrid className="space-y-3">
                  {publishedNotices.slice(0, 5).map((notice) => (
                    <StaggerItem key={notice.id}>
                      <InteractiveCard
                        spotlight
                        shine
                        className="group hover-glow p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E]/60 dark:hover:border-[#14B8A6]/60"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#0A7C7E] dark:text-[#14B8A6] mb-1">
                          <span>{notice.referenceCode}</span>
                          <span className="text-[#64748B] dark:text-[#CBD5E1] tabular-nums">
                            {notice.effectiveDate || String(notice.createdAt || '').slice(0, 10)}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#0A2240] dark:text-white group-hover:text-[#0A7C7E] dark:group-hover:text-[#14B8A6] transition-colors">
                          {notice.title}
                        </h3>
                        <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1 line-clamp-2">
                          {notice.content}
                        </p>
                      </InteractiveCard>
                    </StaggerItem>
                  ))}
                </StaggerGrid>
              )}
            </div>
          </section>

          <section
            id="announcements"
            className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E3A5F] pb-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#FFF7ED] dark:bg-[#061325] text-[#F58B00] border border-[#FED7AA] dark:border-[#1E3A5F] flex items-center justify-center">
                    <Megaphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0A2240] dark:text-white">
                      {copy.announcementsSection.title}
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                      {copy.announcementsSection.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {publishedAnnouncements.length === 0 ? (
                <div className="py-10 text-center">
                  <Megaphone className="w-8 h-8 text-[#64748B] mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-[#0A2240] dark:text-white">
                    {copy.announcementsSection.empty}
                  </p>
                </div>
              ) : (
                <StaggerGrid className="space-y-3">
                  {publishedAnnouncements.slice(0, 5).map((ann) => (
                    <StaggerItem key={ann.id}>
                      <InteractiveCard
                        spotlight
                        shine
                        className="group hover-glow p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#F58B00]/60 dark:hover:border-[#F58B00]/60"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#F58B00] mb-1">
                          <span>{ann.category}</span>
                          <span className="text-[#64748B] dark:text-[#CBD5E1] tabular-nums">
                            {String(ann.createdAt || '').slice(0, 10)}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#0A2240] dark:text-white group-hover:text-[#0A7C7E] dark:group-hover:text-[#14B8A6] transition-colors">
                          {ann.title}
                        </h3>
                        <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1 line-clamp-2">
                          {ann.content}
                        </p>
                      </InteractiveCard>
                    </StaggerItem>
                  ))}
                </StaggerGrid>
              )}
            </div>
          </section>
        </SectionReveal>

        {/* 4. PUBLIC PHOTO GALLERY */}
        <SectionReveal id="gallery" className="space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
              {copy.gallerySection.badge}
            </span>
            <h2 className="text-2xl font-bold text-[#0A2240] dark:text-white">
              {copy.gallerySection.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#CBD5E1] mt-0.5">
              {copy.gallerySection.subtitle}
            </p>
          </div>

          {publicGallery.length === 0 ? (
            <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-10 text-center">
              <ImageIcon className="w-8 h-8 text-[#64748B] mx-auto mb-2 opacity-50" />
              <p className="text-sm font-semibold text-[#0A2240] dark:text-white">
                {copy.gallerySection.empty}
              </p>
            </div>
          ) : (
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {publicGallery.map((item, idx) => (
                <StaggerItem key={item.id}>
                  <InteractiveCard
                    shine
                    onClick={() => setLightboxIndex(idx)}
                    className="group hover-glow bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-[#0A7C7E] dark:hover:border-[#14B8A6] transition-all cursor-pointer"
                  >
                    <ParallaxLayer className="relative h-52 overflow-hidden bg-[#0A2240]">
                      <ShimmerImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#061325]/65 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-end p-3">
                        <span className="px-2.5 py-1 rounded-md bg-[#0A7C7E] text-white text-[11px] font-semibold">
                          {copy.gallerySection.viewPhoto}
                        </span>
                      </div>
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#0A2240]/85 text-[#F58B00] text-[10px] font-bold uppercase tracking-wider">
                        {item.category}
                      </span>
                    </ParallaxLayer>
                    <div className="p-4">
                      <h3 className="text-sm font-bold text-[#0A2240] dark:text-white group-hover:text-[#0A7C7E] dark:group-hover:text-[#14B8A6] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1 line-clamp-2">
                        {item.caption}
                      </p>
                    </div>
                  </InteractiveCard>
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </SectionReveal>

        {/* 5. EXECUTIVE COMMITTEE */}
        {visibleCommittee.length > 0 && (
          <SectionReveal id="committee" className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
                  Union Leadership
                </span>
                <h2 className="text-xl font-bold text-[#0A2240] dark:text-white">
                  {copy.committeeSection.title}
                </h2>
              </div>
              <div className="flex items-center gap-1 text-[11px]">
                {(['all', 'core', 'sub'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCommitteeFilter(tab)}
                    className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                      committeeFilter === tab
                        ? 'bg-[#0A7C7E] text-white'
                        : 'bg-[#F8FAFC] dark:bg-[#061325] text-[#64748B] dark:text-[#CBD5E1] border border-[#E2E8F0] dark:border-[#1E3A5F]'
                    }`}
                  >
                    {tab === 'all'
                      ? copy.committeeSection.all
                      : tab === 'core'
                      ? copy.committeeSection.core
                      : copy.committeeSection.sub}
                  </button>
                ))}
              </div>
            </div>
            {filteredCommittee.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#CBD5E1]">
                {copy.committeeSection.empty}
              </p>
            ) : (
              <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredCommittee.map((m) => {
                  const isSub = m.committeeType === 'sub';
                  return (
                    <StaggerItem key={m.id}>
                      <InteractiveCard
                        spotlight
                        shine
                        className="group p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E]/60 dark:hover:border-[#14B8A6]/60 flex items-center gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SafeImage
                            src={m.avatarUrl || '/images/avatar_admin_portrait.jpg'}
                            fallbackSrc="/images/avatar_admin_portrait.jpg"
                            alt={m.fullName}
                            className="w-12 h-12 rounded-full object-cover object-top border border-[#0A7C7E]/40 dark:border-[#14B8A6]/50 group-hover:scale-105 transition-transform shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#CBD5E1] mb-0.5">
                              {isSub ? copy.committeeSection.subBadge : copy.committeeSection.coreBadge}
                            </span>
                            <div className="text-sm font-bold text-[#0A2240] dark:text-white truncate">
                              {m.fullName}
                            </div>
                            <div className="text-xs font-semibold text-[#0A7C7E] dark:text-[#14B8A6] truncate">
                              {isSub
                                ? `${m.wingName || m.department || 'Sub Wing'} · ${
                                    m.subRole || m.position || m.designation
                                  }`
                                : m.designation || m.position}
                            </div>
                          </div>
                        </div>
                      </InteractiveCard>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            )}
          </SectionReveal>
        )}

        {/* 6. PROGRAM HIGHLIGHTS SHOWCASE */}
        <SectionReveal id="programs" data-testid="program-highlights-section" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
                Academic &amp; Cultural Honors
              </span>
              <h2 className="text-2xl font-bold text-[#0A2240] dark:text-white mt-0.5">
                {copy.programsSection.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#CBD5E1] mt-1">
                Verified program names, award positions, and candidate honors published by the Al-Nibras Directorate.
              </p>
            </div>
            {programHighlights.length > 0 && (
              <div className="text-xs font-bold text-[#0A2240] dark:text-[#F58B00] tabular-nums shrink-0">
                {programHighlights.length} Published Program{programHighlights.length === 1 ? '' : 's'}
              </div>
            )}
          </div>

          {programHighlights.length === 0 ? (
            <div className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-10 text-center">
              <Award className="w-8 h-8 text-[#64748B] mx-auto mb-2 opacity-50" />
              <p className="text-sm font-semibold text-[#0A2240] dark:text-white">
                {copy.programsSection.empty}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {programHighlights.map((prog) => (
                <div
                  key={prog.id}
                  data-testid={`program-highlight-card-${prog.id}`}
                  className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl overflow-hidden shadow-xs"
                >
                  {/* Program Header Bar */}
                  <div className="px-5 sm:px-6 py-4 bg-[#F8FAFC] dark:bg-[#061325] border-b border-[#E2E8F0] dark:border-[#1E3A5F] flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
                        {prog.category}
                      </span>
                      <h3 className="text-lg sm:text-xl font-extrabold text-[#0A2240] dark:text-white tracking-tight mt-0.5">
                        {prog.programName}
                      </h3>
                      {prog.description && (
                        <p className="text-xs text-[#64748B] dark:text-[#CBD5E1] mt-1 line-clamp-2">
                          {prog.description}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B] dark:text-[#CBD5E1] shrink-0">
                      {prog.programDate && (
                        <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />
                          {prog.programDate}
                        </span>
                      )}
                      {prog.venue && (
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />
                          {prog.venue}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#0A2240] dark:text-white tabular-nums">
                        <Users className="w-3.5 h-3.5 text-[#F58B00]" />
                        {prog.candidates.length} Candidate{prog.candidates.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  {/* Candidate Achievement Grid */}
                  {prog.candidates.length === 0 ? (
                    <div className="p-6 text-xs text-[#64748B] dark:text-[#CBD5E1]">
                      {prog.winnerSummary || 'Published program record.'}
                    </div>
                  ) : (
                    <StaggerGrid
                      className={`p-5 sm:p-6 grid gap-4 ${
                        prog.candidates.length === 1
                          ? 'grid-cols-1 max-w-lg'
                          : prog.candidates.length === 2
                          ? 'grid-cols-1 md:grid-cols-2'
                          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                      }`}
                    >
                      {prog.candidates.map((cand) => {
                        const isPlaced = cand.position !== 'None';
                        return (
                          <StaggerItem key={cand.id}>
                            <InteractiveCard
                              spotlight
                              shine
                              className="group h-full p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#061325] border border-[#E2E8F0] dark:border-[#1E3A5F] hover:border-[#0A7C7E]/65 dark:hover:border-[#14B8A6]/70 transition-colors"
                            >
                              <div
                                data-testid="program-candidate-card"
                                className="flex items-center gap-4 min-w-0 h-full"
                              >
                                {/* Candidate Photo */}
                                <div className="w-16 h-16 sm:w-[76px] sm:h-[76px] rounded-xl overflow-hidden shrink-0 border-2 border-[#0A7C7E]/50 bg-[#0A2240]/10 shadow-xs">
                                  <SafeImage
                                    src={cand.candidatePhoto}
                                    fallbackSrc="/images/avatar_admin_portrait.jpg"
                                    alt={cand.candidateName}
                                    fallbackTitle=""
                                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                                  />
                                </div>

                                {/* Candidate Name, Program Name & Position */}
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-tight">
                                    <Trophy
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        isPlaced
                                          ? 'text-[#F58B00]'
                                          : 'text-[#64748B] dark:text-[#CBD5E1]'
                                      }`}
                                    />
                                    <span
                                      className={
                                        isPlaced
                                          ? 'text-[#0A2240] dark:text-[#F58B00]'
                                          : 'text-[#64748B] dark:text-[#CBD5E1]'
                                      }
                                    >
                                      {cand.position}
                                    </span>
                                    {cand.grade && cand.grade !== 'None' && (
                                      <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#CBD5E1]">
                                        · Grade {cand.grade}
                                      </span>
                                    )}
                                  </div>

                                  <h4 className="text-sm sm:text-base font-extrabold text-[#0A2240] dark:text-white truncate leading-snug">
                                    {cand.candidateName}
                                  </h4>

                                  <div className="text-xs font-bold text-[#0A7C7E] dark:text-[#14B8A6] truncate">
                                    {cand.programName}
                                  </div>

                                  <div className="text-[11px] text-[#64748B] dark:text-[#CBD5E1] truncate tabular-nums pt-0.5">
                                    {cand.department}
                                    {cand.studentId ? ` · #${cand.studentId}` : ''}
                                  </div>
                                </div>
                              </div>
                            </InteractiveCard>
                          </StaggerItem>
                        );
                      })}
                    </StaggerGrid>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionReveal>

        {/* 7. INTERACTIVE FAQ ACCORDION */}
        <SectionReveal id="faq" className="bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="max-w-2xl mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
              {copy.faqSection.badge}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0A2240] dark:text-white mt-1">
              {copy.faqSection.title}
            </h2>
          </div>

          <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E3A5F]">
            {copy.faqSection.items.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="py-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left py-1.5 cursor-pointer group"
                  >
                    <span className="text-sm font-bold text-[#0A2240] dark:text-white group-hover:text-[#0A7C7E] dark:group-hover:text-[#14B8A6] transition-colors">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#0A7C7E] dark:text-[#F58B00]' : ''
                      }`}
                    />
                  </button>
                  <AccordionContent open={isOpen}>
                    <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] pt-1.5 pb-2 leading-relaxed">
                      {item.a}
                    </p>
                  </AccordionContent>
                </div>
              );
            })}
          </div>
        </SectionReveal>

        {/* 8. CONTACT INFORMATION & MESSAGE FORM */}
        <section
          id="contact"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-2xl p-6 sm:p-8 shadow-xs"
        >
          <div className="lg:col-span-5 space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0A7C7E] dark:text-[#14B8A6]">
                {copy.contactSection.badge}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0A2240] dark:text-white mt-1">
                {homepageConfig?.contactHeading || copy.contactSection.defaultHeading}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#CBD5E1] mt-1">
                {copy.contactSection.subtitle}
              </p>
            </div>

            <div className="space-y-3.5 text-xs sm:text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6] shrink-0 mt-1" />
                <div>
                  <div className="font-bold text-[#0A2240] dark:text-white">
                    {copy.contactSection.officeLabel}
                  </div>
                  <div className="text-[#64748B] dark:text-[#CBD5E1]">
                    {homepageConfig?.contactAddress || settings.officeLocation}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#0A7C7E] dark:text-[#14B8A6] shrink-0 mt-1" />
                <div>
                  <div className="font-bold text-[#0A2240] dark:text-white">
                    {copy.contactSection.emailLabel}
                  </div>
                  <div className="text-[#64748B] dark:text-[#CBD5E1]">
                    {homepageConfig?.contactEmail || settings.officeEmail}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#F58B00] shrink-0 mt-1" />
                <div>
                  <div className="font-bold text-[#0A2240] dark:text-white">
                    {copy.contactSection.phoneLabel}
                  </div>
                  <div className="text-[#64748B] dark:text-[#CBD5E1]">
                    {homepageConfig?.contactPhone || '+91 98765 43210'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleContactSubmit} className="lg:col-span-7 space-y-4">
            {contactError && (
              <motion.div
                key={contactError}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="animate-subtle-shake p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-200 font-medium"
              >
                {contactError}
              </motion.div>
            )}
            {contactSuccess && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-[#0A7C7E] dark:text-emerald-300 font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{copy.contactSection.successMessage}</span>
              </motion.div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0A2240] dark:text-white mb-1">
                  {copy.contactSection.nameLabel}
                </label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder={copy.contactSection.namePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-sm text-[#0F172A] dark:text-white focus-glow"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0A2240] dark:text-white mb-1">
                  {copy.contactSection.emailInputLabel}
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-sm text-[#0F172A] dark:text-white focus-glow"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0A2240] dark:text-white mb-1">
                {copy.contactSection.subjectLabel}
              </label>
              <input
                type="text"
                value={contactSubject}
                onChange={(e) => setContactSubject(e.target.value)}
                placeholder={copy.contactSection.subjectPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-sm text-[#0F172A] dark:text-white focus-glow"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0A2240] dark:text-white mb-1">
                {copy.contactSection.messageLabel}
              </label>
              <textarea
                rows={3}
                value={contactBody}
                onChange={(e) => setContactBody(e.target.value)}
                placeholder={copy.contactSection.messagePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#061325] text-sm text-[#0F172A] dark:text-white focus-glow"
                required
              />
            </div>

            <RippleButton
              type="submit"
              loading={submittingContact}
              className="group inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50"
            >
              {!submittingContact && (
                <Send className="w-3.5 h-3.5 text-[#F58B00] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              )}
              <span>
                {submittingContact
                  ? copy.contactSection.sendingButton
                  : copy.contactSection.sendButton}
              </span>
            </RippleButton>
          </form>
        </section>
      </main>

      {/* Multi-Column Institutional Navy Footer */}
      <footer
        data-testid="institutional-footer"
        className="bg-[#0A2240] dark:bg-[#040D1B] text-white border-t border-[#0A7C7E]/40 mt-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-3">
                <OfficialLogo branding={branding} placement="footer" size="md" showText={false} />
                <div>
                  <div className="text-base font-extrabold tracking-tight text-white">
                    {homepageConfig?.unionName || settings.unionName || 'Al-Nibras Educational Portal'}
                  </div>
                  <div className="text-xs font-bold text-[#14B8A6]">
                    {OFFICIAL_INSTITUTION}
                  </div>
                </div>
              </div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed max-w-md">
                {homepageConfig?.footerDescription ||
                  `${OFFICIAL_TAGLINE}. Official academic and student governance portal for the 11th Batch of DHBC.`}
              </p>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold text-[#F58B00]">
                <span>&ldquo;{OFFICIAL_TAGLINE}&rdquo;</span>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-xs">
              <h3 className="font-bold uppercase tracking-wider text-[#14B8A6] text-[11px]">
                Academic Portal
              </h3>
              <ul className="space-y-2 text-[#CBD5E1]">
                <li>
                  <a href="#academics" className="hover:text-white transition-colors">
                    Courses &amp; Curriculum
                  </a>
                </li>
                <li>
                  <a href="#notices" className="hover:text-white transition-colors">
                    Official Notices
                  </a>
                </li>
                <li>
                  <a href="#programs" className="hover:text-white transition-colors">
                    Program Results &amp; Honors
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={currentUser ? onEnterPortal : onOpenLogin}
                    className="hover:text-[#F58B00] font-semibold text-white transition-colors cursor-pointer"
                  >
                    {currentUser ? 'Open My Dashboard →' : 'Student & Admin Login →'}
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-xs">
              <h3 className="font-bold uppercase tracking-wider text-[#14B8A6] text-[11px]">
                DHBC Secretariat
              </h3>
              <div className="space-y-2 text-[#CBD5E1]">
                <p>{homepageConfig?.contactAddress || settings.officeLocation}</p>
                <p>{homepageConfig?.contactEmail || settings.officeEmail}</p>
                <p className="text-[#94A3B8]">
                  {homepageConfig?.officeHours || 'Monday – Saturday · 9:00 AM – 5:00 PM IST'}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#CBD5E1]">
            <span>
              {homepageConfig?.footerCopyright ||
                `© 2026 Al-Nibras · ${OFFICIAL_INSTITUTION}. All Rights Reserved.`}
            </span>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => setLegalDialog('privacy')}
                className="hover:text-[#F58B00] underline underline-offset-2 cursor-pointer transition-colors"
              >
                {copy.footer.privacyPolicy}
              </button>
              <button
                type="button"
                onClick={() => setLegalDialog('terms')}
                className="hover:text-[#F58B00] underline underline-offset-2 cursor-pointer transition-colors"
              >
                {copy.footer.termsOfUse}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Privacy & Terms Modal */}
      <AnimatePresence>
        {legalDialog && (
          <motion.div
            key="legal-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#061325]/80 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setLegalDialog(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl shadow-2xl overflow-hidden"
            >
              <div className="bg-gradient-to-r from-[#0A2240] to-[#0A7C7E] px-5 py-4 text-white flex items-center justify-between">
                <h3 className="text-base font-bold">
                  {legalDialog === 'privacy' ? copy.footer.privacyPolicy : copy.footer.termsOfUse}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalDialog(null)}
                  className="p-1 text-white/80 hover:text-white cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] space-y-3 leading-relaxed">
                {legalDialog === 'privacy' ? (
                  <p>
                    Al-Nibras Educational Portal protects student profiles, academic records, financial ledgers, and
                    direct messages using role-scoped access controls and encrypted session tokens.
                    Personal contact details and individual dues/fines are never exposed publicly.
                  </p>
                ) : (
                  <p>
                    Official certificates, treasury receipts, study materials, and circulars published on this
                    portal are intended solely for verified members and administrators of {OFFICIAL_INSTITUTION}.
                    Unauthorized redistribution or tampering is prohibited.
                  </p>
                )}
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setLegalDialog(null)}
                    className="px-4 py-2 rounded-lg bg-[#0A7C7E] hover:bg-[#0A2240] text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Result Quick-View Modal */}
      <AnimatePresence>
        {selectedSearchItem && (
          <motion.div
            key="search-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#061325]/80 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setSelectedSearchItem(null)}
          >
            <motion.div
              key="search-modal-card"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: ALNIBRAS_EASE }}
              className="w-full max-w-lg bg-white dark:bg-[#0D1F38] border border-[#E2E8F0] dark:border-[#1E3A5F] rounded-xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-[#0A2240] to-[#0A7C7E] px-5 py-4 text-white flex items-center justify-between border-b border-white/15">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#F58B00] text-white text-[10px] font-extrabold uppercase tracking-wider">
                    {selectedSearchItem.kind}
                  </span>
                  <span className="text-xs font-semibold text-white/90">
                    {selectedSearchItem.referenceCode || selectedSearchItem.category}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSearchItem(null)}
                  aria-label="Close detail preview"
                  className="p-1 text-white/75 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3">
                <h3 className="text-lg font-bold text-[#0A2240] dark:text-white">
                  {selectedSearchItem.title}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-[#CBD5E1]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />
                    {selectedSearchItem.dateLabel}
                  </span>
                  {selectedSearchItem.venue && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0A7C7E] dark:text-[#14B8A6]" />
                      {selectedSearchItem.venue}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#334155] dark:text-[#E2E8F0] leading-relaxed whitespace-pre-line">
                  {selectedSearchItem.content}
                </p>
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E3A5F] flex items-center justify-end gap-2">
                  <a
                    href={
                      selectedSearchItem.kind === 'notice'
                        ? '#notices'
                        : '#announcements'
                    }
                    onClick={() => setSelectedSearchItem(null)}
                    className="px-4 py-2 rounded-lg bg-[#0A7C7E] text-white text-xs font-bold hover:bg-[#0A2240] transition-colors press-scale"
                  >
                    Jump to Section
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedSearchItem(null)}
                    className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#1E3A5F] text-xs font-semibold cursor-pointer press-scale"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox Viewer for Public Photo Gallery */}
      <PhotoLightboxModal
        items={publicGallery}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(nextIdx) => setLightboxIndex(nextIdx)}
      />
    </div>
  );
}
