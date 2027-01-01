import { useEffect } from 'react';
import { PageSeoSettings } from '../types';

/**
 * usePageSeo Hook
 * Dynamically synchronizes document <title>, canonical link, robots directives,
 * OpenGraph social share cards, Twitter cards, and Schema.org JSON-LD
 * into the document head in accordance with the Applet SEO specification.
 */
export const usePageSeo = (seo?: PageSeoSettings | null) => {
  useEffect(() => {
    if (!seo) return;

    // Helper to resolve dynamic variables like {origin}, {domain}, {slug}
    const resolveDynamicTokens = (val: string): string => {
      if (!val) return '';
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://celesteholidays.ae';
      const hostname = typeof window !== 'undefined' ? window.location.hostname : 'celesteholidays.ae';
      const cleanSlug = seo.slug || '';
      return val
        .replace(/\{origin\}/g, origin)
        .replace(/\{domain\}/g, hostname)
        .replace(/\{slug\}/g, cleanSlug.startsWith('/') ? cleanSlug : `/${cleanSlug}`)
        .replace(/\{id\}/g, seo.pageId.replace(/^product-/, ''))
        .replace(/\{product_title\}/g, seo.pageTitle)
        .replace(/\{page_title\}/g, seo.pageTitle);
    };

    // 1. Page Title
    if (seo.metaTitle) {
      document.title = resolveDynamicTokens(seo.metaTitle);
    }

    // Helper to set or create a <meta> tag
    const setMetaTag = (attribute: 'name' | 'property', key: string, content?: string | null) => {
      if (content === undefined || content === null || content === '') {
        // If content is explicitly empty, remove existing tag if any
        const existing = document.querySelector(`meta[${attribute}="${key}"]`);
        if (existing) existing.remove();
        return;
      }
      const resolved = resolveDynamicTokens(content);
      let el = document.querySelector(`meta[${attribute}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attribute, key);
        document.head.appendChild(el);
      }
      el.content = resolved;
    };

    // 2. Standard Meta Tags
    setMetaTag('name', 'description', seo.metaDescription);
    if (seo.focusKeywords && seo.focusKeywords.length > 0) {
      setMetaTag('name', 'keywords', seo.focusKeywords.join(', '));
    } else {
      setMetaTag('name', 'keywords', null);
    }

    // 3. Robots Directives (e.g. index, follow / noindex, follow / noarchive)
    setMetaTag('name', 'robots', seo.robotsDirectives || 'index, follow');

    // 4. Canonical Tag (<link rel="canonical">)
    if (seo.canonicalUrl) {
      const resolvedCanonical = resolveDynamicTokens(seo.canonicalUrl);
      let linkCanonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!linkCanonical) {
        linkCanonical = document.createElement('link');
        linkCanonical.rel = 'canonical';
        document.head.appendChild(linkCanonical);
      }
      linkCanonical.href = resolvedCanonical;
    }

    // 5. OpenGraph Social Share Tags
    const resolvedOgUrl = seo.canonicalUrl ? resolveDynamicTokens(seo.canonicalUrl) : (typeof window !== 'undefined' ? window.location.href : '');
    setMetaTag('property', 'og:title', seo.ogTitle || seo.metaTitle);
    setMetaTag('property', 'og:description', seo.ogDescription || seo.metaDescription);
    setMetaTag('property', 'og:type', seo.ogType || 'website');
    if (seo.ogImage) {
      setMetaTag('property', 'og:image', seo.ogImage);
    }
    if (resolvedOgUrl) {
      setMetaTag('property', 'og:url', resolvedOgUrl);
    }
    setMetaTag('property', 'og:site_name', 'Celeste Holidays Dubai');

    // 6. Twitter / X Card Tags
    setMetaTag('name', 'twitter:card', seo.twitterCard || 'summary_large_image');
    setMetaTag('name', 'twitter:title', seo.twitterTitle || seo.ogTitle || seo.metaTitle);
    setMetaTag('name', 'twitter:description', seo.twitterDescription || seo.ogDescription || seo.metaDescription);
    const twitterImg = seo.twitterImage || seo.ogImage;
    if (twitterImg) {
      setMetaTag('name', 'twitter:image', twitterImg);
    }

    // 7. Custom Meta Tags (if any defined)
    if (seo.customMetaTags && Array.isArray(seo.customMetaTags)) {
      seo.customMetaTags.forEach((item) => {
        if (item.name) {
          setMetaTag('name', item.name, item.content);
        } else if (item.property) {
          setMetaTag('property', item.property, item.content);
        }
      });
    }

    // 8. Schema.org JSON-LD Structured Data
    if (seo.schemaJson) {
      try {
        JSON.parse(seo.schemaJson); // Validate JSON
        let scriptTag = document.getElementById('celeste-json-ld-schema') as HTMLScriptElement | null;
        if (!scriptTag) {
          scriptTag = document.createElement('script');
          scriptTag.id = 'celeste-json-ld-schema';
          scriptTag.type = 'application/ld+json';
          document.head.appendChild(scriptTag);
        }
        scriptTag.textContent = seo.schemaJson;
      } catch (e) {
        console.warn('Failed to parse Schema.org JSON-LD structured data in usePageSeo', e);
      }
    }
  }, [seo]);
};
