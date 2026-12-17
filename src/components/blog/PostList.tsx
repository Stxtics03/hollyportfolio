import { Link } from 'react-router-dom';
import { BLOG_META } from '../../data/site';
import { formatPostDate, type Post } from '../../data/posts';

/**
 * Posts as ruled rows, used on the home page and on `/blog`.
 *
 * The whole row is the link, and it inverts outright under the pointer like
 * every other button here.
 */
export function PostList({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return (
      <p className="text-bone/75 tracking-body text-body p-6 md:px-10 md:py-8">
        {BLOG_META.empty}
      </p>
    );
  }

  return (
    <ul className="divide-rule divide-y">
      {posts.map((post) => (
        <li key={post.slug}>
          <Link
            to={`/blog/${post.slug}`}
            className="group hover:bg-acid focus-ring block p-6 md:px-10 md:py-8"
          >
            <span className="text-bone/60 group-hover:text-ink tracking-body text-micro block">
              {formatPostDate(post.date)} · {post.readingMinutes} min read
              {post.draft ? ' · Draft, only visible to you' : ''}
            </span>
            <span className="text-bone group-hover:text-ink tracking-body text-lead md:text-sub mt-1 block">
              {post.title}
            </span>
            {post.summary ? (
              <span className="text-bone/75 group-hover:text-ink tracking-body text-body mt-2 block max-w-[60ch]">
                {post.summary}
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
