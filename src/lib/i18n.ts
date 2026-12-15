import { Category, Language } from '../types';

export interface TranslationBundle {
  brandName: string;
  editionTagline: string;
  navHome: string;
  navLiveTv: string;
  navLiveRadio: string;
  navAdmin: string;
  navContact: string;
  signIn: string;
  signOut: string;
  searchPlaceholder: string;
  breakingLabel: string;
  liveLabel: string;
  offlineLabel: string;
  liveTvOfflineTitle: string;
  liveTvOfflineDesc: string;
  liveRadioLabel: string;
  watchLiveTv: string;
  listenRadio: string;
  pauseRadio: string;
  allCategories: string;
  allLanguages: string;
  latestNews: string;
  trendingNow: string;
  featuredStory: string;
  sampleLabel: string;
  sampleBannerNotice: string;
  readMore: string;
  minRead: string;
  views: string;
  shares: string;
  shareStory: string;
  copyLink: string;
  linkCopied: string;
  relatedStories: string;
  backToFeed: string;
  submitTipTitle: string;
  submitTipSubtitle: string;
  installApp: string;
  installIos: string;
  darkMode: string;
  lightMode: string;
  noStoriesFound: string;
  clearFilters: string;
  privacyPolicy: string;
  termsConditions: string;
  contactUs: string;
  followUs: string;
  categories: Record<Category, string>;
}

const ta: TranslationBundle = {
  brandName: 'AM PM NEWS MEDIA',
  editionTagline: 'தமிழ் · ஆங்கிலம் · சிங்களம் — 24/7 நேரலை தொலைக்காட்சி & வானொலி செய்தி ஊடகம்',
  navHome: 'முகப்பு',
  navLiveTv: 'நேரலை TV',
  navLiveRadio: 'வானொலி',
  navAdmin: 'நிர்வாகம்',
  navContact: 'தொடர்பு',
  signIn: 'உரிமையாளர் உள்நுழைவு',
  signOut: 'வெளியேறு',
  searchPlaceholder: 'செய்திகள், தலைப்புகள் அல்லது பிரிவுகளைத் தேடுங்கள்...',
  breakingLabel: 'அவசர செய்தி',
  liveLabel: 'நேரலை',
  offlineLabel: 'இணைப்பு இல்லை',
  liveTvOfflineTitle: 'நேரலை ஒளிபரப்பு தற்போது நிறுத்தப்பட்டுள்ளது',
  liveTvOfflineDesc: 'OBS Studio மற்றும் MediaMTX வழியாக நேரலை ஒளிபரப்பு தொடங்கப்பட்டவுடன் இங்கு நேரடியாகப் பார்க்கலாம்.',
  liveRadioLabel: 'நேரலை வானொலி',
  watchLiveTv: 'நேரலை TV பார்க்க',
  listenRadio: 'வானொலி கேட்க',
  pauseRadio: 'நிறுத்து',
  allCategories: 'அனைத்து பிரிவுகள்',
  allLanguages: 'அனைத்து மொழிகள்',
  latestNews: 'அண்மைய செய்திகள்',
  trendingNow: 'முக்கிய & அதிகம் வாசித்தவை',
  featuredStory: 'முதன்மைச் செய்தி',
  sampleLabel: 'மாதிரி செய்தி',
  sampleBannerNotice: 'உரிமையாளர் நிர்வாகப் பலகையில் நேரடிச் செய்திகளை வெளியிடும் வரை மாதிரிச் செய்திகள் காண்பிக்கப்படுகின்றன.',
  readMore: 'முழுமையாகப் படிக்க',
  minRead: 'நிமிட வாசிப்பு',
  views: 'பார்வைகள்',
  shares: 'பகிர்வுகள்',
  shareStory: 'பகிரவும்',
  copyLink: 'இணைப்பை நகலெடு',
  linkCopied: 'நகலெடுக்கப்பட்டது',
  relatedStories: 'தொடர்புடைய செய்திகள்',
  backToFeed: 'முகப்புக்குத் திரும்பு',
  submitTipTitle: 'செய்தி தகவல் அல்லது தொடர்பு',
  submitTipSubtitle: 'உங்கள் செய்தித் தகவல்கள் அல்லது கருத்துகளை AM PM NEWS MEDIA ஆசிரியர் குழுவுக்கு அனுப்புங்கள்.',
  installApp: 'ஆப் நிறுவு',
  installIos: 'iPhone ஆப்',
  darkMode: 'இருண்ட தோற்றம்',
  lightMode: 'ஒளி தோற்றம்',
  noStoriesFound: 'தேர்ந்தெடுக்கப்பட்ட பிரிவில் செய்திகள் இல்லை.',
  clearFilters: 'வடிகட்டியை மீட்டமை',
  privacyPolicy: 'தனியுரிமைக் கொள்கை',
  termsConditions: 'விதிமுறைகள் மற்றும் நிபந்தனைகள்',
  contactUs: 'தொடர்பு கொள்ள',
  followUs: 'எங்களைப் பின்தொடர',
  categories: {
    sri_lanka: 'இலங்கை',
    world: 'உலகம்',
    politics: 'அரசியல்',
    business: 'வணிகம்',
    sports: 'விளையாட்டு',
    entertainment: 'பொழுதுபோக்கு',
    technology: 'தொழில்நுட்பம்',
    weather: 'வானிலை',
  },
};

