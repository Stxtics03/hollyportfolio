import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { PostList } from '../components/blog/PostList';
import { BLOG_META } from '../data/site';
import { POSTS } from '../data/posts';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

/** Every post, on its own route. The posts come from `src/content/blog/`. */
export function BlogPage() {
  useDocumentTitle('Blog | Shrestha Chandra');

  return (
    <div id="top" className="bg-ink min-h-[100dvh] w-full">
      <Header />

      <main className="max-w-page mx-auto w-full px-6 pt-32 pb-32">
        <h1 className="text-bone tracking-heading text-title md:text-display-sm flex items-baseline gap-4">
          <span className="text-acid" aria-hidden>
            {BLOG_META.marker}
          </span>
          {BLOG_META.label}
        </h1>
        <p className="text-bone/75 tracking-body text-body mt-4 max-w-[54ch]">{BLOG_META.intro}</p>

        <div className="border-rule mt-12 max-w-[720px] border">
          <PostList posts={POSTS} />
        </div>

        <Link
          to="/"
          className="text-bone/75 hover:bg-acid hover:text-ink focus-ring tracking-body text-micro -mx-2 mt-12 inline-block px-2 py-1 uppercase"
        >
          <span aria-hidden>←</span> Home
        </Link>
      </main>
    </div>
  );
}
