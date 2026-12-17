import { Link } from 'react-router-dom';
import { PostList } from './PostList';
import { POSTS } from '../../data/posts';

/** How many posts the home page shows before handing over to `/blog`. */
const LATEST = 3;

/** The newest posts, on the home page. */
export function BlogSection() {
  return (
    <div className="border-rule bg-ink max-w-[720px] border">
      <PostList posts={POSTS.slice(0, LATEST)} />
      {POSTS.length > LATEST ? (
        <Link
          to="/blog"
          className="border-rule text-bone hover:bg-acid hover:text-ink focus-ring tracking-body text-micro block border-t p-6 uppercase md:px-10"
        >
          All {POSTS.length} posts <span aria-hidden>→</span>
        </Link>
      ) : null}
    </div>
  );
}