const en: TranslationBundle = {
  brandName: 'AM PM NEWS MEDIA',
  editionTagline: 'Tamil · English · Sinhala — 24/7 Live Television & Radio Digital News',
  navHome: 'Home',
  navLiveTv: 'Live TV',
  navLiveRadio: 'Live Radio',
  navAdmin: 'Admin',
  navContact: 'Contact',
  signIn: 'Owner Sign In',
  signOut: 'Sign Out',
  searchPlaceholder: 'Search Sri Lanka, World, Politics, Sports...',
  breakingLabel: 'Breaking',
  liveLabel: 'LIVE',
  offlineLabel: 'OFFLINE',
  liveTvOfflineTitle: 'Live Television Broadcast Is Currently Offline',
  liveTvOfflineDesc: 'The stream will appear here automatically once OBS Studio and MediaMTX are transmitting.',
  liveRadioLabel: 'Live Radio',
  watchLiveTv: 'Watch Live TV',
  listenRadio: 'Listen Radio',
  pauseRadio: 'Pause Radio',
  allCategories: 'Latest News',
  allLanguages: 'All Languages',
  latestNews: 'Latest News',
  trendingNow: 'Top Headlines',
  featuredStory: 'Featured Lead',
  sampleLabel: 'Sample Content',
  sampleBannerNotice: 'Sample demonstration stories are displayed until the website owner publishes live news articles from the Admin Panel.',
  readMore: 'Read Full Story',
  minRead: 'min read',
  views: 'views',
  shares: 'shares',
  shareStory: 'Share',
  copyLink: 'Copy Link',
  linkCopied: 'Copied',
  relatedStories: 'Related Stories',
  backToFeed: 'Back to Home',
  submitTipTitle: 'Contact Desk & News Tips',
  submitTipSubtitle: 'Send news leads, corrections, or inquiries directly to AM PM NEWS MEDIA.',
  installApp: 'Install App',
  installIos: 'Install iOS PWA',
  darkMode: 'Switch to dark theme',
  lightMode: 'Switch to light theme',
  noStoriesFound: 'No articles found for this filter or search.',
  clearFilters: 'Reset Filters',
  privacyPolicy: 'Privacy Policy',
  termsConditions: 'Terms & Conditions',
  contactUs: 'Contact Us',
  followUs: 'Follow Us',
  categories: {
    sri_lanka: 'Sri Lanka',
    world: 'World',
    politics: 'Politics',
    business: 'Business',
    sports: 'Sports',
    entertainment: 'Entertainment',
    technology: 'Technology',
    weather: 'Weather',
  },
};

