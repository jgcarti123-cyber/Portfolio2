import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Inside } from "@/components/desert/Inside";
import { PostChips, PostSidebar } from "@/components/PostSidebar";
import { formatDate, getPost, getPosts } from "@/lib/blog";
import { EndsInSand } from "@/components/desert/Swept";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.summary,
    openGraph: { title: post.title, description: post.summary, images: [post.cover], type: "article" },
  };
}

export default async function PostPage({ params }: Params) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const { title, headings, markdown } = post;
  const beside = { title, headings, markdown };

  return (
    <Inside at="Blog" className="post">
      <main>
        <h1>
          <EndsInSand text={title} />
        </h1>
        <div className="told">
          <p className="meta">
            {post.draft && "Draft, "}
            <time dateTime={post.date}>{formatDate(post.date)}</time>. <br />
            {post.tag}, {post.minutes} min.
          </p>
          {post.summary && <p className="lead">{post.summary}</p>}
        </div>

        {/* It opens like a shutter, from a thin slit, while the picture settles from a slight zoom. */}
        <div className="pano pano-reveal">
          <Image
            src={post.cover}
            alt=""
            fill
            priority
            quality={92}
            sizes="(min-width: 800px) 696px, 100vw"
            className="pano-reveal-img object-cover"
            style={{ objectPosition: post.coverPosition }}
          />
        </div>

        <PostChips {...beside} />
        <div className="text">
          <PostSidebar {...beside} />
          <div>
            <article id="post-body" dangerouslySetInnerHTML={{ __html: post.html }} />
            <p className="links">
              <Link href="/blog" className="text-link">
                All posts
              </Link>
            </p>
          </div>
        </div>
      </main>
    </Inside>
  );
}
