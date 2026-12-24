import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Globe, Mail, MapPin, Phone, UserRound } from 'lucide-react'
import { NavbarShell } from '@/components/shared/navbar-shell'
import { Footer } from '@/components/shared/footer'
import { ContentImage } from '@/components/shared/content-image'
import { TaskPostCard } from '@/components/shared/task-post-card'
import { SchemaJsonLd } from '@/components/seo/schema-jsonld'
import { RichContent, formatRichHtml } from '@/components/shared/rich-content'
import { fetchTaskPostBySlug, fetchTaskPosts, buildPostUrl, getPostImages } from '@/lib/task-data'
import { CATEGORY_OPTIONS, normalizeCategory } from '@/lib/categories'
import { getTaskConfig, SITE_CONFIG, type TaskKey } from '@/lib/site-config'
import type { SitePost } from '@/lib/site-connector'

export const TASK_DETAIL_PAGE_OVERRIDE_ENABLED = true

const RELATED_LIMIT = 8

type PostContent = Record<string, unknown>

function getContent(post: SitePost): PostContent {
  return post.content && typeof post.content === 'object' ? (post.content as PostContent) : {}
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function plainText(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function getCategorySlug(post: SitePost) {
  return normalizeCategory(text(getContent(post).category))
}

async function getRelatedPosts(task: TaskKey, post: SitePost) {
  const others = (await fetchTaskPosts(task, 30)).filter((item) => item.slug !== post.slug)
  const category = getCategorySlug(post)
  const sameCategory = others.filter((item) => getCategorySlug(item) === category)
  const rest = others.filter((item) => getCategorySlug(item) !== category)
  return [...sameCategory, ...rest].slice(0, RELATED_LIMIT)
}

export async function TaskDetailPageOverride({ task, slug }: { task: TaskKey; slug: string }) {
  const post = await fetchTaskPostBySlug(task, slug)
  if (!post) notFound()

  const content = getContent(post)
  const taskConfig = getTaskConfig(task)
  const taskLabel = taskConfig?.label || task
  const route = taskConfig?.route || `/${task}`
  const related = await getRelatedPosts(task, post)

  // The API repeats the same files in `media` and `content.images`.
  const [mainImage, ...moreImages] = Array.from(new Set(getPostImages(post)))
  const body = text(content.body) || text(content.description) || text(post.summary)
  const categorySlug = getCategorySlug(post)
  const categoryName = CATEGORY_OPTIONS.find((item) => item.slug === categorySlug)?.name || categorySlug
  const author = text(post.authorName)
  const location = text(content.address) || text(content.location)
  const website = /^https?:\/\//i.test(text(content.website)) ? text(content.website) : ''
  const phone = text(content.phone)
  const email = text(content.email)
  const hasContact = Boolean(location || website || phone || email)
  const highlights = Array.isArray(content.highlights)
    ? content.highlights.filter((item): item is string => typeof item === 'string' && item.length > 0)
    : []
  const tags = (post.tags || []).filter((tag) => typeof tag === 'string' && tag && tag !== task)

  return (
    <div className="min-h-screen pin-shell text-[#24191a]">
      <NavbarShell />
      <main className="mx-auto max-w-[1500px] px-4 pb-14 pt-8 sm:px-6 lg:px-8">
        <SchemaJsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            headline: post.title,
            description: text(post.metaDescription) || plainText(body),
            url: `${SITE_CONFIG.baseUrl.replace(/\/$/, '')}${buildPostUrl(task, post.slug)}`,
            ...(mainImage ? { image: mainImage } : {}),
          }}
        />

        <Link href={route} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#2c687b] hover:text-[#24191a]">
          <ArrowLeft className="h-4 w-4" />
          Back to {taskLabel}
        </Link>

        <article className={mainImage ? 'grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start' : 'mx-auto max-w-4xl'}>
          {mainImage ? (
            <div className="min-w-0">
              <div className="pin-surface overflow-hidden rounded-[2rem]">
                <ContentImage src={mainImage} alt={post.title} className="mx-auto h-auto max-h-[80vh] w-full object-contain" priority />
              </div>
              {moreImages.length ? (
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {moreImages.map((src, index) => (
                    <a key={src} href={src} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-[1.35rem] bg-white shadow-[0_18px_32px_rgba(44,104,123,0.1)]">
                      <ContentImage src={src} alt={`${post.title} – image ${index + 2}`} className="aspect-square w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="pin-surface min-w-0 rounded-[2rem] p-6 sm:p-8 lg:sticky lg:top-28">
            {categoryName ? (
              <Link href={`${route}?category=${encodeURIComponent(categorySlug)}`} className="pin-badge">{categoryName}</Link>
            ) : null}
            <h1 className="mt-4 text-3xl font-semibold leading-tight text-[#24191a] sm:text-4xl">{post.title}</h1>
            {author ? (
              <p className="mt-4 flex items-center gap-2 text-sm text-[#5f4b4d]">
                <UserRound className="h-4 w-4 text-[#2c687b]" />
                {author}
              </p>
            ) : null}

            <RichContent html={formatRichHtml(body)} className="mt-5 break-words text-[#5f4b4d] [&_a]:text-[#db1a1a] [&_a]:underline [&_a]:underline-offset-4" />

            {highlights.length ? (
              <ul className="mt-6 list-disc space-y-2 pl-5 text-sm leading-6 text-[#5f4b4d]">
                {highlights.map((item) => <li key={item}>{item}</li>)}
              </ul>
            ) : null}

            {hasContact ? (
              <div className="mt-6 space-y-3 border-t border-[rgba(44,104,123,0.12)] pt-6 text-sm text-[#5f4b4d]">
                {location ? <p className="flex gap-2"><MapPin className="h-4 w-4 shrink-0 text-[#2c687b]" />{location}</p> : null}
                {website ? <p className="flex gap-2"><Globe className="h-4 w-4 shrink-0 text-[#2c687b]" /><a href={website} target="_blank" rel="noreferrer" className="break-all hover:underline">{website}</a></p> : null}
                {phone ? <p className="flex gap-2"><Phone className="h-4 w-4 shrink-0 text-[#2c687b]" /><a href={`tel:${phone}`} className="hover:underline">{phone}</a></p> : null}
                {email ? <p className="flex gap-2"><Mail className="h-4 w-4 shrink-0 text-[#2c687b]" /><a href={`mailto:${email}`} className="break-all hover:underline">{email}</a></p> : null}
              </div>
            ) : null}

            {tags.length ? (
              <div className="mt-6 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`} className="rounded-full border border-[rgba(44,104,123,0.12)] bg-white px-3 py-2 text-xs font-semibold text-[#2c687b]">{tag}</Link>
                ))}
              </div>
            ) : null}
          </div>
        </article>

        {related.length ? (
          <section className="mt-14">
            <div className="mb-6 flex items-center justify-between gap-4">
              <h2 className="text-2xl font-semibold">More to explore</h2>
              <Link href={route} className="text-sm font-semibold text-[#2c687b] hover:underline">View all</Link>
            </div>
            <div className={task === 'image' ? 'pin-masonry' : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-4'}>
              {related.map((item) => (
                <TaskPostCard key={item.id} post={item} href={buildPostUrl(task, item.slug)} taskKey={task} />
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <Footer />
    </div>
  )
}
