import { useEffect } from 'react';
import { BRAND_DESCRIPTION, BRAND_NAME } from '../constants/brand';

type PageMetaOptions = {
  image?: string | null;
  noIndex?: boolean;
};

const upsertMeta = (selector: string, create: () => HTMLMetaElement, content: string) => {
  let tag = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!tag) {
    tag = create();
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
};

const upsertLink = (rel: string, href: string) => {
  let tag = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!tag) {
    tag = document.createElement('link');
    tag.setAttribute('rel', rel);
    document.head.appendChild(tag);
  }
  tag.setAttribute('href', href);
};

const absoluteUrl = (path?: string | null) => {
  if (!path) return `${window.location.origin}/logo192.png`;
  if (/^https?:\/\//i.test(path)) return path;
  return `${window.location.origin}${path.startsWith('/') ? path : `/${path}`}`;
};

export const usePageMeta = (title: string, description = BRAND_DESCRIPTION, options: PageMetaOptions = {}) => {
  const image = options.image;
  const noIndex = Boolean(options.noIndex);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = title.includes(BRAND_NAME) ? title : `${title} — ${BRAND_NAME}`;
    const pageUrl = `${window.location.origin}${window.location.pathname}`;
    const imageUrl = absoluteUrl(image);

    upsertMeta(
      'meta[name="description"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        return meta;
      },
      description
    );

    upsertMeta(
      'meta[property="og:title"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:title');
        return meta;
      },
      document.title
    );

    upsertMeta(
      'meta[property="og:description"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:description');
        return meta;
      },
      description
    );

    upsertMeta(
      'meta[property="og:url"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:url');
        return meta;
      },
      pageUrl
    );

    upsertMeta(
      'meta[property="og:image"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:image');
        return meta;
      },
      imageUrl
    );

    upsertMeta(
      'meta[name="twitter:card"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'twitter:card');
        return meta;
      },
      'summary'
    );

    upsertMeta(
      'meta[name="robots"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'robots');
        return meta;
      },
      noIndex ? 'noindex, nofollow' : 'index, follow'
    );

    upsertLink('canonical', pageUrl);

    return () => {
      document.title = previousTitle;
    };
  }, [title, description, image, noIndex]);
};
