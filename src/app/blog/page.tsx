import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { NamedPage } from "@/components/desert/Inside";
import { formatDate, getPosts } from "@/lib/blog";
import { EndsInSand } from "@/components/desert/Swept";

const about = "Things I’m building, breaking and learning, written down so I remember them.";

export const metadata: Metadata = { title: "Blog", description: about };

export default function BlogPage() {
  const posts = getPosts();
  return (
    <NamedPage at="Blog" dunes="blog" about={about}>
      {!posts.length && <p>The first post is on its way.</p>}
      <div className="posts">
        {posts.map((p) => (
          <article key={p.slug}>
            <div>
              <h2>
                <Link href={`/blog/${p.slug}`}>
                  <EndsInSand text={p.title} />
                </Link>
              </h2>
              <p className="meta">
                {p.draft && "Draft, "}
                <time dateTime={p.date}>{formatDate(p.date)}</time>. {p.tag}, {p.minutes} min.
              </p>
              {p.summary && <p>{p.summary}</p>}
            </div>
            <div className="cover">
              <Image
                src={p.cover}
                alt=""
                fill
                quality={92}
                sizes="(min-width: 720px) 324px, 100vw"
                style={{ objectPosition: p.coverPosition }}
              />
            </div>
          </article>
        ))}
      </div>
    </NamedPage>
  );
}
