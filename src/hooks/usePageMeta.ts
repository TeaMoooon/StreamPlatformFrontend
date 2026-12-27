import { useEffect } from 'react';
import { BRAND_DESCRIPTION, BRAND_NAME } from '../constants/brand';

const upsertMeta = (selector: string, create: () => HTMLMetaElement, content: string) => {
  let tag = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!tag) {
    tag = create();
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
};

export const usePageMeta = (title: string, description = BRAND_DESCRIPTION) => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title.includes(BRAND_NAME) ? title : `${title} — ${BRAND_NAME}`;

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

    return () => {
      document.title = previousTitle;
    };
  }, [title, description]);
};
