import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { marked } from 'marked';
import { Header } from '../components/layout/Header';
import { POSTS, formatPostDate } from '../data/posts';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

/**
 * One post.
 *
 * The rendered Markdown goes in as HTML without a sanitiser. That is safe only
 * because every post is a file in this repository, written by its owner. If
 * posts ever come from somewhere else, they need sanitising first.
 */
export default function PostPage() {
  const { slug } = useParams();
  const post = POSTS.find((candidate) => candidate.slug === slug);
  const html = useMemo(() => (post ? (marked.parse(post.body, { async: false }) as string) : ''), [post]);

  useDocumentTitle(`${post?.title ?? 'Post not found'} | Shrestha Chandra`);

  return (
    <div id="top" className="bg-ink min-h-[100dvh] w-full">
      <Header />

      <main className="max-w-page mx-auto w-full px-6 pt-32 pb-32">
        <article className="max-w-[720px]">
          {post ? (
            <>
              <p className="text-bone/60 tracking-body text-micro">
                {[formatPostDate(post.date), `${post.readingMinutes} min read`, ...post.tags].join(' · ')}
                {post.draft ? ' · Draft, only visible to you' : ''}
              </p>
              <h1 className="text-bone text-title md:text-display-sm mt-3 tracking-normal normal-case">
                {post.title}
              </h1>
              <div className="post mt-10" dangerouslySetInnerHTML={{ __html: html }} />
            </>
          ) : (
            <>
              <h1 className="text-bone text-title md:text-display-sm tracking-normal normal-case">
                No post at this address
              </h1>
              <p className="text-bone/75 tracking-body text-body mt-4">
                It may have been renamed. Everything published is on the blog page.
              </p>
            </>
          )}

          <Link
            to="/blog"
            className="text-bone/75 hover:bg-acid hover:text-ink focus-ring tracking-body text-micro -mx-2 mt-16 inline-block px-2 py-1 uppercase"
          >
            <span aria-hidden>←</span> All posts
          </Link>
        </article>
      </main>
    </div>
  );
}