const si: TranslationBundle = {
  brandName: 'AM PM NEWS MEDIA',
  editionTagline: 'දෙමළ · ඉංග්‍රීසි · සිංහල — 24/7 සජීවී රූපවාහිනී සහ ගුවන්විදුලි පුවත් මාධ්‍ය',
  navHome: 'මුල් පිටුව',
  navLiveTv: 'සජීවී TV',
  navLiveRadio: 'ගුවන්විදුලිය',
  navAdmin: 'පරිපාලක',
  navContact: 'සම්බන්ධ වන්න',
  signIn: 'හිමිකරු පිවිසුම',
  signOut: 'පිටවන්න',
  searchPlaceholder: 'ශ්‍රී ලංකා, ලෝක, දේශපාලන, ක්‍රීඩා පුවත් සොයන්න...',
  breakingLabel: 'විශේෂ පුවත්',
  liveLabel: 'සජීවීව',
  offlineLabel: 'නොබැඳි',
  liveTvOfflineTitle: 'සජීවී රූපවාහිනී විකාශනය දැනට විරාම ගන්වා ඇත',
  liveTvOfflineDesc: 'OBS Studio සහ MediaMTX හරහා විකාශනය ආරම්භ කළ වහාම මෙහි සජීවීව දිස්වනු ඇත.',
  liveRadioLabel: 'සජීවී ගුවන්විදුලිය',
  watchLiveTv: 'සජීවී TV නරඹන්න',
  listenRadio: 'ගුවන්විදුලියට සවන් දෙන්න',
  pauseRadio: 'විරාමය',
  allCategories: 'නවතම පුවත්',
  allLanguages: 'සියලු භාෂා',
  latestNews: 'නවතම පුවත්',
  trendingNow: 'ප්‍රධාන සිරස්තල',
  featuredStory: 'ප්‍රධාන පුවත',
  sampleLabel: 'නියැදි අන්තර්ගතය',
  sampleBannerNotice: 'වෙබ් අඩවි හිමිකරු පරිපාලක පුවරුවෙන් සැබෑ පුවත් ප්‍රකාශයට පත් කරන තෙක් නියැදි පුවත් ප්‍රදර්ශනය කෙරේ.',
  readMore: 'සම්පූර්ණ පුවත කියවන්න',
  minRead: 'මිනිත්තු කියවීම',
  views: 'නැරඹුම්',
  shares: 'බෙදාගැනීම්',
  shareStory: 'බෙදාගන්න',
  copyLink: 'සබැඳිය පිටපත් කරන්න',
  linkCopied: 'පිටපත් විය',
  relatedStories: 'අදාළ පුවත්',
  backToFeed: 'මුල් පිටුවට',
  submitTipTitle: 'පුවත් තොරතුරු සහ සම්බන්ධතා',
  submitTipSubtitle: 'පුවත් තොරතුරු හෝ විමසීම් සෘජුවම AM PM NEWS MEDIA වෙත යොමු කරන්න.',
  installApp: 'යෙදුම ස්ථාපනය',
  installIos: 'iPhone යෙදුම',
  darkMode: 'අඳුරු තේමාව',
  lightMode: 'ආලෝක තේමාව',
  noStoriesFound: 'මෙම පෙරහන සඳහා පුවත් හමු නොවීය.',
  clearFilters: 'පෙරහන් ඉවත් කරන්න',
  privacyPolicy: 'රහස්‍යතා ප්‍රතිපත්තිය',
  termsConditions: 'නියමයන් සහ කොන්දේසි',
  contactUs: 'අප හා සම්බන්ධ වන්න',
  followUs: 'අපව අනුගමනය කරන්න',
  categories: {
    sri_lanka: 'ශ්‍රී ලංකා',
    world: 'ලෝක',
    politics: 'දේශපාලන',
    business: 'ව්‍යාපාර',
    sports: 'ක්‍රීඩා',
    entertainment: 'විනෝදාස්වාද',
    technology: 'තාක්ෂණ',
    weather: 'කාලගුණ',
  },
};

export const TRANSLATIONS: Record<Language, TranslationBundle> = { ta, en, si };

export const LANGUAGE_LABELS: Record<Language, { native: string; short: string }> = {
  ta: { native: 'தமிழ்', short: 'தமிழ்' },
  en: { native: 'English', short: 'EN' },
  si: { native: 'සිංහල', short: 'සිංහල' },
};
