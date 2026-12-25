import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Search, Share2, Star, User } from 'lucide-react';
import { ArticleEngagement } from '../components/ArticleEngagement';
import { MediaImage } from '../components/MediaImage';
import { PlcLogo } from '../components/PlcLogo';
import { PublicLayout } from '../components/PublicLayout';
import { usePlc } from '../context/PlcContext';
import { HERO_LIBRARY_IMAGE, LEGAL_DESK_IMAGE } from '../data/defaults';
import type { BlogPost } from '../types/plc';

function estimateReadMins(post: BlogPost): number {
  const words = Math.max(
    post.content.trim() ? post.content.trim().split(/\s+/).length : 0,
    post.contentUr.trim() ? post.contentUr.trim().split(/\s+/).length : 0
  );
  return Math.max(1, Math.ceil(words / 180));
}

export const BlogsPage: React.FC = () => {
  const { state, siteLang, navigate } = usePlc();
  const isUr = siteLang === 'ur';

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePost, setActivePost] = useState<BlogPost | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const publishedPosts = useMemo(
    () =>
      state.blogs
        .filter((b) => b.published)
        .sort(
          (a, b) =>
            Number(b.featured) - Number(a.featured) ||
            b.publishedDate.localeCompare(a.publishedDate)
        ),
    [state.blogs]
  );

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    publishedPosts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [publishedPosts]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedPosts.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.titleUr.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.excerptUr.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [publishedPosts, selectedCategory, searchQuery]);

  const handleShareWhatsApp = (post: BlogPost) => {
    const text = `${isUr && post.titleUr ? post.titleUr : post.title} — Pakistan Lawyers Company (PLC)\n${window.location.origin}/blogs`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/blogs`);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (activePost) {
    const title = isUr && activePost.titleUr ? activePost.titleUr : activePost.title;
    const body = isUr && activePost.contentUr ? activePost.contentUr : activePost.content;
    return (
      <PublicLayout transparentHero>
        <article className="bg-[#FAF9F4] pt-28 sm:pt-36 pb-20">
          <div className="max-w-[880px] mx-auto px-5 sm:px-8">
            <button
              type="button"
              onClick={() => setActivePost(null)}
              className="inline-flex items-center gap-2 text-xs font-extrabold text-[#064D2C] hover:text-[#08783C] mb-8 cursor-pointer"
            >
              <ArrowLeft className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              {isUr ? 'تمام مضامین پر واپس جائیں' : 'Back to All Articles'}
            </button>

            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#A88952] mb-3">
              {activePost.featured && (
                <span className="inline-flex items-center gap-1 text-[#064D2C]">
                  <Star className="w-3.5 h-3.5 fill-[#C5A56A] text-[#C5A56A]" />
                  {isUr ? 'نمایاں' : 'Featured'}
                </span>
              )}
              <span>{activePost.category || 'Legal Update'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activePost.publishedDate}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#4F6156] tabular-nums">
                {estimateReadMins(activePost)} {isUr ? 'منٹ مطالعہ' : 'min read'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#064D2C]">{activePost.authorName}</span>
            </div>

            <h1
              className={`font-display font-bold text-3xl sm:text-5xl text-[#101411] leading-[1.14] ${
                isUr && activePost.titleUr ? 'font-urdu text-right leading-[1.8]' : ''
              }`}
            >
              {title}
            </h1>

            <div className="mt-8 aspect-[16/9] overflow-hidden border border-[#064D2C]/15 bg-[#101411]">
              <MediaImage
                src={activePost.coverImageDataUrl || LEGAL_DESK_IMAGE}
                alt={title}
                className="w-full h-full object-cover"
              />
            </div>

            <div
              className={`mt-10 whitespace-pre-wrap text-[16px] leading-[1.9] text-[#18211C] ${
                isUr && activePost.contentUr ? 'font-urdu text-right text-lg leading-[2.3]' : ''
              }`}
            >
              {body}
            </div>

            <div className="mt-12 pt-6 border-t border-[#064D2C]/15 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleShareWhatsApp(activePost)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#08783C] text-white text-xs font-extrabold hover:bg-[#064D2C] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {isUr ? 'WhatsApp پر شیئر کریں' : 'Share on WhatsApp'}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyLink(activePost.id)}
                  className="px-4 py-2.5 border border-[#064D2C]/30 text-[#064D2C] text-xs font-bold hover:bg-[#EDF4EF] cursor-pointer"
                >
                  {copiedId === activePost.id
                    ? isUr ? 'لنک کاپی ہو گیا' : 'Copied!'
                    : isUr ? 'لنک کاپی کریں' : 'Copy Link'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="inline-flex items-center gap-2 text-xs font-extrabold text-[#064D2C] hover:underline cursor-pointer"
              >
                {isUr ? 'قانونی مشاورت بک کریں' : 'Book a Consultation'}
                <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
              </button>
            </div>

            <ArticleEngagement post={activePost} />
          </div>
        </article>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout transparentHero>
      {/* Hero Banner */}
      <section className="relative bg-[#101411] text-white pt-32 sm:pt-36 pb-16 sm:pb-20 overflow-hidden">
        <img
          src={HERO_LIBRARY_IMAGE}
          alt="Pakistan Lawyers Company legal library"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#101411]/95 via-[#064D2C]/70 to-[#101411]/75" />
        <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex items-center gap-4 mb-5">
            <PlcLogo size={64} logoDataUrl={state.media.logoDataUrl} />
            <span className="text-xs font-extrabold tracking-[0.14em] text-[#C5A56A] uppercase">
              {isUr ? 'PLC قانونی بلاگ اور تازہ ترین مضامین' : 'PLC Legal Insights · Daily Updates'}
            </span>
          </div>
          <h1
            className={`font-display font-bold text-white leading-[1.08] max-w-3xl ${
              isUr ? 'font-urdu text-4xl sm:text-5xl leading-[1.7]' : 'text-4xl sm:text-5xl md:text-6xl'
            }`}
          >
            {isUr
              ? 'روزمرہ قانونی مضامین، خبریں اور عدالتی آگاہی۔'
              : 'Daily Blogs, Legal Articles & Chamber Updates.'}
          </h1>
          <p className={`mt-5 text-[15.5px] leading-relaxed text-white/85 max-w-2xl ${isUr ? 'font-urdu text-lg' : ''}`}>
            {isUr
              ? 'پاکستان لائرز کمپنی کے مجاز وکلاء کی جانب سے شائع کردہ مستند مضامین، قانونی نکات اور آگاہی تحریریں۔'
              : 'Official publications, daily legal insights, and photographs published directly from the Pakistan Lawyers Company chamber portal.'}
          </p>
        </div>
      </section>

      {/* Articles Feed */}
      <section className="py-16 md:py-24 bg-[#FAF9F4]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          {publishedPosts.length > 0 && (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 mb-10 border-b border-[#064D2C]/15">
              <div className="flex flex-wrap items-center gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 text-xs font-extrabold cursor-pointer transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#064D2C] text-white'
                        : 'bg-white border border-[#064D2C]/20 text-[#064D2C] hover:bg-[#EDF4EF]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full md:w-64 shrink-0">
                <Search className="w-4 h-4 text-[#4F6156] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isUr ? 'مضمون یا مصنف تلاش کریں...' : 'Search articles or authors...'}
                  className={`w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#064D2C]/25 focus:border-[#064D2C] outline-none ${
                    isUr ? 'font-urdu text-right' : ''
                  }`}
                />
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="bg-white border border-[#064D2C]/15 py-20 px-6 text-center max-w-2xl mx-auto">
              <BookOpen className="w-10 h-10 text-[#C5A56A] mx-auto mb-4" />
              <h2 className={`font-display font-bold text-2xl sm:text-3xl text-[#101411] ${isUr ? 'font-urdu' : ''}`}>
                {isUr ? 'ابھی تک کوئی مضمون شائع نہیں ہوا' : 'New Legal Articles Coming Soon'}
              </h2>
              <p className={`mt-3 text-sm text-[#4F6156] leading-relaxed ${isUr ? 'font-urdu text-base' : ''}`}>
                {isUr
                  ? 'مجاز ایڈمن پینل سے شائع کردہ تمام بلاگز اور تصاویر خودکار طور پر یہاں ظاہر ہوں گی۔'
                  : 'Daily blogs, articles, and photographs published inside the private PLC Portal will appear live right here.'}
              </p>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="mt-7 inline-flex items-center gap-2 px-6 py-3 bg-[#064D2C] text-white text-xs font-extrabold tracking-[0.04em] hover:bg-[#08783C] cursor-pointer"
              >
                {isUr ? 'مشاورت بک کریں' : 'Book a Legal Consultation'}
                <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((post) => {
                const title = isUr && post.titleUr ? post.titleUr : post.title;
                const excerpt = isUr && post.excerptUr ? post.excerptUr : post.excerpt;
                return (
                  <article
                    key={post.id}
                    onClick={() => setActivePost(post)}
                    className="group bg-white border border-[#064D2C]/15 hover:border-[#064D2C] transition-all cursor-pointer flex flex-col overflow-hidden"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#101411]">
                      <MediaImage
                        src={post.coverImageDataUrl || LEGAL_DESK_IMAGE}
                        alt={title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#A88952] mb-2">
                        {post.featured && (
                          <span className="inline-flex items-center gap-0.5 text-[#064D2C]">
                            <Star className="w-3 h-3 fill-[#C5A56A] text-[#C5A56A]" />
                            {isUr ? 'نمایاں' : 'Featured'}
                          </span>
                        )}
                        <span>{post.category || 'Article'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#4F6156] tabular-nums">
                          <Calendar className="w-3 h-3" /> {post.publishedDate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#4F6156]/85 tabular-nums">
                          {estimateReadMins(post)} {isUr ? 'منٹ' : 'min'}
                        </span>
                      </div>
                      <h2
                        className={`font-display font-bold text-xl sm:text-2xl text-[#101411] group-hover:text-[#064D2C] transition-colors leading-snug ${
                          isUr && post.titleUr ? 'font-urdu text-right leading-[1.8]' : ''
                        }`}
                      >
                        {title}
                      </h2>
                      <p
                        className={`mt-3 text-sm text-[#4F6156] leading-relaxed flex-1 line-clamp-3 ${
                          isUr && post.excerptUr ? 'font-urdu text-right' : ''
                        }`}
                      >
                        {excerpt || post.content.slice(0, 140)}
                      </p>
                      <div className="mt-5 pt-4 border-t border-[#064D2C]/10 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#18211C]">
                          <User className="w-3.5 h-3.5 text-[#08783C]" />
                          {post.authorName}
                        </span>
                        <span className="font-extrabold text-[#064D2C] inline-flex items-center gap-1">
                          {isUr ? 'مکمل پڑھیں' : 'Read More'}
                          <ArrowRight className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
